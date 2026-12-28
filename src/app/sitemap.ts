import type { MetadataRoute } from 'next';
import { site, isIndexable } from '@/lib/site';
import { activeTopics, guides, writtenGuides, articles } from '@/lib/content';
import { playbookPages } from '@/lib/playbook';
export const dynamic = 'force-static';

// Every real, canonical, indexable page. Paths end in "/" to match trailingSlash: true.
const sitePaths = ['/', '/newsletter/', '/links/', ...activeTopics.map(topic => `/links/${topic}/`), '/guides/', ...[...guides, ...writtenGuides].map(guide => `/guides/${guide.slug}/`), '/playbook/', ...playbookPages.map(page => `/playbook/${page.slug}/`), '/articles/', ...articles.map(article => `/articles/${article.slug}/`), '/wrapped/2026/', '/sponsor/', '/about/', '/privacy/', '/terms/'];

export default function sitemap(): MetadataRoute.Sitemap {
  // Avoid fabricated lastmod dates.
  return isIndexable ? sitePaths.map(path => ({ url: new URL(path, site.canonicalUrl).href })) : [];
}
