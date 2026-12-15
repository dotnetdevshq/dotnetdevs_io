import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteChrome } from '@/components/SiteChrome';
import { pageMetadata } from '@/lib/page-meta';
import { articles } from '@/lib/content';

export const metadata: Metadata = pageMetadata('/articles/', 'Articles for .NET developers',
  'Practical articles for C# and .NET developers: hand-checked lists of open source libraries, developer tools and MCP servers, with setup steps for each pick.');

export default function ArticlesPage() {
  return <SiteChrome current="/articles/">
    <div className="container page">
    <section className="page-intro" aria-labelledby="page-title">
      <p className="eyebrow">Articles</p>
      <h1 id="page-title">Articles</h1>
      <p className="lead">Our own write-ups for .NET developers. Every pick links to the project itself, and we check licenses, versions and setup steps against official sources before publishing.</p>
    </section>
    <section className="content-section" aria-label="All articles">
      <ul className="guide-list">
        {articles.map(article => <li key={article.slug}>
          <Link className="guide-card" href={`/articles/${article.slug}/`}>
            <span className="kicker">Article · {article.items.length} picks · Reviewed {article.reviewedLabel}</span>
            <span className="guide-card-title">{article.title}</span>
            <span className="muted">{article.description}</span>
            <span className="card-action">Read the article<ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        </li>)}
      </ul>
    </section>
    </div>
  </SiteChrome>;
}
