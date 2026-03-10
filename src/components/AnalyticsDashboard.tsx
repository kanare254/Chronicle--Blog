import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { motion } from 'framer-motion';
import { TrendingUp, Eye, Users, Clock, ArrowUpRight } from 'lucide-react';

export function AnalyticsDashboard() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch('/api/analytics/summary', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => { if (!data.error) setData(data); });
  }, [token]);

  if (!data) return null;

  return (
    <div className="max-w-5xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-serif font-bold mb-8">Insights</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white dark:bg-stone-900 p-6 rounded-3xl border border-stone-100 dark:border-stone-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-blue-600">
              <Eye size={20} />
            </div>
            <span className="text-[10px] font-bold text-green-500 flex items-center gap-1">
              +12% <TrendingUp size={12} />
            </span>
          </div>
          <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-1">Total Views</p>
          <h3 className="text-3xl font-serif font-bold">{data.totalViews || 0}</h3>
        </div>
        <div className="bg-white dark:bg-stone-900 p-6 rounded-3xl border border-stone-100 dark:border-stone-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-xl text-purple-600">
              <Users size={20} />
            </div>
          </div>
          <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-1">Unique Visitors</p>
          <h3 className="text-3xl font-serif font-bold">{data.uniqueVisitors || 0}</h3>
        </div>
        <div className="bg-white dark:bg-stone-900 p-6 rounded-3xl border border-stone-100 dark:border-stone-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded-xl text-orange-600">
              <Clock size={20} />
            </div>
          </div>
          <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-1">Avg. Reading Time</p>
          <h3 className="text-3xl font-serif font-bold">{data.avgReadingTime || '0m'}</h3>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border border-stone-100 dark:border-stone-800">
          <h4 className="text-xl font-serif font-bold mb-6">Top Performing Stories</h4>
          <div className="space-y-6">
            {data.topPosts?.map((post: any, i: number) => (
              <div key={i} className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-4">
                  <span className="text-stone-300 font-serif italic text-lg w-4">{i + 1}</span>
                  <p className="font-medium group-hover:text-stone-500 transition-colors">{post.title}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold">{post.view_count} views</span>
                  <ArrowUpRight size={16} className="text-stone-300 group-hover:text-stone-900 transition-colors" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
