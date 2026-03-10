import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Post } from '../types.ts';
import { format, isValid } from 'date-fns';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function PostList() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = searchParams.get('page');
  const page = pageParam ? parseInt(pageParam) : 1;
  const currentPage = isNaN(page) ? 1 : page;

  useEffect(() => {
    setIsLoading(true);
    fetch(`/api/posts?page=${currentPage}`)
      .then(res => res.json())
      .then(data => {
        setPosts(Array.isArray(data.posts) ? data.posts : []);
        setPagination({ page: currentPage, pages: data.pages || 1 });
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch posts', err);
        setIsLoading(false);
      });
  }, [currentPage]);

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return 'Draft';
    const date = new Date(dateStr);
    return isValid(date) ? format(date, 'MMMM d, yyyy') : 'Draft';
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto py-20 text-center text-stone-400 font-serif italic dark:text-stone-500">
        Loading stories...
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 dark:text-stone-100">
      <header className="mb-16 text-center">
        <h1 className="text-5xl font-serif font-bold mb-4 tracking-tight dark:text-stone-100">The Journal</h1>
        <p className="text-stone-500 font-serif italic dark:text-stone-400">
          Thoughts, stories and ideas from the edge of the world.
        </p>
      </header>

      <div className="space-y-16">
        {posts.map((post, index) => (
          <motion.article 
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[10px] uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500">
                {formatDate(post.created_at)}
              </span>
              <span className="w-1 h-1 rounded-full bg-stone-300 dark:bg-stone-600" />
              <span className="text-[10px] uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500">
                By {post.author}
              </span>
            </div>
            
            <Link to={`/post/${post.slug}`}>
              <h2 className="text-3xl font-serif font-bold mb-3 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-colors leading-tight">
                {post.title}
              </h2>
            </Link>
            
            <p className="text-stone-600 dark:text-stone-400 font-serif leading-relaxed mb-4 line-clamp-3">
              {post.excerpt}
            </p>
            
            <Link 
              to={`/post/${post.slug}`}
              className="text-sm font-bold border-b-2 border-stone-200 dark:border-stone-700 pb-0.5 hover:border-stone-900 dark:hover:border-stone-100 transition-all"
            >
              Read More
            </Link>
          </motion.article>
        ))}
      </div>

      {pagination.pages > 1 && (
        <div className="mt-20 flex items-center justify-center gap-4 border-t border-stone-100 dark:border-stone-800 pt-10">
          <button
            disabled={page === 1}
            onClick={() => setSearchParams({ page: (page - 1).toString() })}
            className="p-2 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-sm font-medium text-stone-500 dark:text-stone-400">
            Page {page} of {pagination.pages}
          </span>
          <button
            disabled={page === pagination.pages}
            onClick={() => setSearchParams({ page: (page + 1).toString() })}
            className="p-2 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}