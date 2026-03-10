import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Post, Comment } from '../types.ts';
import { format, isValid } from 'date-fns';
import { motion, useScroll, useSpring } from 'framer-motion';
import { MessageSquare, Send, Clock, Share2, Bookmark } from 'lucide-react';
import { SEO } from './SEO.tsx';

export function PostDetail() {
  const { slug } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState({ author_name: '', content: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    fetch(`/api/posts/${slug}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) return;
        setPost(data);
        return fetch(`/api/posts/${data.id}/comments`);
      })
      .then(res => res ? res.json() : [])
      .then(data => setComments(Array.isArray(data) ? data : []));
  }, [slug]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !newComment.author_name || !newComment.content) return;
    setIsSubmitting(true);
    const res = await fetch(`/api/posts/${post.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newComment)
    });
    if (res.ok) {
      setNewComment({ author_name: '', content: '' });
      const freshComments = await fetch(`/api/posts/${post.id}/comments`).then(r => r.json());
      setComments(freshComments);
    }
    setIsSubmitting(false);
  };

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return 'Draft';
    const date = new Date(dateStr);
    return isValid(date) ? format(date, 'MMMM d, yyyy') : 'Draft';
  };

  if (!post) return null;

  return (
    <>
      <SEO title={post.title} description={post.excerpt} slug={post.slug} />
      <motion.div className="reading-progress" style={{ scaleX }} />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-3xl mx-auto py-16 px-4 dark:text-stone-100 transition-colors duration-300"
      >
        <header className="mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4 text-stone-400 dark:text-stone-500">
            <span className="text-[10px] uppercase tracking-widest font-bold">
              {formatDate(post.created_at)}
            </span>
            <span className="w-1 h-1 rounded-full bg-stone-300 dark:bg-stone-600" />
            <span className="text-[10px] uppercase tracking-widest font-bold flex items-center gap-1">
              <Clock size={10} /> {post.reading_time || 5} min read
            </span>
          </div>
          <h1 className="text-5xl font-serif font-bold mb-6 tracking-tight leading-tight dark:text-stone-100">
            {post.title}
          </h1>
          <div className="flex items-center justify-center gap-4 text-stone-400 dark:text-stone-500">
            <button className="hover:text-stone-900 dark:hover:text-white transition-colors"><Share2 size={18} /></button>
            <button className="hover:text-stone-900 dark:hover:text-white transition-colors"><Bookmark size={18} /></button>
          </div>
        </header>

        {/* --- Render HTML content from TinyMCE --- */}
        <div
          className="prose dark:prose-invert mb-20 max-w-none"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* --- Comments Section --- */}
        <section className="border-t border-stone-200 dark:border-stone-800 pt-16">
          <div className="flex items-center gap-2 mb-8">
            <MessageSquare size={20} className="text-stone-400 dark:text-stone-500" />
            <h3 className="text-xl font-serif font-bold dark:text-stone-100">Responses ({comments.length})</h3>
          </div>

          <form
            onSubmit={handleSubmitComment}
            className="mb-12 bg-stone-50 dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 transition-colors duration-300"
          >
            <div className="grid grid-cols-1 gap-4">
              <input
                type="text"
                placeholder="Your Name"
                value={newComment.author_name}
                onChange={e => setNewComment({ ...newComment, author_name: e.target.value })}
                className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-600 transition-colors duration-300"
                required
              />
              <textarea
                placeholder="What are your thoughts?"
                value={newComment.content}
                onChange={e => setNewComment({ ...newComment, content: e.target.value })}
                className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-600 transition-colors duration-300 min-h-[100px]"
                required
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-stone-900 dark:bg-stone-100 dark:text-stone-900 text-white rounded-xl py-2 font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all"
              >
                <Send size={16} /> Send Response
              </button>
            </div>
          </form>

          <ul className="space-y-6">
            {comments.map(c => (
              <li key={c.id} className="bg-stone-50 dark:bg-stone-900 p-4 rounded-2xl border border-stone-100 dark:border-stone-800 transition-colors duration-300">
                <p className="text-stone-800 dark:text-stone-100 font-semibold mb-1">{c.author_name}</p>
                <p className="text-stone-600 dark:text-stone-400 text-sm">{c.content}</p>
              </li>
            ))}
          </ul>
        </section>
      </motion.div>
    </>
  );
}
