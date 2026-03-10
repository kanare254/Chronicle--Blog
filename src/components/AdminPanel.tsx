import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useNavigate } from 'react-router-dom';
import { Save, Layout, Eye, History, Trash2, Edit } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { Editor } from '@tinymce/tinymce-react';

export function AdminPanel() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef<Socket | null>(null);

  // Editor states
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [isPreview, setIsPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Post list and editing
  const [posts, setPosts] = useState<any[]>([]);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  // Fetch all posts for admin
  const fetchPosts = async () => {
    const res = await fetch('/api/admin/posts', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data);
    }
  };

  useEffect(() => {
    if (!user || !['admin','editor','author'].includes(user.role)) return;

    fetchPosts();

    const socket = io();
    socketRef.current = socket;
    socket.emit('join-post', 'new');
    socket.on('remote-edit', ({ content: newContent }) => setContent(newContent));

    return () => {
      socket.off('remote-edit');
      socket.disconnect();
    };
  }, [user]);

  if (!user || !['admin','editor','author'].includes(user.role)) {
    return <div className="p-20 text-center">Access Denied</div>;
  }

  // Handle TinyMCE editor change
  const handleEditorChange = (value: string) => {
    setContent(value);
    socketRef.current?.emit('edit-content', { postId: editingPostId || 'new', content: value, userId: user.id });
  };

  // Save or update post
  const handleSave = async (status: 'draft'|'published'='draft') => {
    if (!title.trim() || !content.trim() || content.trim() === '<p><br></p>') return alert('Title and content cannot be empty');

    setIsSaving(true);
    try {
      const method = editingPostId ? 'PUT' : 'POST';
      const endpoint = editingPostId ? `/api/posts/${editingPostId}` : '/api/posts';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, excerpt, content, status }),
      });
      if (!res.ok) throw new Error('Failed to save post');

      // Refresh posts list
      await fetchPosts();

      // Reset editor
      if (!editingPostId) setTitle(''); setExcerpt(''); setContent('');
      setEditingPostId(null);
      setIsSaving(false);
    } catch (err) {
      console.error(err);
      alert('Error saving post');
      setIsSaving(false);
    }
  };

  // Load post for editing
  const handleEdit = (post: any) => {
    setEditingPostId(post.id);
    setTitle(post.title);
    setExcerpt(post.excerpt || '');
    setContent(post.content);
    setIsPreview(false);
  };

  // Delete post
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    const res = await fetch(`/api/posts/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) fetchPosts();
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 dark:text-stone-100">
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold font-serif">Admin Panel</h1>
        <button className="px-4 py-2 bg-stone-900 dark:bg-stone-100 dark:text-stone-900 text-white rounded-full" onClick={()=>{
          setEditingPostId(null); setTitle(''); setExcerpt(''); setContent('');
        }}>New Post</button>
      </header>

      {/* Posts list */}
      <div className="mb-12 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-300 dark:border-stone-700">
              <th className="p-2">Title</th>
              <th className="p-2">Author</th>
              <th className="p-2">Status</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map(post=>(
              <tr key={post.id} className="border-b border-stone-200 dark:border-stone-800">
                <td className="p-2">{post.title}</td>
                <td className="p-2">{post.author}</td>
                <td className="p-2">{post.status}</td>
                <td className="p-2 flex gap-2">
                  <button className="text-blue-600" onClick={()=>handleEdit(post)}><Edit size={16}/></button>
                  <button className="text-red-600" onClick={()=>handleDelete(post.id)}><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Editor */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold font-serif">{editingPostId ? 'Edit Post' : 'New Post'}</h2>
          <div className="flex gap-2">
            <button onClick={()=>setIsPreview(!isPreview)} className="px-4 py-2 border rounded-full">{isPreview?'Editor':'Preview'}</button>
            <button onClick={()=>handleSave('published')} disabled={isSaving} className="px-4 py-2 bg-stone-900 dark:bg-stone-100 dark:text-stone-900 text-white rounded-full">Publish</button>
          </div>
        </div>

        {!isPreview ? (
          <div className="space-y-4">
            <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Title" className="w-full text-3xl font-bold border-b pb-2"/>
            <textarea value={excerpt} onChange={e=>setExcerpt(e.target.value)} placeholder="Excerpt" className="w-full border-b pb-2"/>
            <Editor
              apiKey="bj3b5g7pswwbffgf70gytrem4j54vknt1awkpkv8cyl9kx9e"
              value={content}
              onEditorChange={handleEditorChange}
              init={{
                height: 400,
                menubar: false,
                plugins: ['advlist','autolink','lists','link','image','code','table','media','wordcount'],
                toolbar:'undo redo | bold italic underline | alignleft aligncenter alignright | bullist numlist | code',
              }}
            />
          </div>
        ) : (
          <div className="prose dark:prose-invert" dangerouslySetInnerHTML={{__html: content}}/>
        )}
      </div>
    </div>
  );
}
