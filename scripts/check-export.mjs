import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const config = JSON.parse(readFileSync('src/config/site.json', 'utf8'));
const html = readFileSync('out/index.html', 'utf8');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
assert(html.includes(`href="${escape(config.newsletter.url)}"`), 'Newsletter missing from HTML');
for (const link of config.socials) {
  const active = link.enabled && !!link.url;
  if (active) assert(html.includes(`href="${escape(link.url)}"`), `${link.id} missing from HTML`);
  else assert(!html.includes(`class="platform-icon platform-${link.id}"`), `${link.id} should be omitted`);
}
for (const token of ['href="#"', 'Local design preview', 'social-sample', 'mockJobs', '1,200+', 'Featured Jobs']) assert(!html.includes(token), `Unexpected production content: ${token}`);
assert(html.includes(`rel="canonical" href="${escape(config.canonicalUrl)}"`), 'Canonical missing');
assert(html.includes(new URL(config.sharingImage, config.canonicalUrl).href), 'Sharing image URL missing');
for (const file of ['404.html', 'robots.txt', 'sitemap.xml', 'favicon.svg', 'logo.png', 'logo-lockup.png', 'social-card.png', 'apple-touch-icon.png']) assert(existsSync(`out/${file}`), `Missing ${file}`);
for (const route of ['jobs', 'creators', 'blog', 'tools', 'roadmaps']) assert(!existsSync(`out/${route}`), `Prototype route exported: ${route}`);
const png = readFileSync('out/social-card.png');
assert.equal(png.readUInt32BE(16), 1200); assert.equal(png.readUInt32BE(20), 630);
for (const route of ['newsletter', 'links', 'sponsor', 'guides', 'articles', 'about', 'privacy', 'terms']) {
  assert(existsSync(`out/${route}/index.html`), `Missing page: /${route}/`);
  const page = readFileSync(`out/${route}/index.html`, 'utf8');
  assert(page.includes(`rel="canonical" href="${new URL(`/${route}/`, config.canonicalUrl).href}"`), `/${route}/ canonical missing`);
  assert.equal([...page.matchAll(/<h1\b/g)].length, 1, `/${route}/ needs one h1`);
}
const links = JSON.parse(readFileSync('src/content/links.json', 'utf8'));
const library = readFileSync('out/links/index.html', 'utf8');
for (const link of links) assert(library.includes(`href="${escape(link.url)}"`), `Link library missing ${link.url}`);
const issues = JSON.parse(readFileSync('src/content/issues.json', 'utf8'));
const archive = readFileSync('out/newsletter/index.html', 'utf8');
for (const issue of issues) assert(archive.includes(`/p/${issue.slug}`), `Archive missing issue ${issue.number}`);
const guides = JSON.parse(readFileSync('src/content/guides.json', 'utf8'));
const linkUrls = new Set(links.map(link => link.url));
for (const guide of guides) {
  const page = readFileSync(`out/guides/${guide.slug}/index.html`, 'utf8');
  for (const section of guide.sections) for (const url of section.links) {
    assert(linkUrls.has(url), `Guide ${guide.slug} references a URL missing from links.json: ${url}`);
    assert(page.includes(`href="${escape(url)}"`), `Guide ${guide.slug} page missing ${url}`);
  }
}
assert(!existsSync('out/posts'), 'The posts page was removed; nothing should be exported under /posts/');
const articles = JSON.parse(readFileSync('src/content/articles.json', 'utf8'));
const articleIndex = readFileSync('out/articles/index.html', 'utf8');
for (const article of articles) {
  assert(articleIndex.includes(`href="/articles/${article.slug}/"`), `Articles index missing ${article.slug}`);
  const page = readFileSync(`out/articles/${article.slug}/index.html`, 'utf8');
  assert.equal([...page.matchAll(/<h1\b/g)].length, 1, `Article ${article.slug} needs one h1`);
  for (const item of article.items) {
    assert(item.links.length > 0, `Article ${article.slug}: ${item.name} needs a project link`);
    for (const link of item.links) assert(page.includes(`href="${escape(link.url)}"`), `Article ${article.slug} page missing ${link.url}`);
  }
  for (const url of article.furtherReading) {
    assert(linkUrls.has(url), `Article ${article.slug} further reading is missing from links.json: ${url}`);
    assert(page.includes(`href="${escape(url)}"`), `Article ${article.slug} page missing ${url}`);
  }
}
// Code samples: every language must be one the highlighter knows (codeLanguages in src/lib/highlight.ts),
// and highlighted samples must reach the page as spans.
const codeLanguages = JSON.parse(readFileSync('src/lib/highlight.ts', 'utf8').match(/codeLanguages = (\[[^\]]*\])/)[1].replaceAll("'", '"'));
const writtenGuides = JSON.parse(readFileSync('src/content/written-guides.json', 'utf8'));
const samples = [
  ...articles.flatMap(article => article.items.flatMap(item => item.setup.map(block => ({ where: `Article ${article.slug}: ${item.name}`, language: block.language, page: `out/articles/${article.slug}/index.html` })))),
  ...writtenGuides.flatMap(guide => guide.sections.flatMap(section => section.blocks.filter(block => 'code' in block)
    .map(block => ({ where: `Guide ${guide.slug}: ${section.id}`, language: block.language, page: `out/guides/${guide.slug}/index.html` })))),
];
for (const sample of samples) {
  assert(codeLanguages.includes(sample.language), `${sample.where} uses code language "${sample.language}"; use one of ${codeLanguages.join(', ')}`);
  if (sample.language !== 'text') assert(readFileSync(sample.page, 'utf8').includes(`data-language="${sample.language}"`), `${sample.where}: ${sample.language} sample not highlighted on the page`);
}
console.log('Export verified: static links, metadata, 1200×630 sharing image, assets, code sample languages, and no prototype or preview content.');
