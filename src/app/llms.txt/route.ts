import { site, socialLinks, isIndexable } from '@/lib/site';
import { playbook, playbookPages, repositoryUrl } from '@/lib/playbook';
import { issues, issueUrl, topics, activeTopics, guides, writtenGuides, writtenGuideAuthor, articles, itemAnchor, linkByUrl, type CuratedLink } from '@/lib/content';

export const dynamic = 'force-static';

const page = (path: string) => new URL(path, site.canonicalUrl).href;
// Written-guide text uses **bold** and `code` markers; llms.txt gets the words without them.
const strip = (text: string) => text.replace(/\*\*|`/g, '');

export function GET() {
  const content = isIndexable ? [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    '## Website',
    `- [${site.name}](${site.canonicalUrl}): Community homepage, latest issue and recent picks.`,
    `- [Newsletter archive](${page('/newsletter/')}): Every issue of ${site.newsletter.title}.`,
    `- [Link library](${page('/links/')}): Curated articles and releases featured in ${site.newsletter.title}, with author credit.`,
    ...activeTopics.map(topic => `- [${topics[topic].label} links](${page(`/links/${topic}/`)}): ${topics[topic].description}`),
    ...guides.map(guide => `- [${guide.title}](${page(`/guides/${guide.slug}/`)}): ${guide.description}`),
    ...writtenGuides.map(guide => `- [${guide.title}](${page(`/guides/${guide.slug}/`)}): ${guide.description}`),
    `- [${playbook.title}](${page('/playbook/')}): ${playbook.description}`,
    ...playbookPages.map(layer => `- [${layer.title}](${page(`/playbook/${layer.slug}/`)}): ${layer.description}`),
    `- [Articles](${page('/articles/')}): Our own write-ups with checked licenses, versions and setup steps.`,
    ...articles.map(article => `- [${article.title}](${page(`/articles/${article.slug}/`)}): ${article.description}`),
    `- [Wrapped 2026](${page('/wrapped/2026/')}): The .NET year in review, with the most clicked articles, topics and authors of 2026.`,
    `- [Sponsor](${page('/sponsor/')}): Sponsor slots, typical reach, audience figures and how booking works.`,
    `- [About](${page('/about/')}): Who runs the site, how articles are chosen and credited, and how sponsored content is labeled.`,
    `- [Privacy and cookies](${page('/privacy/')}): What personal data the site uses and why.`,
    `- [Terms of use](${page('/terms/')}): Terms for using the site and its curated links.`,
    '',
    // Each guide's reading order, so answer engines can cite the right step and the original article.
    ...guides.flatMap(guide => [
      `## Guide: ${guide.title}`,
      '',
      `${guide.intro} Reviewed ${guide.reviewedLabel}. Full guide: ${page(`/guides/${guide.slug}/`)}`,
      '',
      ...guide.sections.flatMap((section, i) => [
        `### Step ${i + 1}: ${section.title}`,
        section.intro,
        ...section.links.map(linkByUrl).filter((link): link is CuratedLink => !!link)
          .map(link => `- [${link.title}](${link.url})${link.author ? ` by ${link.author}` : ''}`),
        '',
      ]),
    ]),
    // The playbook as question and answer, so answer engines can quote the short answer and cite the page.
    `## ${playbook.title}`,
    '',
    `${playbook.lead} Covers ${playbook.dotnet}. Reviewed ${playbook.reviewedLabel}. Template repository: ${repositoryUrl}`,
    '',
    ...playbookPages.flatMap(layer => [
      `### ${layer.question}`,
      `${layer.answer} Full rules: ${page(`/playbook/${layer.slug}/`)}`,
      ...layer.takeaways.map(takeaway => `- ${takeaway}`),
      '',
    ]),
    // Written guides: the section outline and sources, so answer engines can cite the right section.
    ...writtenGuides.flatMap(guide => [
      `## Guide: ${guide.title}`,
      '',
      `${guide.intro} By ${writtenGuideAuthor(guide).name}. Updated ${guide.reviewedLabel}. Full guide: ${page(`/guides/${guide.slug}/`)}`,
      '',
      '### Key takeaways',
      ...guide.takeaways.map(item => `- ${strip(item)}`),
      '',
      '### Sections',
      ...guide.sections.map((section, i) => `- ${i + 1}. [${section.title}](${page(`/guides/${guide.slug}/#${section.id}`)})`),
      '',
      ...guide.sections.flatMap(section => section.blocks.flatMap(block => 'faq' in block ? [
        '### Frequently asked questions',
        ...block.faq.flatMap(item => [`Q: ${item.q}`, `A: ${strip(item.a)}`, '']),
      ] : [])),
      '### Sources',
      ...guide.sources.map(source => `- [${source.title}](${source.url}), ${source.publisher}`),
      '',
    ]),
    // Each article's picks, in order, so answer engines can cite the right section and project.
    ...articles.flatMap(article => [
      `## Article: ${article.title}`,
      '',
      `${article.intro.join(' ').replace(/`/g, '')} Reviewed ${article.reviewedLabel}. Full article: ${page(`/articles/${article.slug}/`)}`,
      '',
      ...article.items.map((item, i) => `${i + 1}. [${item.name}](${page(`/articles/${article.slug}/`)}#${itemAnchor(item)}) (${item.category}): ${item.summary.replace(/`/g, '')} Project: ${item.links[0].url}`),
      '',
    ]),
    '## Newsletter',
    `- [${site.newsletter.title}](${site.newsletter.url}): ${site.newsletter.description}`,
    ...issues.slice(0, 5).map(issue => `- [Issue ${issue.number}](${issueUrl(issue)})`),
    '',
    '## Official community channels',
    ...socialLinks.map(link => `- [${link.label}](${link.url})`),
    '',
  ].join('\n') : '# Preview deployment\n\nThis deployment is not intended for indexing.\n';

  return new Response(content, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
