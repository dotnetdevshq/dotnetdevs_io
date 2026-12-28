import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteChrome } from '@/components/SiteChrome';
import { Parts, SmartLink, WrappedPlayer } from '@/components/WrappedPlayer';
import { wrappedAuthor } from '@/lib/content';
import { pageMetadata } from '@/lib/page-meta';
import { serializeJsonLd, wrappedStructuredData } from '@/lib/seo';
import { site, externalProps } from '@/lib/site';
import { blocks, events, favorites, microsoftCount, people, siteCount, statements, topicCounts, wrappedIssues } from '@/lib/wrapped-2026';

const path = '/wrapped/2026/';
const title = 'Wrapped 2026: the .NET year in review';
const description = `Scroll through the .NET year in review as a C# program: ${blocks.length} links from ${wrappedIssues.length} issues, the most clicked articles, and a card for your own 2026.`;
const published = '2026-12-28', modified = '2026-12-28';
const image = { path: '/og/wrapped/2026.png', alt: `${site.newsletter.title} Wrapped 2026, with the year drawn in small violet blocks above a line of C#: return new Wrapped(links, people, card);` };
const topics = ['.NET', '.NET 11', 'C#', 'AI agents', 'Model Context Protocol'];

export const metadata: Metadata = pageMetadata(path, title, description, { image, published, modified, authors: [wrappedAuthor.url], tags: topics });

export default function Wrapped2026Page() {
  return <SiteChrome current="/newsletter/" immersive>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(wrappedStructuredData({ path, title, description, published, modified, image, topics, author: wrappedAuthor, favorites })) }} />
    <WrappedPlayer blocks={blocks} issues={wrappedIssues} topics={topicCounts} people={people} events={events} favorites={favorites} statements={statements} siteCount={siteCount} microsoftCount={microsoftCount} />
    {/* Only for browsers without JavaScript, where the player cannot run. */}
    <noscript><div className="container page">
      <article className="prose" aria-labelledby="read">
        <h1 id="read">Wrapped 2026</h1>
        <p>In 2026 we sent {wrappedIssues.length} issues of {site.newsletter.title}, with {blocks.length} links from {siteCount} sites. {topicCounts[0].count} of them were about AI, agents or MCP. Figures are as of <time dateTime="2026-12-24">December 24, 2026</time>.</p>

        <h2 id="timeline">Month by month</h2>
        <ul>{events.map(event => <li key={event.month}><strong>{event.name}.</strong> <Parts parts={event.parts} /></li>)}</ul>

        <h2 id="most-clicked">What readers clicked most</h2>
        <ol>{favorites.map(item => <li key={item.url}><SmartLink href={item.url}>{item.title}</SmartLink> by {item.author}. {item.note}</li>)}</ol>
        <p className="updated">Ranked by the number of readers who clicked each link in the email edition, after Beehiiv filtered out automated clicks. The last two are tied. Two of the five are our own articles.</p>

        <h2 id="topics">What we linked to</h2>
        <table>
          <thead><tr><th scope="col">Topic</th><th scope="col">Links in 2026</th></tr></thead>
          <tbody>{topicCounts.map(topic => <tr key={topic.key}><td><Link href={`/links/${topic.key}/`}>{topic.label}</Link></td><td>{topic.count}</td></tr>)}</tbody>
        </table>
        <p className="updated">The nine largest topics. A link can belong to more than one, so the counts add up to more than {blocks.length}.</p>

        <h2 id="authors">Who wrote it</h2>
        <p>The five independent authors we linked to most: {people.map((person, i) => <span key={person.name}>{i > 0 && (i === people.length - 1 ? ' and ' : ', ')}<SmartLink href={person.url}>{person.name}</SmartLink> ({person.count})</span>)}. Another {microsoftCount} links came from Microsoft&apos;s developer blogs. If you write about .NET and we missed you, send your article to <a href="mailto:info@dotnetdevs.io">info@dotnetdevs.io</a>.</p>
        <p><a className="button" href={site.newsletter.subscribeUrl} {...externalProps(site.newsletter.subscribeUrl)}>Get {site.newsletter.title} on Mondays<ArrowRight size={18} aria-hidden="true" /></a></p>
      </article>
    </div></noscript>
  </SiteChrome>;
}
