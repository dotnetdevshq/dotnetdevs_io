import { site, socialLinks } from '@/lib/site';
import legal from '@/content/legal.json';
import { guideImagePath, articleImagePath, articleAuthor, writtenGuideAuthor, itemAnchor, linkByUrl, writtenGuideImages, writtenGuideWordCount, writtenGuideReadingMinutes, type Article, type Author, type CuratedLink, type Guide, type WrittenGuide } from '@/lib/content';
import { playbook, playbookPages, repositoryUrl, sourceUrl, type PlaybookPage } from '@/lib/playbook';

const id = (fragment: string) => new URL(`#${fragment}`, site.canonicalUrl).href;

// Describe only the community and content actually presented on the homepage.
export const communityStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': id('organization'),
      name: site.name, alternateName: site.brand,
      url: site.canonicalUrl, description: site.description,
      ...(site.logo ? { logo: new URL(site.logo, site.canonicalUrl).href } : {}),
      sameAs: socialLinks.map(link => link.url),
      founder: { '@id': id('founder') },
    },
    {
      '@type': 'WebSite', '@id': id('website'),
      name: site.name, alternateName: site.brand, url: site.canonicalUrl,
      description: site.description, inLanguage: 'en',
      publisher: { '@id': id('organization') },
    },
    {
      '@type': 'WebPage', '@id': id('webpage'),
      name: site.title, url: site.canonicalUrl, description: site.description,
      inLanguage: 'en', isPartOf: { '@id': id('website') },
      about: { '@id': id('organization') },
      primaryImageOfPage: {
        '@type': 'ImageObject', url: new URL(site.sharingImage, site.canonicalUrl).href,
        width: 1200, height: 630,
      },
      mentions: {
        '@type': 'CreativeWork', name: site.newsletter.title,
        url: site.newsletter.url, description: site.newsletter.description,
      },
    },
  ],
};

const founder = {
  '@type': 'Person', '@id': id('founder'), name: legal.owner,
  jobTitle: 'Software engineer', knowsAbout: ['C#', '.NET', 'ASP.NET Core', 'Entity Framework Core', 'Aspire'],
  homeLocation: { '@type': 'Place', name: `${legal.city}, ${legal.country}` },
};

// The About page names the person behind the brand and links back to the homepage entities.
export const aboutStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage', '@id': `${new URL('/about/', site.canonicalUrl).href}#webpage`,
      name: `About ${site.brand}`, url: new URL('/about/', site.canonicalUrl).href, inLanguage: 'en',
      isPartOf: { '@id': id('website') }, about: { '@id': id('organization') }, mainEntity: { '@id': id('founder') },
    },
    { ...founder, worksFor: { '@id': id('organization') } },
  ],
};

// A guide is a curated, ordered reading list: a CollectionPage whose main entity is
// the list of linked articles, credited to their authors where the library knows them.
// It refers back to the homepage graph by @id instead of repeating the organization.
export function guideStructuredData(guide: Guide) {
  const url = new URL(`/guides/${guide.slug}/`, site.canonicalUrl).href;
  const items = guide.sections.flatMap(section => section.links.map(linkByUrl)
    .filter((link): link is CuratedLink => !!link)
    .map(link => ({ link, section: section.title })));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': `${url}#webpage`,
        name: guide.seoTitle ?? guide.title, headline: guide.title, url,
        description: guide.description, abstract: guide.intro, inLanguage: 'en',
        dateModified: guide.reviewed,
        isPartOf: { '@id': id('website') }, publisher: { '@id': id('organization') },
        breadcrumb: { '@id': `${url}#breadcrumb` }, mainEntity: { '@id': `${url}#reading-list` },
        primaryImageOfPage: { '@type': 'ImageObject', url: new URL(guideImagePath(guide), site.canonicalUrl).href, width: 1200, height: 630 },
        ...(guide.about?.length ? { about: guide.about.map(name => ({ '@type': 'Thing', name })), keywords: guide.about.join(', ') } : {}),
      },
      {
        '@type': 'ItemList', '@id': `${url}#reading-list`,
        name: `${guide.title}: reading order`, itemListOrder: 'https://schema.org/ItemListOrderAscending',
        numberOfItems: items.length,
        itemListElement: items.map(({ link, section }, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': 'Article', name: link.title, url: link.url, about: section,
            ...(link.author ? { author: { '@type': 'Person', name: link.author } } : {}),
          },
        })),
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.name, item: site.canonicalUrl },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: new URL('/guides/', site.canonicalUrl).href },
          { '@type': 'ListItem', position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };
}

const playbookUrl = new URL('/playbook/', site.canonicalUrl).href;
const playbookAuthor = { '@type': 'Person', '@id': id('founder'), name: legal.owner, url: new URL('/about/', site.canonicalUrl).href };
const playbookCrumbs = [
  { '@type': 'ListItem', position: 1, name: site.name, item: site.canonicalUrl },
  { '@type': 'ListItem', position: 2, name: 'Playbook', item: playbookUrl },
];

// The playbook hub: a collection whose parts are the layer pages, based on the public template repository.
export function playbookHubStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': `${playbookUrl}#webpage`,
        name: playbook.seoTitle, headline: playbook.title, url: playbookUrl,
        description: playbook.description, abstract: playbook.lead, inLanguage: 'en',
        dateModified: playbook.reviewed, author: playbookAuthor,
        isPartOf: { '@id': id('website') }, publisher: { '@id': id('organization') },
        breadcrumb: { '@id': `${playbookUrl}#breadcrumb` },
        about: playbook.about.map(name => ({ '@type': 'Thing', name })), keywords: playbook.about.join(', '),
        isBasedOn: { '@type': 'SoftwareSourceCode', name: playbook.repository, codeRepository: repositoryUrl, programmingLanguage: 'C#', license: 'https://opensource.org/license/mit' },
        hasPart: playbookPages.map(page => ({ '@id': `${new URL(`/playbook/${page.slug}/`, site.canonicalUrl).href}#article` })),
      },
      { '@type': 'BreadcrumbList', '@id': `${playbookUrl}#breadcrumb`, itemListElement: playbookCrumbs },
    ],
  };
}

// A layer page: a technical article that answers one question, credited to its author,
// with the review date shown on the page and the rule files it is based on.
export function playbookPageStructuredData(page: PlaybookPage) {
  const url = new URL(`/playbook/${page.slug}/`, site.canonicalUrl).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle', '@id': `${url}#article`,
        name: page.seoTitle, headline: page.title, url, mainEntityOfPage: url,
        description: page.description, abstract: page.answer, inLanguage: 'en',
        dateModified: page.reviewed, author: playbookAuthor,
        publisher: { '@id': id('organization') },
        isPartOf: { '@id': `${playbookUrl}#webpage` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        about: page.about.map(name => ({ '@type': 'Thing', name })), keywords: page.about.join(', '),
        isBasedOn: page.sources.map(source => ({ '@type': 'SoftwareSourceCode', name: source.path, url: sourceUrl(source.path), codeRepository: repositoryUrl })),
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [...playbookCrumbs, { '@type': 'ListItem', position: 3, name: page.shortTitle, item: url }],
      },
    ],
  };
}

// Keep editable text from breaking out of the JSON-LD script element.
// An article is our own writing: an Article whose main entity is the ranked list of picks.
// Each pick points at its section on the page and at the project's own site.
function personNode(author: Author) {
  return {
    '@type': 'Person', '@id': `${author.url}#person`, name: author.name, url: author.url,
    jobTitle: author.jobTitle, description: author.bio, sameAs: author.profiles.map(profile => profile.url),
  };
}

export function articleStructuredData(article: Article) {
  const url = new URL(`/articles/${article.slug}/`, site.canonicalUrl).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', '@id': `${url}#article`,
        headline: article.title, name: article.seoTitle ?? article.title, url,
        description: article.description, inLanguage: 'en',
        datePublished: article.published, dateModified: article.reviewed,
        author: personNode(articleAuthor(article)), publisher: { '@id': id('organization') },
        isPartOf: { '@id': id('website') }, mainEntityOfPage: url,
        breadcrumb: { '@id': `${url}#breadcrumb` }, mainEntity: { '@id': `${url}#list` },
        image: { '@type': 'ImageObject', url: new URL(articleImagePath(article), site.canonicalUrl).href, width: 1200, height: 630 },
        ...(article.about?.length ? { about: article.about.map(name => ({ '@type': 'Thing', name })), keywords: article.about.join(', ') } : {}),
      },
      {
        '@type': 'ItemList', '@id': `${url}#list`, name: article.title,
        itemListOrder: 'https://schema.org/ItemListOrderAscending', numberOfItems: article.items.length,
        itemListElement: article.items.map((item, i) => ({
          '@type': 'ListItem', position: i + 1, name: item.name, url: `${url}#${itemAnchor(item)}`,
          item: {
            '@type': 'SoftwareApplication', name: item.name, applicationCategory: 'DeveloperApplication',
            description: item.summary.replace(/`/g, ''), url: item.links[0].url,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.name, item: site.canonicalUrl },
          { '@type': 'ListItem', position: 2, name: 'Articles', item: new URL('/articles/', site.canonicalUrl).href },
          { '@type': 'ListItem', position: 3, name: article.title, item: url },
        ],
      },
    ],
  };
}

// Wrapped: our own yearly review, whose main entity is the ranked list of the articles readers clicked most.
export function wrappedStructuredData(page: { path: string; title: string; description: string; published: string; modified: string; image: { path: string; alt: string }; topics: string[]; author: Author; favorites: { title: string; url: string; author: string }[] }) {
  const url = new URL(page.path, site.canonicalUrl).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', '@id': `${url}#article`,
        headline: page.title, url, mainEntityOfPage: url,
        description: page.description, inLanguage: 'en', isAccessibleForFree: true,
        datePublished: page.published, dateModified: page.modified,
        author: personNode(page.author), publisher: { '@id': id('organization') },
        isPartOf: { '@id': id('website') }, breadcrumb: { '@id': `${url}#breadcrumb` }, mainEntity: { '@id': `${url}#most-clicked` },
        image: { '@type': 'ImageObject', url: new URL(page.image.path, site.canonicalUrl).href, width: 1200, height: 630, caption: page.image.alt },
        about: page.topics.map(name => ({ '@type': 'Thing', name })), keywords: page.topics.join(', '),
      },
      {
        '@type': 'ItemList', '@id': `${url}#most-clicked`, name: 'The articles readers clicked most in 2026',
        itemListOrder: 'https://schema.org/ItemListOrderAscending', numberOfItems: page.favorites.length,
        itemListElement: page.favorites.map((item, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: { '@type': 'Article', name: item.title, url: new URL(item.url, site.canonicalUrl).href, author: { '@type': 'Person', name: item.author } },
        })),
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.name, item: site.canonicalUrl },
          { '@type': 'ListItem', position: 2, name: 'Newsletter', item: new URL('/newsletter/', site.canonicalUrl).href },
          { '@type': 'ListItem', position: 3, name: page.title, item: url },
        ],
      },
    ],
  };
}

// A written guide is an original how-to: an Article with its author from authors.json,
// published and modified dates, and the sources it cites. It refers back to the homepage graph by @id.
export function writtenGuideStructuredData(guide: WrittenGuide) {
  const url = new URL(`/guides/${guide.slug}/`, site.canonicalUrl).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', '@id': `${url}#article`,
        headline: guide.title, name: guide.seoTitle ?? guide.title, url, mainEntityOfPage: url,
        description: guide.description, abstract: guide.intro, inLanguage: 'en',
        datePublished: guide.published, dateModified: guide.reviewed,
        author: personNode(writtenGuideAuthor(guide)),
        isPartOf: { '@id': id('website') }, publisher: { '@id': id('organization') },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        image: writtenGuideImages(guide).map(image => ({ '@type': 'ImageObject', url: new URL(image.path, site.canonicalUrl).href, width: image.width, height: image.height, caption: guide.imageAlt })),
        wordCount: writtenGuideWordCount(guide), timeRequired: `PT${writtenGuideReadingMinutes(guide)}M`,
        isAccessibleForFree: true, audience: { '@type': 'Audience', audienceType: 'Developers and technical content creators' },
        articleSection: guide.sections.map(section => section.title),
        citation: guide.sources.map(source => ({ '@type': 'CreativeWork', name: source.title, url: source.url })),
        ...(guide.about?.length ? { about: guide.about.map(name => ({ '@type': 'Thing', name })), keywords: guide.about.join(', ') } : {}),
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.name, item: site.canonicalUrl },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: new URL('/guides/', site.canonicalUrl).href },
          { '@type': 'ListItem', position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };
}

// Keep editable text from breaking out of the JSON-LD script element.
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
