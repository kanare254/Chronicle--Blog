export interface User {
  id: number;
  username: string;
  role: 'admin' | 'editor' | 'author' | 'user';
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  author: string;
  created_at: string;
  updated_at: string;
  published_at?: string;
  reading_time?: number;
  view_count?: number;
  status: 'draft' | 'in_review' | 'scheduled' | 'published';
}

export interface Comment {
  id: number;
  post_id: number;
  author_name: string;
  content: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
