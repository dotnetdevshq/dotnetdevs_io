import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteChrome } from '@/components/SiteChrome';
import { pageMetadata } from '@/lib/page-meta';
import { site, externalProps } from '@/lib/site';
import { topics } from '@/lib/content';

// A dated year in review. The figures are fixed on purpose: they cover Issues 17 to 40 as of
// December 24, 2026, and must not move when links are added to the library later.
const title = 'Wrapped 2026: the .NET year in review';
const description = 'The .NET year in review from dotnetdevs.io: 24 newsletter issues, 303 articles, the links readers clicked most and the releases that mattered in 2026.';

export const metadata: Metadata = pageMetadata('/wrapped/2026/', title, description, { published: '2026-12-28', modified: '2026-12-28' });

const stats = [
  { value: '24', label: 'newsletter issues', detail: 'Issue 17 in January to Issue 40 in December' },
  { value: '303', label: 'articles and releases', detail: 'Featured in those 24 issues, from 48 sites' },
  { value: '99', label: 'links about AI, agents or MCP', detail: 'Almost one in three' },
  { value: '150,000', label: 'LinkedIn followers', detail: 'Reached in December, up from about 122,000 a year earlier' },
];

const timeline = [
  { when: 'February', text: <>The first .NET 11 preview arrived, and we featured it in <a href="https://dotnet.news/p/the-net-insider-issue-18" {...externalProps('https://dotnet.news/p/the-net-insider-issue-18')}>Issue 18</a>.</> },
  { when: 'March', text: <>The <A href="https://devblogs.microsoft.com/dotnet/release-v10-of-the-official-mcp-csharp-sdk/">official MCP C# SDK reached 1.0</A>, and the .NET team opened a <A href="https://devblogs.microsoft.com/dotnet/extend-your-coding-agent-with-dotnet-skills/">repository of skills for coding agents</A>.</> },
  { when: 'July', text: <><A href="https://devblogs.microsoft.com/agent-framework/agent-skills-for-net-is-now-released/">Agent Skills for .NET</A> became stable in Microsoft Agent Framework. Three weeks later, <A href="https://devblogs.microsoft.com/dotnet/announcing-v20-of-the-official-mcp-csharp-sdk/">version 2.0 of the MCP C# SDK</A> made HTTP servers stateless by default.</> },
  { when: 'October', text: <>dotnetdevs.io grew from a single page of links into a <Link href="/newsletter/">newsletter archive</Link> and a searchable <Link href="/links/">article library</Link>.</> },
  { when: 'November', text: <><A href="https://devblogs.microsoft.com/dotnet/announcing-dotnet-11/">.NET 11 shipped on November 10</A> with C# 15 union types and two years of support. <A href="https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/">.NET 8 and .NET 9 reached end of support</A> the same day. <A href="https://aspire.dev/whats-new/aspire-17/">Aspire 17</A> followed a week later.</> },
  { when: 'December', text: <>We published <Link href="/playbook/">The .NET AI Coding Playbook</Link>, and the community passed 150,000 followers on LinkedIn.</> },
];

const mostClicked = [
  { title: 'Generative AI with Large Language Models in .NET and C#', url: 'https://devblogs.microsoft.com/dotnet/generative-ai-with-large-language-models-in-dotnet-and-csharp/', author: 'Jeremy Likness', note: 'A primer on tokens, embeddings, RAG and MCP, and on calling models through IChatClient.' },
  { title: '10 open source libraries every .NET developer should know', url: '/articles/top-open-source-dotnet-libraries/', author: 'Levan Jintcharadze', note: 'One library per job, with licenses checked and a note on when the built-in option is enough.' },
  { title: '10 MCP servers worth setting up for .NET development', url: '/articles/top-mcp-servers-for-dotnet-development/', author: 'Levan Jintcharadze', note: 'Which servers to give a coding agent, and a prompt to try with each one.' },
  { title: 'Extend your coding agent with .NET Skills', url: 'https://devblogs.microsoft.com/dotnet/extend-your-coding-agent-with-dotnet-skills/', author: 'Tim Heuer', note: 'How the dotnet/skills repository works, and how each skill is tested against a baseline without it.' },
  { title: 'Guard Clauses in .NET', url: 'https://www.nikolatech.net/blogs/guard-clauses-in-dotnet', author: 'Nikola Knežević', note: 'Built-in throw helpers, Ardalis.GuardClauses and writing guards for your own domain.' },
];

const topicCounts: [string, number][] = [['ai', 99], ['tooling', 73], ['releases', 47], ['data', 36], ['csharp', 34], ['aspnet-core', 33], ['security', 33], ['architecture', 32], ['performance', 30]];

const authors: [string, string, number][] = [
  ['Anton Martyniuk', 'https://antondevtips.com', 23],
  ['Nikola Knežević', 'https://www.nikolatech.net', 15],
  ['Gérald Barré', 'https://www.meziantou.net', 9],
  ['Khalid Abuhakmeh', 'https://khalidabuhakmeh.com', 8],
  ['Milan Jovanović', 'https://www.milanjovanovic.tech', 8],
];

function A({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith('/') ? <Link href={href}>{children}</Link> : <a href={href} {...externalProps(href)}>{children}</a>;
}

export default function Wrapped2026Page() {
  return <SiteChrome current="/newsletter/">
    <div className="container page">
      <article className="prose" aria-labelledby="page-title">
        <p className="eyebrow">Wrapped 2026</p>
        <h1 id="page-title">The .NET year in review</h1>
        <p className="lead">AI, agents and MCP filled more of our issues than any other topic in 2026, and the year&apos;s biggest release was .NET 11. Here is what we featured in {site.newsletter.title}, what readers clicked, and who wrote it.</p>
        <p className="updated">Published <time dateTime="2026-12-28">December 28, 2026</time>. Figures as of December 24, 2026.</p>

        <h2 id="numbers">The year in numbers</h2>
        <ul className="stat-grid wrapped-stats">{stats.map(stat => <li key={stat.label} className="stat-card">
          <span className="stat-value">{stat.value}</span><span className="stat-label">{stat.label}</span><span className="stat-detail">{stat.detail}</span>
        </li>)}</ul>

        <h2 id="timeline">How the year unfolded</h2>
        <ul>{timeline.map(item => <li key={item.when}><strong>{item.when}.</strong> {item.text}</li>)}</ul>

        <h2 id="most-clicked">What readers clicked most</h2>
        <ol>{mostClicked.map(item => <li key={item.url}><A href={item.url}>{item.title}</A> by {item.author}. {item.note}</li>)}</ol>
        <p className="updated">Ranked by the number of readers who clicked each link in the email edition, after Beehiiv filtered out automated clicks. The last two are tied. Two of the five are our own articles.</p>

        <h2 id="topics">What we featured</h2>
        <table>
          <thead><tr><th scope="col">Topic</th><th scope="col">Links in 2026</th></tr></thead>
          <tbody>{topicCounts.map(([key, count]) => <tr key={key}><td><Link href={`/links/${key}/`}>{topics[key].label}</Link></td><td>{count}</td></tr>)}</tbody>
        </table>
        <p className="updated">The nine largest topics. A link can belong to more than one, so the counts add up to more than 303.</p>

        <h2 id="authors">The people behind the links</h2>
        <p>Nothing here exists without the people who write. These five independent authors appeared most often in 2026:</p>
        <ul>{authors.map(([name, url, count]) => <li key={name}><A href={url}>{name}</A>, {count} articles</li>)}</ul>
        <p>Another 141 links, almost half of the total, came from Microsoft&apos;s developer blogs. If you write about .NET and think we missed you, send your article to <a href="mailto:info@dotnetdevs.io">info@dotnetdevs.io</a>.</p>

        <h2 id="start-here">Where to start in 2027</h2>
        <ul>
          <li><strong>Still on .NET 8 or .NET 9?</strong> Both are out of support. Move to .NET 10, which is supported until November 2028, or read <Link href="/guides/dotnet-11/">what&apos;s new in .NET 11</Link>.</li>
          <li><strong>Working with coding agents?</strong> <Link href="/playbook/">The playbook</Link> has rules an agent can read and checks your build can enforce.</li>
          <li><strong>Building agents or MCP servers?</strong> Follow the <Link href="/guides/ai-agents-mcp/">AI agents and MCP reading guide</Link>.</li>
        </ul>
        <p>Thank you for reading, sharing and writing back this year.</p>
        <p><a className="button" href={site.newsletter.subscribeUrl} {...externalProps(site.newsletter.subscribeUrl)}>Get {site.newsletter.title} on Mondays<ArrowRight size={18} aria-hidden="true" /></a></p>
      </article>
    </div>
  </SiteChrome>;
}
