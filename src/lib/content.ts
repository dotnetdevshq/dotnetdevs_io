import issuesData from '@/content/issues.json';
import linksData from '@/content/links.json';
import mediaKitData from '@/content/media-kit.json';
import guidesData from '@/content/guides.json';
import writtenGuidesData from '@/content/written-guides.json';
import articlesData from '@/content/articles.json';
import authorsData from '@/content/authors.json';
import { site } from '@/lib/site';
import type { CodeLanguage } from '@/lib/highlight';

export type Issue = { number: number; date: string; slug: string; tags: string[]; summary?: string };
export type CuratedLink = {
  title: string; url: string; author: string | null; issue: number; topics: string[]; note: string | null;
};

// Editorial topics for the link library. The key is the URL slug under /links/.
// `description` is the short blurb shown on the page and in llms.txt; `metaDescription` is the
// search snippet (120 to 160 characters, checked by scripts/check-seo.mjs).
export const topics: Record<string, { label: string; description: string; metaDescription: string }> = {
  releases: { label: '.NET releases', description: 'Previews, release candidates, servicing updates and what changed in each.',
    metaDescription: 'Every .NET preview, release candidate and servicing update featured in The .NET Insider, with links to what changed and the articles that explain it.' },
  csharp: { label: 'C#', description: 'Language features, new syntax and practical C# techniques.',
    metaDescription: 'Curated C# articles from The .NET Insider: new language features and syntax, plus practical techniques and examples you can apply in everyday .NET code.' },
  'aspnet-core': { label: 'ASP.NET Core', description: 'Web APIs, Blazor, middleware, authentication and hosting.',
    metaDescription: 'Curated ASP.NET Core articles from The .NET Insider covering web APIs, Blazor, middleware, authentication and hosting, picked for working .NET developers.' },
  data: { label: 'Data & EF Core', description: 'EF Core, SQL, concurrency and working with data in .NET.',
    metaDescription: 'Curated EF Core and data articles from The .NET Insider covering EF Core features, SQL, queries, concurrency and practical ways to work with data in .NET.' },
  aspire: { label: 'Aspire', description: 'Building, running and deploying distributed apps with Aspire.',
    metaDescription: 'Curated Aspire articles from The .NET Insider on building, running and deploying distributed .NET apps, from local development to the cloud.' },
  ai: { label: 'AI, agents & MCP', description: 'Building AI features, agents and MCP servers with .NET.',
    metaDescription: 'Explore AI articles from The .NET Insider on building agents and MCP servers in .NET, adding chat with Microsoft.Extensions.AI and running local models.' },
  tooling: { label: 'Tooling', description: 'Visual Studio, VS Code, the .NET CLI, NuGet and developer workflow.',
    metaDescription: 'Curated tooling articles from The .NET Insider covering Visual Studio, VS Code, the .NET CLI, NuGet and the workflows that help .NET developers ship.' },
  testing: { label: 'Testing', description: 'MSTest, xUnit, test strategy and testing what you ship.',
    metaDescription: 'Curated testing articles from The .NET Insider: MSTest, xUnit, test strategy and practical ways to test the .NET code you ship with confidence.' },
  architecture: { label: 'Architecture', description: 'Design patterns, domain modelling and code quality.',
    metaDescription: 'Curated architecture articles from The .NET Insider on design patterns, domain modelling, clean code and keeping .NET codebases maintainable.' },
  performance: { label: 'Performance', description: 'Runtime performance, Native AOT and trimming.',
    metaDescription: 'Explore .NET performance articles from The .NET Insider on runtime improvements, Native AOT, memory profiling, caching and diagnosing slow apps and queries.' },
  security: { label: 'Security', description: 'Authentication, tokens, supply chain and security updates.',
    metaDescription: 'Curated security articles from The .NET Insider covering authentication, tokens, supply chain risks and the security updates .NET developers should know.' },
  observability: { label: 'Observability', description: 'Logging, tracing, metrics and diagnostics for .NET apps.',
    metaDescription: 'Curated observability articles from The .NET Insider on logging, tracing, metrics, OpenTelemetry and diagnostics for .NET apps in production.' },
  clients: { label: 'MAUI & desktop', description: 'Cross-platform and Windows client apps with .NET MAUI, WinUI and WinForms.',
    metaDescription: 'Curated .NET MAUI and desktop articles from The .NET Insider covering cross-platform and Windows client apps built with .NET MAUI, WinUI and WinForms.' },
};

export const issues: Issue[] = [...issuesData].sort((a, b) => b.number - a.number);
export const links: CuratedLink[] = [...(linksData as CuratedLink[])].sort((a, b) => b.issue - a.issue);
export const mediaKit = mediaKitData;
export const latestIssue = issues[0];

export const issueUrl = (issue: Issue) => new URL(`/p/${issue.slug}`, site.newsletter.url).href;
export const issueByNumber = (n: number) => issues.find(issue => issue.number === n);
export const linksForTopic = (topic: string) => links.filter(link => link.topics.indexOf(topic) !== -1);
// Only topics that have at least one link get a page, so no empty topic pages are published.
export const activeTopics = Object.keys(topics).filter(topic => linksForTopic(topic).length > 0);

export function sourceName(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host === 'devblogs.microsoft.com') {
    const blog = new URL(url).pathname.split('/')[1];
    const blogs: Record<string, string> = { dotnet: '.NET Blog', visualstudio: 'Visual Studio Blog', aspire: 'Aspire Blog', devops: 'Azure DevOps Blog', commandline: 'Windows Command Line Blog' };
    return blogs[blog] || 'Microsoft Dev Blogs';
  }
  return host;
}

// Dates are formatted in UTC at build time so output never depends on the build machine's locale.
export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export const pageUrl = (path: string) => new URL(path, site.canonicalUrl).href;

export type GuideSection = { title: string; intro: string; links: string[] };
export type Guide = {
  slug: string; title: string; seoTitle?: string; description: string; about?: string[];
  reviewed: string; reviewedLabel: string; intro: string; sections: GuideSection[];
};
export const guides: Guide[] = guidesData;
export const guideBySlug = (slug: string) => guides.find(guide => guide.slug === slug);
export const linkByUrl = (url: string) => links.find(link => link.url === url);
// Rendered by scripts/render-brand-assets.mjs; one 1200 × 630 card per guide.
export const guideImagePath = (guide: Guide) => `/og/guides/${guide.slug}.png`;

// Written guides are original dotnetdevs.io how-tos, rendered from structured blocks.
// Inline text supports **bold**, `code` and [links](url); see src/components/RichText.tsx.
export type WrittenBlock =
  | { p: string } | { ul: string[] } | { ol: string[] } | { checklist: string[] }
  | { table: { head: string[]; rows: string[][] } } | { faq: { q: string; a: string }[] }
  // A highlighted code sample; `label` is the file name or a short caption.
  | { code: string; language: CodeLanguage; label?: string };
export type WrittenSection = { id: string; title: string; blocks: WrittenBlock[] };
export type WrittenSource = { title: string; url: string; publisher: string; note: string | null };
export type WrittenGuide = {
  slug: string; title: string; seoTitle?: string; description: string; about?: string[];
  author: string; published: string; reviewed: string; reviewedLabel: string; intro: string; imageAlt: string;
  takeaways: string[]; sections: WrittenSection[]; sources: WrittenSource[];
};
export const writtenGuides = writtenGuidesData as unknown as WrittenGuide[];
export const writtenGuideBySlug = (slug: string) => writtenGuides.find(guide => guide.slug === slug);
// Rendered by scripts/render-brand-assets.mjs: the 1200 × 630 sharing card plus 4:3 and 1:1 crops for search.
export const writtenGuideImagePath = (guide: WrittenGuide) => `/og/guides/${guide.slug}.png`;
export const writtenGuideImages = (guide: WrittenGuide) => [
  { path: writtenGuideImagePath(guide), width: 1200, height: 630 },
  { path: `/og/guides/${guide.slug}-4x3.png`, width: 1200, height: 900 },
  { path: `/og/guides/${guide.slug}-1x1.png`, width: 1200, height: 1200 },
];
// Word count of the visible text, for reading time and Article structured data.
const blockText = (block: WrittenBlock): string[] =>
  'p' in block ? [block.p] : 'ul' in block ? block.ul : 'ol' in block ? block.ol : 'checklist' in block ? block.checklist
    : 'faq' in block ? block.faq.flatMap(item => [item.q, item.a]) : 'code' in block ? [] : [...block.table.head, ...block.table.rows.flat()];
export const writtenGuideWordCount = (guide: WrittenGuide) =>
  [guide.intro, ...guide.takeaways, ...guide.sections.flatMap(section => [section.title, ...section.blocks.flatMap(blockText)])]
    .join(' ').replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter(Boolean).length;
export const writtenGuideReadingMinutes = (guide: WrittenGuide) => Math.max(1, Math.round(writtenGuideWordCount(guide) / 230));

// Articles are our own editorial pieces: a ranked list of picks, each with verified facts,
// setup code and links to the project. Text may mark inline code with backticks.
export type ArticleLinkRef = { label: string; url: string };
// `language` is one of codeLanguages in src/lib/highlight.ts (csharp, json, shell, powershell, xml, yaml, sql, text).
export type ArticleSetup = { label: string; language: CodeLanguage; code: string };
export type ArticleItem = {
  name: string; category: string; summary: string; why: string;
  facts: { label: string; value: string }[]; setup: ArticleSetup[];
  caveat?: string; links: ArticleLinkRef[];
  // Optional: when a simpler option is enough, and a copyable prompt with the evidence a good answer shows.
  tradeoff?: string; tryPrompt?: { prompt: string; expect: string };
};
export type ArticleNote = { title: string; paragraphs?: string[]; points?: string[]; sources?: ArticleLinkRef[] };
export type Article = {
  slug: string; title: string; seoTitle?: string; description: string; about?: string[];
  author: string; published: string; reviewed: string; reviewedLabel: string; intro: string[];
  method: { title: string; points: string[] }; items: ArticleItem[]; notes: ArticleNote[];
  furtherReading: string[];
};
export const articles: Article[] = articlesData as Article[];
// Article authors. `url` is the author's own site (the byline links to it); `bio` and `profiles` feed schema.org.
export type Author = { id: string; name: string; jobTitle: string; bio: string; url: string; profiles: ArticleLinkRef[] };
export const authors: Author[] = authorsData;
// Articles and written guides name their author by id in authors.json.
const authorById = (id: string, where: string): Author => {
  const author = authors.find(a => a.id === id);
  if (!author) throw new Error(`Unknown author "${id}" on ${where}`);
  return author;
};
export const articleAuthor = (article: Article): Author => authorById(article.author, `article ${article.slug}`);
export const writtenGuideAuthor = (guide: WrittenGuide): Author => authorById(guide.author, `written guide ${guide.slug}`);
// Wrapped is our own yearly review.
export const wrappedAuthor: Author = authorById('levan-jintcharadze', 'Wrapped');
export const articleBySlug = (slug: string) => articles.find(article => article.slug === slug);
export const itemAnchor = (item: ArticleItem) => item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Rendered by scripts/render-brand-assets.mjs; one 1200 × 630 card per article.
export const articleImagePath = (article: Article) => `/og/articles/${article.slug}.png`;
