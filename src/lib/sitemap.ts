import { Post } from '../types.ts';

export function createSitemap(posts: any[]) {
  const urls = posts.map(post => `
    <url>
      <loc>${process.env.APP_URL}/post/${post.slug}</loc>
      <lastmod>${new Date(post.updated_at).toISOString().split('T')[0]}</lastmod>
      <changefreq>weekly</changefreq>
      <priority>0.8</priority>
    </url>
  `).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url>
        <loc>${process.env.APP_URL}/</loc>
        <changefreq>daily</changefreq>
        <priority>1.0</priority>
      </url>
      ${urls}
    </urlset>`;
}
