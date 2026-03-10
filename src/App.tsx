import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar.tsx';
import { PostList } from './components/PostList.tsx';
import { PostDetail } from './components/PostDetail.tsx';
import { Login } from './components/Login.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AnalyticsDashboard } from './components/AnalyticsDashboard.tsx';
import { useAuth } from './contexts/AuthContext.tsx';

export function App() {
  const { user } = useAuth();

  return (
    <Router>
      <div className="min-h-screen flex flex-col transition-colors duration-300 bg-[#fdfcfb] dark:bg-stone-950">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<PostList />} />
            <Route path="/post/:slug" element={<PostDetail />} />
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/admin" replace />} />
            <Route path="/admin" element={user ? <AdminPanel /> : <Navigate to="/login" replace />} />
            <Route path="/analytics" element={user ? <AnalyticsDashboard /> : <Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="py-12 border-t border-stone-100 dark:border-stone-900 bg-stone-50/50 dark:bg-stone-950 transition-colors duration-300">
          <div className="max-w-5xl mx-auto px-4 text-center">
            <p className="text-stone-400 text-xs font-serif italic">
              © {new Date().getFullYear()} Chronicle Journal. Crafted with care.
            </p>
          </div>
        </footer>
      </div>
    </Router>
  );
}
