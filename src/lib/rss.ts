import { Post } from '../types.ts';

export function createRSS(posts: Post[]) {
  const items = posts.map(post => `
    <item>
      <title>${post.title}</title>
      <link>${process.env.APP_URL}/post/${post.slug}</link>
      <description>${post.excerpt}</description>
      <pubDate>${new Date(post.published_at || post.created_at).toUTCString()}</pubDate>
      <guid>${process.env.APP_URL}/post/${post.slug}</guid>
    </item>
  `).join('');

  return `<?xml version="1.0" encoding="UTF-8" ?>
    <rss version="2.0">
      <channel>
        <title>Chronicle Journal</title>
        <link>${process.env.APP_URL}</link>
        <description>Thoughts, stories and ideas from the edge of the world.</description>
        ${items}
      </channel>
    </rss>`;
}
