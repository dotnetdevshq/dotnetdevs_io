import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { SiteChrome } from '@/components/SiteChrome';
import { LinkCard } from '@/components/LinkCard';
import { RichText } from '@/components/RichText';
import { pageMetadata } from '@/lib/page-meta';
import { site, externalProps } from '@/lib/site';
import { articleStructuredData, serializeJsonLd } from '@/lib/seo';
import { articles, articleBySlug, articleAuthor, articleImagePath, itemAnchor, formatDate, linkByUrl, type ArticleLinkRef, type CuratedLink } from '@/lib/content';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return articles.map(article => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = articleBySlug((await params).slug);
  if (!article) return {};
  return pageMetadata(`/articles/${article.slug}/`, article.seoTitle ?? article.title, article.description, {
    image: { path: articleImagePath(article), alt: `${article.title}: an article from ${site.name}` },
    published: article.published, modified: article.reviewed, authors: [articleAuthor(article).url],
  });
}

function RefLink({ link }: { link: ArticleLinkRef }) {
  return link.url.startsWith('/')
    ? <Link href={link.url}>{link.label}<ArrowRight size={14} aria-hidden="true" /></Link>
    : <a href={link.url} {...externalProps(link.url)}>{link.label}<ArrowUpRight size={14} aria-hidden="true" /></a>;
}

export default async function ArticlePage({ params }: Props) {
  const article = articleBySlug((await params).slug);
  if (!article) notFound();
  const author = articleAuthor(article);
  const reading = article.furtherReading.map(linkByUrl).filter((l): l is CuratedLink => !!l);
  return <SiteChrome current="/articles/">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleStructuredData(article)) }} />
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/articles/">Articles</Link><span aria-hidden="true">/</span><span>{article.title}</span></nav>
      <section className="guide-hero" aria-labelledby="page-title">
        <p className="kicker">Article · {article.items.length} picks · Published <time dateTime={article.published}>{formatDate(article.published)}</time></p>
        <h1 id="page-title">{article.title}</h1>
        <p className="byline">By <a href={author.url} {...externalProps(author.url)} rel="author noopener">{author.name}</a><span className="muted">, {author.jobTitle}</span></p>
        {article.intro.map((paragraph, i) => <p key={i} className="lead"><RichText text={paragraph} /></p>)}
      </section>

      <div className="with-sidebar">
        <aside className="sidebar sidebar-sticky">
          <nav aria-labelledby="toc-heading">
            <h2 id="toc-heading" className="sidebar-heading">In this article</h2>
            <ol className="side-list toc-list">
              {article.items.map((item, i) => <li key={item.name}><a href={`#${itemAnchor(item)}`}><span className="toc-number">{i + 1}</span><span>{item.name}</span></a></li>)}
            </ol>
          </nav>
          <a className="side-callout" href={site.newsletter.subscribeUrl} {...externalProps(site.newsletter.subscribeUrl)}>
            <strong>Get the next issue</strong>
            <span className="muted small">New tools and libraries land in {site.newsletter.title} first.</span>
          </a>
        </aside>

        <div className="main-column steps">
          <section className="step-card article-note" aria-labelledby="method-title">
            <h2 id="method-title">{article.method.title}</h2>
            <ul>{article.method.points.map((point, i) => <li key={i}><RichText text={point} /></li>)}</ul>
          </section>

          {article.items.map((item, i) => <section key={item.name} id={itemAnchor(item)} className="step-card pick-card" aria-labelledby={`${itemAnchor(item)}-title`}>
            <div className="step-heading">
              <span className="step-number" aria-hidden="true">{i + 1}</span>
              <div>
                <p className="kicker kicker-muted">{item.category}</p>
                <h2 id={`${itemAnchor(item)}-title`}>{item.name}</h2>
              </div>
            </div>
            <p><RichText text={item.summary} /></p>
            <p><strong>Why it made the list:</strong> <RichText text={item.why} /></p>
            {item.tradeoff && <p className="pick-tradeoff"><strong>When to skip it:</strong> <RichText text={item.tradeoff} /></p>}
            <dl className="pick-facts">
              {item.facts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd><RichText text={fact.value} /></dd></div>)}
            </dl>
            {item.setup.map(block => <figure key={block.label} className="code-figure">
              <figcaption>{block.label}</figcaption>
              <pre className="code-block" tabIndex={0}><code className={`language-${block.language}`}>{block.code}</code></pre>
            </figure>)}
            {item.tryPrompt && <figure className="code-figure prompt-figure">
              <figcaption>Prompt to try</figcaption>
              <pre className="code-block" tabIndex={0}><code className="language-text">{item.tryPrompt.prompt}</code></pre>
              <p className="prompt-expect"><strong>What to expect:</strong> <RichText text={item.tryPrompt.expect} /></p>
            </figure>}
            {item.caveat && <p className="pick-caveat"><strong>Worth knowing:</strong> <RichText text={item.caveat} /></p>}
            <ul className="pick-links" aria-label={`${item.name} links`}>
              {item.links.map(link => <li key={link.url}><RefLink link={link} /></li>)}
            </ul>
          </section>)}

          {article.notes.map((note, n) => <section key={note.title} className="step-card article-note" aria-labelledby={`note-${n + 1}`}>
            <h2 id={`note-${n + 1}`}>{note.title}</h2>
            {note.paragraphs?.map((paragraph, i) => <p key={i}><RichText text={paragraph} /></p>)}
            {note.points && <ul>{note.points.map((point, i) => <li key={i}><RichText text={point} /></li>)}</ul>}
            {note.sources && <ul className="pick-links">{note.sources.map(link => <li key={link.url}><RefLink link={link} /></li>)}</ul>}
          </section>)}

          {reading.length > 0 && <section className="step-card" aria-labelledby="reading-title">
            <h2 id="reading-title">Further reading from our library</h2>
            <p className="muted">Articles on these tools that we have featured in {site.newsletter.title}.</p>
            <div className="row-list">{reading.map(link => <LinkCard key={link.url} link={link} />)}</div>
          </section>}

          <p className="page-note">Reviewed <time dateTime={article.reviewed}>{article.reviewedLabel}</time>. Versions, licenses, setup steps and tool capabilities were checked against each project&apos;s repository, documentation and package page on that date. That is a documentation review: we did not compile every sample or run every server for it. Project names and trademarks belong to their owners; {site.brand} is not affiliated with them.</p>
        </div>
      </div>
    </div>
  </SiteChrome>;
}
