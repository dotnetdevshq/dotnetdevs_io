import { existsSync, readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const site = JSON.parse(readFileSync('src/config/site.json', 'utf8'));
const html = readFileSync('out/index.html', 'utf8');
const robots = readFileSync('out/robots.txt', 'utf8');
const sitemap = readFileSync('out/sitemap.xml', 'utf8');
const llms = readFileSync('out/llms.txt', 'utf8');
const preview = process.env.SITE_NOINDEX === '1' || process.env.VERCEL_ENV === 'preview'
  || (process.env.CF_PAGES === '1' && !!process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== (process.env.SITE_PRODUCTION_BRANCH || 'main'));
const decode = value => value.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = new Map([...html.matchAll(/<meta\s+[^>]*>/g)].map(([tag]) => {
  const name = tag.match(/(?:name|property)="([^"]+)"/)?.[1];
  const content = tag.match(/content="([^"]*)"/)?.[1];
  return [name, content === undefined ? undefined : decode(content)];
}));
assert.equal(decode(html.match(/<title>([^<]+)<\/title>/)?.[1] || ''), site.title);
assert.equal(meta.get('description'), site.description);
assert.equal(meta.get('og:url'), site.canonicalUrl);
assert.equal(meta.get('og:site_name'), site.name);
assert.equal(meta.get('twitter:card'), 'summary_large_image');
assert.equal(meta.get('og:image'), new URL(site.sharingImage, site.canonicalUrl).href);
assert.equal(meta.get('twitter:image:alt'), `${site.name}: ${site.newsletter.title}`);
assert.match(html, /<html[^>]*lang="en"/);
assert.equal([...html.matchAll(/<h1\b/g)].length, 1, 'One clear primary heading');
assert(html.includes(site.description), 'Entity description must be visible in server-rendered content');
assert.equal(meta.get('google-site-verification'), process.env.GOOGLE_SITE_VERIFICATION || undefined);
assert.equal(meta.get('msvalidate.01'), process.env.BING_SITE_VERIFICATION || undefined);

const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1, 'Exactly one JSON-LD graph on the homepage');
const schema = JSON.parse(scripts[0][1]);
assert.equal(schema['@context'], 'https://schema.org');
const graph = schema['@graph'];
assert.equal(graph.length, 3);
const entity = type => graph.find(node => node['@type'] === type);
const org = entity('Organization'), website = entity('WebSite'), page = entity('WebPage');
assert.equal(org.name, site.name);
assert.equal(org.url, site.canonicalUrl);
assert.equal(org.logo, site.logo ? new URL(site.logo, site.canonicalUrl).href : undefined);
const socials = site.socials.filter(link => link.enabled && link.url).sort((a, b) => a.order - b.order);
assert.deepEqual(org.sameAs, socials.map(link => link.url));
assert.equal(website.publisher['@id'], org['@id']);
assert.equal(page.isPartOf['@id'], website['@id']);
assert.equal(page.about['@id'], org['@id']);
assert.equal(page.mentions.url, site.newsletter.url);
assert.equal(page.mentions.name, site.newsletter.title);
assert.equal(page.description, site.description);
assert.equal(new Set(graph.map(node => node['@id'])).size, 3);

assert.match(robots, /^User-Agent: \*$/mi);
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => decode(match[1]));
assert.match(sitemap, /xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9"/);
assert(!sitemap.includes('<lastmod>'), 'Do not publish invented modification dates');
if (preview) {
  assert(!html.includes('googletagmanager.com/gtag/js'), 'Preview must not load analytics');
  assert.match(meta.get('robots'), /\bnoindex\b/);
  assert.match(robots, /^Disallow: \/$/m);
  assert(!/^Allow:/m.test(robots), 'Preview must not allow a specific search bot');
  assert(!/^Sitemap:/m.test(robots), 'Preview must not advertise a sitemap');
  assert.deepEqual(locations, []);
  assert(!llms.includes(site.newsletter.url));
} else {
  if (site.googleAnalyticsId) {
    assert(html.includes(site.googleAnalyticsId), 'Production analytics measurement ID missing');
    assert(html.includes('googletagmanager.com/gtag/js'), 'Production analytics loader missing');
  }
  assert.match(meta.get('robots'), /\bindex, follow\b/);
  assert.match(meta.get('robots'), /max-image-preview:large/);
  assert.match(meta.get('robots'), /max-snippet:-1/);
  assert(!/noindex|nosnippet|noarchive|noai/.test(meta.get('robots')));
  assert.match(robots, /^Allow: \/$/m);
  assert(!/^Disallow:\s*\S+/m.test(robots), 'Production crawlers and rendering assets must remain accessible');
  assert(robots.includes(`Sitemap: ${new URL('sitemap.xml', site.canonicalUrl).href}`));
  const expected = ['/', '/newsletter/', '/links/', '/guides/', '/articles/', '/sponsor/'].map(path => new URL(path, site.canonicalUrl).href);
  for (const url of expected) assert(locations.includes(url), `sitemap missing ${url}`);
  assert(locations.every(url => url.startsWith(site.canonicalUrl) && url.endsWith('/')), 'Sitemap URLs must be canonical with trailing slash');
  for (const url of [site.canonicalUrl, site.newsletter.url, ...socials.map(link => link.url)]) assert(llms.includes(url), `llms.txt missing ${url}`);
  assert(llms.includes(site.description));
}
// Guides: own sharing image, article metadata, and a CollectionPage graph that links back to the homepage entities.
for (const guide of JSON.parse(readFileSync('src/content/guides.json', 'utf8'))) {
  const url = new URL(`/guides/${guide.slug}/`, site.canonicalUrl).href;
  const imagePath = `og/guides/${guide.slug}.png`;
  assert(existsSync(`out/${imagePath}`), `Guide sharing image missing: run ASSETS_ONLY=og/ npm run assets`);
  const guideHtml = readFileSync(`out/guides/${guide.slug}/index.html`, 'utf8');
  const guideMeta = new Map([...guideHtml.matchAll(/<meta\s+[^>]*>/g)].map(([tag]) => [tag.match(/(?:name|property)="([^"]+)"/)?.[1], decode(tag.match(/content="([^"]*)"/)?.[1] ?? '')]));
  assert.equal(guideMeta.get('og:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(guideMeta.get('twitter:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(guideMeta.get('og:type'), 'article');
  assert.equal(guideMeta.get('article:modified_time'), guide.reviewed);
  assert.equal(guideMeta.get('description'), guide.description);
  assert(guideMeta.get('description').length <= 160, `Guide description over 160 characters: ${guide.slug}`);
  assert(guideHtml.includes(`<link rel="canonical" href="${url}"/>`), `Guide canonical missing: ${guide.slug}`);
  const [guideSchema, ...extra] = [...guideHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert(guideSchema && !extra.length, 'Exactly one JSON-LD graph on each guide');
  const node = type => guideSchema['@graph'].find(n => n['@type'] === type);
  const items = node('ItemList').itemListElement;
  assert.equal(node('CollectionPage').url, url);
  assert.equal(node('CollectionPage').isPartOf['@id'], website['@id']);
  assert.equal(node('CollectionPage').publisher['@id'], org['@id']);
  assert.equal(items.length, guide.sections.reduce((n, s) => n + s.links.length, 0), 'Every guide link must resolve to a library entry');
  assert(items.every(item => guideHtml.includes(`href="${item.item.url.replace(/&/g, '&amp;')}"`)), 'Structured data must only list links shown on the page');
  assert.equal(node('BreadcrumbList').itemListElement.at(-1).item, url);
  if (!preview) assert(llms.includes(`## Guide: ${guide.title}`), `llms.txt missing guide outline: ${guide.slug}`);
}

// Playbook: the hub and every layer page carry article metadata, a visible author and review date,
// and one JSON-LD graph that credits the author and links back to the homepage entities.
const playbook = JSON.parse(readFileSync('src/content/playbook.json', 'utf8'));
const owner = JSON.parse(readFileSync('src/content/legal.json', 'utf8')).owner;
const playbookUrl = new URL('/playbook/', site.canonicalUrl).href;
for (const entry of [{ path: '/playbook/', type: 'CollectionPage', ...playbook }, ...playbook.pages.map(layer => ({ path: `/playbook/${layer.slug}/`, type: 'TechArticle', ...layer }))]) {
  const url = new URL(entry.path, site.canonicalUrl).href;
  const pageHtml = readFileSync(`out${entry.path}index.html`, 'utf8');
  const pageMeta = new Map([...pageHtml.matchAll(/<meta\s+[^>]*>/g)].map(([tag]) => [tag.match(/(?:name|property)="([^"]+)"/)?.[1], decode(tag.match(/content="([^"]*)"/)?.[1] ?? '')]));
  assert.equal(pageMeta.get('description'), entry.description);
  assert(entry.description.length <= 160, `Playbook description over 160 characters: ${entry.path}`);
  assert.equal(pageMeta.get('og:type'), 'article');
  const imagePath = `og/playbook/${entry.slug ?? 'index'}.png`;
  assert(existsSync(`out/${imagePath}`), `Playbook sharing image missing: run ASSETS_ONLY=og/ npm run assets`);
  assert.equal(pageMeta.get('og:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(pageMeta.get('twitter:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(pageMeta.get('article:modified_time'), entry.reviewed);
  assert(pageHtml.includes(`<link rel="canonical" href="${url}"/>`), `Playbook canonical missing: ${entry.path}`);
  assert(pageHtml.includes(`<time dateTime="${entry.reviewed}">${entry.reviewedLabel}</time>`) || pageHtml.includes(`<time datetime="${entry.reviewed}">${entry.reviewedLabel}</time>`), `Playbook review date not visible: ${entry.path}`);
  assert(pageHtml.includes(owner) && pageHtml.includes(playbook.dotnet), `Playbook author or .NET version not visible: ${entry.path}`);
  const [pageSchema, ...extra] = [...pageHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert(pageSchema && !extra.length, `Exactly one JSON-LD graph on ${entry.path}`);
  const main = pageSchema['@graph'].find(n => n['@type'] === entry.type);
  assert.equal(main.url, url);
  assert.equal(main.dateModified, entry.reviewed);
  assert.equal(main.author.name, owner);
  assert.equal(main.publisher['@id'], org['@id']);
  assert.equal(main.isPartOf['@id'], entry.type === 'TechArticle' ? `${playbookUrl}#webpage` : website['@id']);
  assert.equal(pageSchema['@graph'].find(n => n['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, url);
  if (entry.type === 'CollectionPage') assert.equal(main.hasPart.length, playbook.pages.length);
  if (!preview) {
    assert(locations.includes(url), `sitemap missing ${url}`);
    assert(llms.includes(url), `llms.txt missing ${url}`);
    if (entry.question) assert(llms.includes(`### ${entry.question}`), `llms.txt missing the playbook question for ${entry.path}`);
  }
}

// Written guides: own sharing image, article metadata, one Article graph with a real author and the sources it cites.
for (const guide of JSON.parse(readFileSync('src/content/written-guides.json', 'utf8'))) {
  const url = new URL(`/guides/${guide.slug}/`, site.canonicalUrl).href;
  const imagePath = `og/guides/${guide.slug}.png`;
  assert(existsSync(`out/${imagePath}`), `Written guide sharing image missing: run ASSETS_ONLY=og/ npm run assets`);
  const guideHtml = readFileSync(`out/guides/${guide.slug}/index.html`, 'utf8');
  const guideMeta = new Map([...guideHtml.matchAll(/<meta\s+[^>]*>/g)].map(([tag]) => [tag.match(/(?:name|property)="([^"]+)"/)?.[1], decode(tag.match(/content="([^"]*)"/)?.[1] ?? '')]));
  assert.equal(guideMeta.get('og:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(guideMeta.get('twitter:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(guideMeta.get('og:image:alt'), guide.imageAlt);
  for (const suffix of ['-4x3', '-1x1']) assert(existsSync(`out/og/guides/${guide.slug}${suffix}.png`), `Written guide image missing: ${guide.slug}${suffix}.png`);
  assert.equal(guideMeta.get('og:type'), 'article');
  assert.equal(guideMeta.get('article:published_time'), guide.published);
  assert.equal(guideMeta.get('article:modified_time'), guide.reviewed);
  const guideAuthor = JSON.parse(readFileSync('src/content/authors.json', 'utf8')).find(a => a.id === guide.author);
  assert(guideAuthor, `Written guide ${guide.slug} has an unknown author: ${guide.author}`);
  assert.equal(guideMeta.get('article:author'), guideAuthor.url);
  assert.equal(guideMeta.get('description'), guide.description);
  assert(guide.description.length <= 160, `Written guide description over 160 characters: ${guide.slug}`);
  assert(guideHtml.includes(`<link rel="canonical" href="${url}"/>`), `Written guide canonical missing: ${guide.slug}`);
  const [guideSchema, ...extra] = [...guideHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert(guideSchema && !extra.length, 'Exactly one JSON-LD graph on each written guide');
  const article = guideSchema['@graph'].find(n => n['@type'] === 'Article');
  assert.equal(article.url, url);
  assert.equal(article.datePublished, guide.published);
  assert.equal(article.dateModified, guide.reviewed);
  assert.equal(article.author.name, guideAuthor.name);
  assert.equal(article.author.url, guideAuthor.url);
  assert.equal(article.isPartOf['@id'], website['@id']);
  assert.equal(article.publisher['@id'], org['@id']);
  assert.equal(article.citation.length, guide.sources.length);
  assert.equal(article.image.length, 3, 'Written guide Article needs 16:9, 4:3 and 1:1 images');
  assert(article.wordCount > 0 && /^PT\d+M$/.test(article.timeRequired), 'Written guide needs wordCount and timeRequired');
  assert(guideHtml.includes('Key takeaways'), `Written guide ${guide.slug} must show its key takeaways`);
  for (const source of guide.sources) assert(guideHtml.includes(`href="${source.url.replace(/&/g, '&amp;')}"`), `Written guide ${guide.slug} must show source ${source.url}`);
  for (const section of guide.sections) assert(guideHtml.includes(`id="${section.id}"`), `Written guide ${guide.slug} missing section anchor ${section.id}`);
  if (!preview) {
    assert(llms.includes(`## Guide: ${guide.title}`), `llms.txt missing written guide outline: ${guide.slug}`);
    assert(llms.includes('### Key takeaways'), 'llms.txt missing written guide takeaways');
  }
}

// Wrapped: own sharing image, article metadata, and an Article graph with the most clicked list.
{
  const url = new URL('/wrapped/2026/', site.canonicalUrl).href;
  const imageUrl = new URL('/og/wrapped/2026.png', site.canonicalUrl).href;
  assert(existsSync('out/og/wrapped/2026.png'), 'Wrapped sharing image missing: run ASSETS_ONLY=og/ npm run assets');
  const wrappedHtml = readFileSync('out/wrapped/2026/index.html', 'utf8');
  const wrappedMeta = new Map([...wrappedHtml.matchAll(/<meta\s+[^>]*>/g)].map(([tag]) => [tag.match(/(?:name|property)="([^"]+)"/)?.[1], decode(tag.match(/content="([^"]*)"/)?.[1] ?? '')]));
  assert.equal(wrappedMeta.get('og:image'), imageUrl);
  assert.equal(wrappedMeta.get('twitter:image'), imageUrl);
  assert.equal(wrappedMeta.get('og:type'), 'article');
  assert(wrappedMeta.get('description').length <= 160, 'Wrapped description over 160 characters');
  assert(wrappedHtml.includes(`<link rel="canonical" href="${url}"/>`), 'Wrapped canonical missing');
  const [wrappedSchema, ...extra] = [...wrappedHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert(wrappedSchema && !extra.length, 'Exactly one JSON-LD graph on Wrapped');
  const wrapped = wrappedSchema['@graph'].find(n => n['@type'] === 'Article');
  assert.equal(wrapped.url, url);
  assert.equal(wrapped.image.url, imageUrl);
  assert.equal(wrapped.publisher['@id'], org['@id']);
  assert.equal(wrappedSchema['@graph'].find(n => n['@type'] === 'ItemList').itemListElement.length, 5);
}

// Articles: own sharing image, article metadata, and an Article graph whose ItemList matches the picks on the page.
for (const article of JSON.parse(readFileSync('src/content/articles.json', 'utf8'))) {
  const url = new URL(`/articles/${article.slug}/`, site.canonicalUrl).href;
  const imagePath = `og/articles/${article.slug}.png`;
  assert(existsSync(`out/${imagePath}`), `Article sharing image missing: run ASSETS_ONLY=og/ npm run assets`);
  const articleHtml = readFileSync(`out/articles/${article.slug}/index.html`, 'utf8');
  const articleMeta = new Map([...articleHtml.matchAll(/<meta\s+[^>]*>/g)].map(([tag]) => [tag.match(/(?:name|property)="([^"]+)"/)?.[1], decode(tag.match(/content="([^"]*)"/)?.[1] ?? '')]));
  assert.equal(articleMeta.get('og:image'), new URL(imagePath, site.canonicalUrl).href);
  assert.equal(articleMeta.get('og:type'), 'article');
  assert.equal(articleMeta.get('article:published_time'), article.published);
  const author = JSON.parse(readFileSync('src/content/authors.json', 'utf8')).find(a => a.id === article.author);
  assert(author, `Article ${article.slug} has an unknown author: ${article.author}`);
  assert.equal(articleMeta.get('article:author'), author.url);
  assert.equal(articleMeta.get('article:modified_time'), article.reviewed);
  assert.equal(articleMeta.get('description'), article.description);
  assert(article.description.length >= 120 && article.description.length <= 160, `Article description must be 120 to 160 characters: ${article.slug} (is ${article.description.length})`);
  assert(articleHtml.includes(`<link rel="canonical" href="${url}"/>`), `Article canonical missing: ${article.slug}`);
  const [articleSchema, ...extra] = [...articleHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert(articleSchema && !extra.length, 'Exactly one JSON-LD graph on each article');
  const node = type => articleSchema['@graph'].find(n => n['@type'] === type);
  assert.equal(node('Article').url, url);
  assert.equal(node('Article').publisher['@id'], org['@id']);
  assert.equal(node('Article').author.name, author.name);
  assert.equal(node('Article').author.url, author.url);
  assert.equal(node('Article').isPartOf['@id'], website['@id']);
  const items = node('ItemList').itemListElement;
  assert.equal(items.length, article.items.length);
  assert(items.every(item => articleHtml.includes(`id="${item.url.split('#')[1]}"`)), 'Every listed pick must have its section on the page');
  assert.equal(node('BreadcrumbList').itemListElement.at(-1).item, url);
  if (!preview) assert(llms.includes(`## Article: ${article.title}`), `llms.txt missing article outline: ${article.slug}`);
}

// Search snippets: Bing Webmaster Tools flagged short descriptions on /sponsor/ and topic pages
// (December 2026), so these pages carry a full 120 to 160 character description.
const snippetPages = ['sponsor', 'articles', ...readdirSync('out/links', { withFileTypes: true }).filter(e => e.isDirectory()).map(e => `links/${e.name}`)];
for (const page of snippetPages) {
  const pageHtml = readFileSync(`out/${page}/index.html`, 'utf8');
  const description = decode(pageHtml.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] ?? '');
  assert(description.length >= 120 && description.length <= 160, `Meta description on /${page}/ must be 120 to 160 characters (is ${description.length})`);
}

const notFound = readFileSync('out/404.html', 'utf8');
assert.match(notFound, /name="robots" content="noindex"/);
assert(!notFound.includes('application/ld+json'), '404 must not describe itself as the community homepage');
assert(!notFound.includes('rel="canonical"'), '404 must not claim the homepage canonical');
console.log(`SEO verified (${preview ? 'preview: excluded' : 'production: indexable'}): metadata, JSON-LD, robots, sitemap, llms.txt, and 404.`);
