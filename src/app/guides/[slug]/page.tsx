import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteChrome } from '@/components/SiteChrome';
import { LinkCard } from '@/components/LinkCard';
import { GuideCard } from '@/components/GuideCard';
import { WrittenGuidePage } from '@/components/WrittenGuidePage';
import { pageMetadata } from '@/lib/page-meta';
import { site, externalProps } from '@/lib/site';
import { guideStructuredData, serializeJsonLd } from '@/lib/seo';
import { guides, guideBySlug, guideImagePath, writtenGuides, writtenGuideBySlug, writtenGuideImagePath, writtenGuideAuthor, linkByUrl, type CuratedLink } from '@/lib/content';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return [...guides, ...writtenGuides].map(guide => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const written = writtenGuideBySlug(slug);
  if (written) return pageMetadata(`/guides/${written.slug}/`, written.seoTitle ?? written.title, written.description, {
    image: { path: writtenGuideImagePath(written), alt: written.imageAlt },
    modified: written.reviewed, published: written.published,
    authors: [writtenGuideAuthor(written).url], tags: written.about,
  });
  const guide = guideBySlug(slug);
  if (!guide) return {};
  return pageMetadata(`/guides/${guide.slug}/`, guide.seoTitle ?? guide.title, guide.description, {
    image: { path: guideImagePath(guide), alt: `${guide.title}: a reading guide from ${site.name}` },
    modified: guide.reviewed,
  });
}

export default async function GuidePage({ params }: Props) {
  const slug = (await params).slug;
  const written = writtenGuideBySlug(slug);
  if (written) return <WrittenGuidePage guide={written} />;
  const guide = guideBySlug(slug);
  if (!guide) notFound();
  const articleCount = guide.sections.reduce((n, s) => n + s.links.length, 0);
  return <SiteChrome current="/guides/">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(guideStructuredData(guide)) }} />
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/guides/">Guides</Link><span aria-hidden="true">/</span><span>{guide.title}</span></nav>
      <section className="guide-hero" aria-labelledby="page-title">
        <p className="kicker">Guide · {guide.sections.length} steps · {articleCount} articles · Reviewed <time dateTime={guide.reviewed}>{guide.reviewedLabel}</time></p>
        <h1 id="page-title">{guide.title}</h1>
        <p className="lead">{guide.intro}</p>
      </section>

      <div className="with-sidebar">
        <aside className="sidebar sidebar-sticky">
          <nav aria-labelledby="toc-heading">
            <h2 id="toc-heading" className="sidebar-heading">In this guide</h2>
            <ol className="side-list toc-list">
              {guide.sections.map((section, i) => <li key={section.title}><a href={`#step-${i + 1}`}><span className="toc-number">{i + 1}</span><span>{section.title}</span></a></li>)}
            </ol>
          </nav>
          <a className="side-callout" href={site.newsletter.subscribeUrl} {...externalProps(site.newsletter.subscribeUrl)}>
            <strong>Get the next issue</strong>
            <span className="muted small">New articles on these topics land in {site.newsletter.title} first.</span>
          </a>
        </aside>

        <div className="main-column steps">
          {guide.sections.map((section, i) => <section key={section.title} id={`step-${i + 1}`} className="step-card" aria-labelledby={`step-${i + 1}-title`}>
            <div className="step-heading">
              <span className="step-number" aria-hidden="true">{i + 1}</span>
              <div>
                <h2 id={`step-${i + 1}-title`}>{section.title}</h2>
                <p className="muted">{section.intro}</p>
              </div>
            </div>
            <div className="row-list">{section.links.map(linkByUrl).filter((l): l is CuratedLink => !!l).map(link => <LinkCard key={link.url} link={link} />)}</div>
          </section>)}
          {guides.length + writtenGuides.length > 1 && <nav className="more-guides" aria-labelledby="more-guides-heading">
            <h2 id="more-guides-heading" className="sidebar-heading">More guides</h2>
            <ul className="guide-list">
              {guides.filter(other => other.slug !== guide.slug).map(other => <li key={other.slug}><GuideCard guide={other} /></li>)}
              {writtenGuides.map(other => <li key={other.slug}><GuideCard guide={other} written /></li>)}
            </ul>
          </nav>}
          <p className="page-note">Step introductions are dotnetdevs.io commentary. Every article belongs to its author; see <Link href="/links/">the full library</Link> for everything we have featured.</p>
        </div>
      </div>
    </div>
  </SiteChrome>;
}
