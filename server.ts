import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import { createServer } from 'http';
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import uploadRouter from './src/routes/uploads.ts';
import { createRSS } from './src/lib/rss.ts';
import { createSitemap } from './src/lib/sitemap.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window as any); // Sanitize HTML

const db = new Database('blog.db');
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'refresh-secret-key';

// Initialize DB schema
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE,
  password TEXT,
  role TEXT DEFAULT 'author',
  avatar_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  slug TEXT UNIQUE,
  content TEXT,
  excerpt TEXT,
  author_id INTEGER,
  status TEXT DEFAULT 'draft',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  published_at DATETIME,
  reading_time INTEGER,
  view_count INTEGER DEFAULT 0,
  FOREIGN KEY(author_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS post_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER,
  content TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(post_id) REFERENCES posts(id)
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER,
  parent_id INTEGER,
  author_id INTEGER,
  author_name TEXT,
  content TEXT,
  status TEXT DEFAULT 'approved',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(post_id) REFERENCES posts(id),
  FOREIGN KEY(parent_id) REFERENCES comments(id)
);

CREATE TABLE IF NOT EXISTS reactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER,
  user_id INTEGER,
  type TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(post_id, user_id, type),
  FOREIGN KEY(post_id) REFERENCES posts(id),
  FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  post_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, post_id),
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(post_id) REFERENCES posts(id)
);

CREATE TABLE IF NOT EXISTS analytics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER,
  visitor_id TEXT,
  referrer TEXT,
  user_agent TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(post_id) REFERENCES posts(id)
);
`);

// Seed admin if missing
const adminExists = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
if (!adminExists) {
  const hashedPassword = bcrypt.hashSync('admin1231', 10);
  db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', hashedPassword, 'admin');
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  // Security middleware
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
  app.use(express.json());

  if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
  app.use('/uploads', express.static('uploads'));
  app.use('/api/uploads', uploadRouter);

  // Auth helpers
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      res.status(401).json({ error: 'Invalid token' });
    }
  };
  const authorize = (roles: string[]) => (req: any, res: any, next: any) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };

  // WebSocket for collaborative editing
  io.on('connection', socket => {
    socket.on('join-post', postId => socket.join(`post-${postId}`));
    socket.on('edit-content', ({ postId, content, userId }) => socket.to(`post-${postId}`).emit('remote-edit', { content, userId }));
  });

  // Health
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // Auth routes
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    const user: any = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (user && bcrypt.compareSync(password, user.password)) {
      const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
      const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });
      res.json({ token, refreshToken, user: { id: user.id, username: user.username, role: user.role } });
    } else res.status(401).json({ error: 'Invalid credentials' });
  });

  app.post('/api/auth/signup', (req, res) => {
    const { username, password, role } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const exists = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (exists) return res.status(400).json({ error: 'Username already exists' });

    const hashed = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hashed, role || 'user');
    const user = { id: result.lastInsertRowid, username, role: role || 'user' };

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
    const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });

    res.json({ token, refreshToken, user });
  });

  // SEO
  app.get('/rss.xml', (req, res) => {
    const posts = db.prepare('SELECT * FROM posts WHERE status = "published" ORDER BY published_at DESC').all();
    res.header('Content-Type', 'application/xml').send(createRSS(posts as any[]));
  });
  app.get('/sitemap.xml', (req, res) => {
    const posts = db.prepare('SELECT slug, updated_at FROM posts WHERE status = "published"').all();
    res.header('Content-Type', 'application/xml').send(createSitemap(posts as any[]));
  });

  // Analytics middleware
  app.use('/api/posts/:slug', (req, res, next) => {
    if (req.method === 'GET' && !req.path.includes('comments')) {
      const slug = req.params.slug;
      const post = db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug) as any;
      if (post) {
        db.prepare('INSERT INTO analytics (post_id, visitor_id, referrer, user_agent) VALUES (?, ?, ?, ?)')
          .run(post.id, req.ip, req.get('Referrer') || 'direct', req.get('User-Agent'));
        db.prepare('UPDATE posts SET view_count = view_count + 1 WHERE id = ?').run(post.id);
      }
    }
    next();
  });

  // POSTS CRUD
  app.get('/api/posts', (req, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const status = req.query.status || 'published';

    const posts = db.prepare(`
      SELECT p.*, u.username as author 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      WHERE p.status = ?
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `).all(status, limit, offset);

    const total = db.prepare('SELECT COUNT(*) as count FROM posts WHERE status = ?').get(status) as any;
    res.json({ posts, total: total.count, pages: Math.ceil(total.count / limit) });
  });

  app.get('/api/posts/:slug', (req,res)=>{
    const post = db.prepare(`
      SELECT p.*, u.username as author 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      WHERE p.slug = ?
    `).get(req.params.slug);
    if (!post) return res.status(404).json({ error: 'Not found' });
    res.json(post);
  });

  // ADMIN POSTS LIST
  app.get('/api/admin/posts', authenticate, authorize(['admin','editor']), (req,res)=>{
    const posts = db.prepare(`
      SELECT p.*, u.username as author 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      ORDER BY created_at DESC
    `).all();
    res.json(posts);
  });

  // CREATE POST
  app.post('/api/posts', authenticate, authorize(['admin','editor','author']), (req:any,res)=>{
    const { title, content, excerpt, status } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

    const slug = title.toLowerCase().replace(/ /g,'-').replace(/[^\w-]+/g,'');
    const readingTime = Math.ceil(content.split(/\s+/).length / 200);
    const sanitizedContent = DOMPurify.sanitize(content);

    const result = db.prepare('INSERT INTO posts (title, slug, content, excerpt, author_id, status, reading_time) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(title, slug, sanitizedContent, excerpt, req.user.id, status || 'draft', readingTime);

    db.prepare('INSERT INTO post_versions (post_id, content) VALUES (?, ?)').run(result.lastInsertRowid, sanitizedContent);
    res.json({ id: result.lastInsertRowid, slug });
  });

  // UPDATE POST
  app.put('/api/posts/:id', authenticate, authorize(['admin','editor']), (req:any,res)=>{
    const { title, content, excerpt, status } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

    const readingTime = Math.ceil(content.split(/\s+/).length / 200);
    const sanitizedContent = DOMPurify.sanitize(content);

    db.prepare('UPDATE posts SET title=?, content=?, excerpt=?, status=?, reading_time=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
      .run(title, sanitizedContent, excerpt, status, readingTime, req.params.id);

    db.prepare('INSERT INTO post_versions (post_id, content) VALUES (?, ?)').run(req.params.id, sanitizedContent);
    res.json({ success:true });
  });

  // DELETE POST
  app.delete('/api/posts/:id', authenticate, authorize(['admin','editor']), (req,res)=>{
    const postId = req.params.id;
    db.prepare('DELETE FROM comments WHERE post_id=?').run(postId);
    db.prepare('DELETE FROM post_versions WHERE post_id=?').run(postId);
    db.prepare('DELETE FROM reactions WHERE post_id=?').run(postId);
    db.prepare('DELETE FROM bookmarks WHERE post_id=?').run(postId);
    db.prepare('DELETE FROM analytics WHERE post_id=?').run(postId);
    db.prepare('DELETE FROM posts WHERE id=?').run(postId);
    res.json({ success:true });
  });

  // COMMENTS
  app.get('/api/posts/:id/comments', (req,res)=>{
    const comments = db.prepare(`
      SELECT c.*, u.username as author_name, u.avatar_url
      FROM comments c
      LEFT JOIN users u ON c.author_id = u.id
      WHERE c.post_id=? AND c.status='approved'
      ORDER BY c.created_at ASC
    `).all(req.params.id);
    res.json(comments);
  });

  app.post('/api/posts/:id/comments', (req,res)=>{
    const { author_name, content } = req.body;
    db.prepare('INSERT INTO comments (post_id, author_name, content) VALUES (?, ?, ?)').run(req.params.id, author_name, content);
    res.json({ success:true });
  });

  // VITE middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server:{middlewareMode:true}, appType:'spa' });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname,'dist')));
    app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'dist/index.html')));
  }

  httpServer.listen(PORT, '0.0.0.0', ()=>console.log(`Server running on http://localhost:${PORT}`));
}

startServer();
