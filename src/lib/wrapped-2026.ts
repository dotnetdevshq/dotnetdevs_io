// The facts behind /wrapped/2026/. The counts come from the link library (Issues 17 to 40); the events,
// the click ranking and the follower figures are fixed, as of December 24, 2026.
import { issues, issueUrl, links, sourceName, topics } from '@/lib/content';
import { highlight, type Token } from '@/lib/highlight';

export type Part = { text: string; href?: string };
export type Block = { title: string; url: string; by: string; author: string | null; issue: number; topics: string[]; microsoft: boolean };
export type IssueInfo = { number: number; month: number; date: string; url: string };
export type MonthEvent = { month: number; name: string; headline: string; parts: Part[] };
export type Favorite = { title: string; url: string; author: string; note: string };
export type Statement = { step: number; breakpoint?: boolean; lines: Token[][] };

const firstIssue = 17, lastIssue = 40;
// Filed under Issue 35 in the library, but never sent in that issue.
const notInIssue = [
  'https://learn.microsoft.com/dotnet/core/whats-new/dotnet-11/overview',
  'https://learn.microsoft.com/ef/core/what-is-new/ef-core-11.0/whatsnew',
  'https://learn.microsoft.com/ef/core/what-is-new/ef-core-11.0/breaking-changes',
];

export const blocks: Block[] = links
  .filter(link => link.issue >= firstIssue && link.issue <= lastIssue && notInIssue.indexOf(link.url) === -1)
  .map(link => ({
    title: link.title, url: link.url, by: link.author ?? sourceName(link.url), author: link.author,
    issue: link.issue, topics: link.topics, microsoft: new URL(link.url).hostname === 'devblogs.microsoft.com',
  }))
  .sort((a, b) => a.issue - b.issue);

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
export const wrappedIssues: IssueInfo[] = issues
  .filter(issue => issue.number >= firstIssue && issue.number <= lastIssue)
  .map(issue => {
    const date = new Date(`${issue.date}T00:00:00Z`);
    return { number: issue.number, month: date.getUTCMonth(), date: dateFormat.format(date), url: issueUrl(issue) };
  })
  .sort((a, b) => a.number - b.number);

export const siteCount = new Set(blocks.map(block => new URL(block.url).hostname.replace(/^www\./, ''))).size;
export const microsoftCount = blocks.filter(block => block.microsoft).length;

export const topicCounts = Object.keys(topics)
  .map(key => ({ key, label: topics[key].label, count: blocks.filter(block => block.topics.indexOf(key) !== -1).length }))
  .sort((a, b) => b.count - a.count)
  .slice(0, 9);

const authorSites: Record<string, string> = {
  'Anton Martyniuk': 'https://antondevtips.com',
  'Nikola Knežević': 'https://www.nikolatech.net',
  'Gérald Barré': 'https://www.meziantou.net',
  'Khalid Abuhakmeh': 'https://khalidabuhakmeh.com',
  'Milan Jovanović': 'https://www.milanjovanovic.tech',
};
export const people = Object.keys(authorSites)
  .map(name => ({ name, url: authorSites[name], count: blocks.filter(block => block.author === name).length }))
  .sort((a, b) => b.count - a.count);

export const events: MonthEvent[] = [
  { month: 1, name: 'February', headline: 'The first .NET 11 preview', parts: [
    { text: 'The first .NET 11 preview arrived. We featured it in ' }, { text: 'Issue 18', href: 'https://dotnet.news/p/the-net-insider-issue-18' }, { text: '.' }] },
  { month: 2, name: 'March', headline: 'MCP gets a stable C# SDK', parts: [
    { text: 'The ' }, { text: 'official MCP C# SDK reached 1.0', href: 'https://devblogs.microsoft.com/dotnet/release-v10-of-the-official-mcp-csharp-sdk/' },
    { text: ', and the .NET team opened a ' }, { text: 'repository of skills for coding agents', href: 'https://devblogs.microsoft.com/dotnet/extend-your-coding-agent-with-dotnet-skills/' }, { text: '.' }] },
  { month: 6, name: 'July', headline: 'Agent Skills, then MCP 2.0', parts: [
    { text: 'Agent Skills for .NET', href: 'https://devblogs.microsoft.com/agent-framework/agent-skills-for-net-is-now-released/' }, { text: ' became stable in Microsoft Agent Framework. Three weeks later, ' },
    { text: 'version 2.0 of the MCP C# SDK', href: 'https://devblogs.microsoft.com/dotnet/announcing-v20-of-the-official-mcp-csharp-sdk/' }, { text: ' made HTTP servers stateless by default.' }] },
  { month: 9, name: 'October', headline: 'dotnetdevs.io grows up', parts: [
    { text: 'This site went from one page of links to a ' }, { text: 'newsletter archive', href: '/newsletter/' }, { text: ' and a searchable ' }, { text: 'article library', href: '/links/' }, { text: '.' }] },
  { month: 10, name: 'November', headline: '.NET 11 ships', parts: [
    { text: '.NET 11 shipped on November 10', href: 'https://devblogs.microsoft.com/dotnet/announcing-dotnet-11/' }, { text: ' with C# 15 union types. ' },
    { text: '.NET 8 and .NET 9 reached end of support', href: 'https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/' }, { text: ' the same day. ' },
    { text: 'Aspire 17', href: 'https://aspire.dev/whats-new/aspire-17/' }, { text: ' followed a week later.' }] },
  { month: 11, name: 'December', headline: '150,000 of you on LinkedIn', parts: [
    { text: 'We published ' }, { text: 'The .NET AI Coding Playbook', href: '/playbook/' }, { text: ', and the community passed 150,000 followers on LinkedIn, up from about 122,000 a year earlier.' }] },
];

// Ranked by Beehiiv's verified unique clicks in the email edition. The last two are tied.
export const favorites: Favorite[] = [
  { title: 'Generative AI with Large Language Models in .NET and C#', url: 'https://devblogs.microsoft.com/dotnet/generative-ai-with-large-language-models-in-dotnet-and-csharp/', author: 'Jeremy Likness', note: 'A primer on tokens, embeddings, RAG and MCP, and on calling models through IChatClient.' },
  { title: '10 open source libraries every .NET developer should know', url: '/articles/top-open-source-dotnet-libraries/', author: 'Levan Jintcharadze', note: 'One library per job, with licenses checked and a note on when the built-in option is enough.' },
  { title: '10 MCP servers worth setting up for .NET development', url: '/articles/top-mcp-servers-for-dotnet-development/', author: 'Levan Jintcharadze', note: 'Which servers to give a coding agent, and a prompt to try with each one.' },
  { title: 'Extend your coding agent with .NET Skills', url: 'https://devblogs.microsoft.com/dotnet/extend-your-coding-agent-with-dotnet-skills/', author: 'Tim Heuer', note: 'How the dotnet/skills repository works, and how each skill is tested against a baseline without it.' },
  { title: 'Guard Clauses in .NET', url: 'https://www.nikolatech.net/blogs/guard-clauses-in-dotnet', author: 'Nikola Knežević', note: 'Built-in throw helpers, Ardalis.GuardClauses and writing guards for your own domain.' },
];

// Wrapped.cs. Each statement is one step of the player; a breakpoint is where it stops for the reader.
const program: { step: number; breakpoint?: boolean; code: string }[] = [
  { step: 1, code: 'var issues = await newsletter\n    .GetIssuesAsync(year: 2026);' },
  { step: 2, code: 'var links = issues\n    .SelectMany(i => i.Links)\n    .ToList();' },
  { step: 3, breakpoint: true, code: 'var topTopic = links\n    .SelectMany(l => l.Topics)\n    .CountBy(topic => topic)\n    .MaxBy(t => t.Value);' },
  { step: 5, code: 'var moments = calendar.Highlights(2026);' },
  { step: 6, breakpoint: true, code: 'var favorite = links.MaxBy(l => l.Clicks);' },
  { step: 8, code: 'var people = links\n    .CountBy(l => l.Author)\n    .OrderByDescending(a => a.Value)\n    .Take(5);' },
  { step: 9, breakpoint: true, code: 'var you = await reader.DescribeYearAsync();' },
  { step: 10, code: 'var card = Card.From(you);' },
  { step: 11, code: 'return new Wrapped(links, people, card);' },
];
export const statements: Statement[] = program.map(({ step, breakpoint, code }) => {
  const lines: Token[][] = [[]];
  for (const token of highlight(code, 'csharp')) {
    token.text.split('\n').forEach((text, i) => {
      if (i) lines.push([]);
      if (text) lines[lines.length - 1].push({ kind: token.kind, text });
    });
  }
  return { step, breakpoint, lines };
});
