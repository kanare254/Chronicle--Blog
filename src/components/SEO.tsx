import React, { useEffect } from 'react';

interface SEOProps {
  title: string;
  description: string;
  image?: string;
  type?: string;
  slug?: string;
}

export function SEO({ title, description, image, type = 'article', slug }: SEOProps) {
  const siteName = 'Chronicle';
  const fullTitle = `${title} | ${siteName}`;
  const url = slug ? `${window.location.origin}/post/${slug}` : window.location.origin;

  useEffect(() => {
    document.title = fullTitle;
    
    const metaTags = {
      'description': description,
      'og:title': fullTitle,
      'og:description': description,
      'og:type': type,
      'og:url': url,
      'twitter:card': 'summary_large_image',
      'twitter:title': fullTitle,
      'twitter:description': description,
    };

    if (image) {
      (metaTags as any)['og:image'] = image;
      (metaTags as any)['twitter:image'] = image;
    }

    Object.entries(metaTags).forEach(([name, content]) => {
      let element = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
      if (!element) {
        element = document.createElement('meta');
        if (name.startsWith('og:')) {
          element.setAttribute('property', name);
        } else {
          element.setAttribute('name', name);
        }
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    });

    // JSON-LD
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": type === 'article' ? "BlogPosting" : "WebSite",
      "headline": title,
      "description": description,
      "url": url,
      "author": {
        "@type": "Person",
        "name": "Chronicle Author"
      }
    };

    let script = document.querySelector('script[type="application/ld+json"]');
    if (!script) {
      script = document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);

  }, [title, description, image, type, url]);

  return null;
}
