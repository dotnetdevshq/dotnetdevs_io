// Renders the raster brand assets from public/brand/mark.svg with an installed Playwright.
// Usage: node scripts/render-brand-assets.mjs [absolute path to the playwright package]
// Set ASSETS_ONLY to a path prefix (for example "og/") to render only the matching files.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2] || 'playwright');
const site = JSON.parse(readFileSync('src/config/site.json', 'utf8'));
const mark = readFileSync('public/brand/mark.svg', 'utf8');
const markUri = `data:image/svg+xml;base64,${Buffer.from(mark).toString('base64')}`;
// The site's own fonts (src/fonts), embedded so every card renders the same on any machine.
const fontFile = (family, file, weight) => `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;src:url(data:font/woff2;base64,${readFileSync(`src/fonts/${file}`).toString('base64')}) format('woff2')}`;
const fontFaces = [fontFile('Inter', 'Inter.woff2', '400 800'), fontFile('Plus Jakarta Sans', 'PlusJakartaSans.woff2', '500 800'), fontFile('Cascadia Mono', 'CascadiaMono.woff2', '400 700')].join('');
const fallback = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'DejaVu Sans', sans-serif`;
const font = `'Inter', ${fallback}`;
const heading = `'Plus Jakarta Sans', ${fallback}`;
const code = `'Cascadia Mono', 'DejaVu Sans Mono', monospace`;
const pages = {
  'logo.png': [500, 500, `<img src="${markUri}" width="500" height="500">`],
  'apple-touch-icon.png': [180, 180, `<div style="width:180px;height:180px;background:#6341b5"><img src="${markUri}" width="180" height="180" style="border-radius:0"></div>`],
  'logo-lockup.png': [880, 200, `<div style="display:flex;align-items:center;gap:36px;height:200px;padding:0 36px;background:#faf9f6;font-family:${font}"><img src="${markUri}" width="128" height="128"><span style="font-family:${heading};font-size:76px;font-weight:700;letter-spacing:-1.7px;color:#272331">${site.brand}</span></div>`],
  'social-card.png': [1200, 630, `<div style="width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between;font-family:${font};color:#272331;background:#faf9f6 radial-gradient(ellipse at 15% 0%,#e9dffa 0%,rgba(250,249,246,0) 60%)">
    <div style="display:flex;align-items:center;gap:20px"><img src="${markUri}" width="84" height="84"><span style="font-family:${heading};font-size:38px;font-weight:700;letter-spacing:-0.6px">${site.brand}</span></div>
    <div><div style="font-family:${heading};font-size:84px;font-weight:750;letter-spacing:-2px;line-height:1.04;max-width:960px">${site.tagline.replace(/-/g, "\u2011")}</div>
    <div style="margin-top:26px;font-size:30px;color:#625b6e">${site.newsletter.title} · curated links · reading guides</div></div>
  </div>`],
};
// One sharing card per guide: title and topics on the left, the numbered steps on the right.
const guides = JSON.parse(readFileSync('src/content/guides.json', 'utf8'));
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
for (const guide of guides) {
  const articles = guide.sections.reduce((n, s) => n + s.links.length, 0);
  const steps = guide.sections.map((s, i) => `<li style="display:flex;align-items:center;gap:16px"><span style="flex:none;width:36px;height:36px;border-radius:50%;background:#6341b5;color:#fff;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center">${i + 1}</span><span>${escape(s.title)}</span></li>`).join('');
  const chips = (guide.about || []).slice(0, 3).map(t => `<span style="padding:8px 16px;border-radius:999px;background:#efe8fb;color:#4b2f93;font-size:20px;font-weight:600;white-space:nowrap">${escape(t)}</span>`).join('');
  pages[`og/guides/${guide.slug}.png`] = [1200, 630, `<div style="width:1200px;height:630px;box-sizing:border-box;padding:64px 72px;display:flex;gap:48px;font-family:${font};color:#272331;background:#faf9f6 radial-gradient(ellipse at 15% 0%,#e9dffa 0%,rgba(250,249,246,0) 60%)">
    <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:16px"><img src="${markUri}" width="64" height="64"><span style="font-family:${heading};font-size:30px;font-weight:700;letter-spacing:-0.3px">${site.brand}</span></div>
      <div><div style="font-family:${code};font-size:18px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#6341b5">Reading guide · ${guide.sections.length} steps · ${articles} articles</div>
      <div style="font-family:${heading};margin-top:18px;font-size:70px;font-weight:750;letter-spacing:-1.4px;line-height:1.05">${escape(guide.title).replace(/-/g, '‑')}</div></div>
      <div style="display:flex;flex-wrap:wrap;gap:10px">${chips}</div>
    </div>
    <ol style="flex:none;width:400px;margin:0;padding:32px 32px;list-style:none;display:flex;flex-direction:column;justify-content:center;gap:18px;border-radius:28px;background:#fff;border:1px solid #e6e1ee;box-shadow:0 20px 50px rgba(60,40,110,.08);font-size:22px;font-weight:600;line-height:1.2">${steps}</ol>
  </div>`];
}
// Written guides: a 1200 × 630 sharing card (title and topics left, sections right), plus 4:3 and 1:1
// versions for search results and Article structured data, which recommends several aspect ratios.
const writtenGuides = JSON.parse(readFileSync('src/content/written-guides.json', 'utf8'));
const ground = `font-family:${font};color:#272331;background:#faf9f6 radial-gradient(ellipse at 15% 0%,#e9dffa 0%,rgba(250,249,246,0) 60%)`;
const brandRow = `<div style="display:flex;align-items:center;gap:16px"><img src="${markUri}" width="64" height="64"><span style="font-family:${heading};font-size:30px;font-weight:700;letter-spacing:-0.3px">${site.brand}</span></div>`;
const chipRow = topics => `<div style="display:flex;flex-wrap:wrap;gap:10px">${topics.map(t => `<span style="padding:8px 16px;border-radius:999px;background:#efe8fb;color:#4b2f93;font-size:20px;font-weight:600;white-space:nowrap">${escape(t)}</span>`).join('')}</div>`;
const numbered = (items, size, gap) => items.map((t, i) => `<li style="display:flex;align-items:center;gap:12px"><span style="flex:none;width:${size + 10}px;height:${size + 10}px;border-radius:50%;background:#6341b5;color:#fff;font-size:${size - 3}px;font-weight:700;display:flex;align-items:center;justify-content:center">${i + 1}</span><span>${escape(t)}</span></li>`).join('');
for (const guide of writtenGuides) {
  const title = escape(guide.title).replace(/-/g, '‑');
  const sections = guide.sections.map(s => s.title);
  const panel = (items, size, gap, style) => `<ol style="margin:0;padding:24px 28px;list-style:none;display:flex;flex-direction:column;justify-content:center;gap:${gap}px;border-radius:28px;background:#fff;border:1px solid #e6e1ee;box-shadow:0 20px 50px rgba(60,40,110,.08);font-size:${size}px;font-weight:600;line-height:1.2;${style}">${numbered(items, size, gap)}</ol>`;
  pages[`og/guides/${guide.slug}.png`] = [1200, 630, `<div style="width:1200px;height:630px;box-sizing:border-box;padding:56px 64px;display:flex;gap:40px;${ground}">
    <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">
      ${brandRow}
      <div><div style="font-family:${code};font-size:18px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#6341b5">Written guide</div>
      <div style="font-family:${heading};margin-top:18px;font-size:68px;font-weight:750;letter-spacing:-1.4px;line-height:1.05">${title}</div></div>
      ${chipRow((guide.about || []).slice(0, 3))}
    </div>
    ${panel(sections, 16, 8, 'flex:none;width:430px')}
  </div>`];
  for (const [suffix, height, list] of [['4x3', 900, sections.slice(0, 6)], ['1x1', 1200, sections]]) {
    pages[`og/guides/${guide.slug}-${suffix}.png`] = [1200, height, `<div style="width:1200px;height:${height}px;box-sizing:border-box;padding:72px 80px;display:flex;flex-direction:column;gap:40px;${ground}">
      ${brandRow}
      <div><div style="font-family:${code};font-size:20px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#6341b5">Written guide</div>
      <div style="font-family:${heading};margin-top:18px;font-size:88px;font-weight:750;letter-spacing:-1.7px;line-height:1.04">${title}</div></div>
      ${panel(list, 24, 16, 'flex:1')}
      ${chipRow((guide.about || []).slice(0, 4))}
    </div>`];
  }
}
// One sharing card per article: title on the left, the ranked picks on the right.
const articles = JSON.parse(readFileSync('src/content/articles.json', 'utf8'));
for (const article of articles) {
  const picks = article.items.map((item, i) => `<li style="display:flex;align-items:center;gap:14px"><span style="flex:none;width:30px;height:30px;border-radius:50%;background:#6341b5;color:#fff;font-size:15px;font-weight:700;display:flex;align-items:center;justify-content:center">${i + 1}</span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escape(item.name)}</span></li>`).join('');
  pages[`og/articles/${article.slug}.png`] = [1200, 630, `<div style="width:1200px;height:630px;box-sizing:border-box;padding:64px 72px;display:flex;gap:48px;font-family:${font};color:#272331;background:#faf9f6 radial-gradient(ellipse at 15% 0%,#e9dffa 0%,rgba(250,249,246,0) 60%)">
    <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:16px"><img src="${markUri}" width="64" height="64"><span style="font-family:${heading};font-size:30px;font-weight:700;letter-spacing:-0.3px">${site.brand}</span></div>
      <div><div style="font-family:${code};font-size:18px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#6341b5">Article · ${article.items.length} picks · ${article.reviewedLabel}</div>
      <div style="font-family:${heading};margin-top:18px;font-size:62px;font-weight:750;letter-spacing:-1.2px;line-height:1.06">${escape(article.title).replace(/-/g, '‑')}</div></div>
      <div></div>
    </div>
    <ol style="flex:none;width:400px;margin:0;padding:28px 30px;list-style:none;display:flex;flex-direction:column;justify-content:center;gap:11px;border-radius:28px;background:#fff;border:1px solid #e6e1ee;box-shadow:0 20px 50px rgba(60,40,110,.08);font-size:20px;font-weight:600;line-height:1.2">${picks}</ol>
  </div>`];
}
// The playbook: one sharing card for the hub (title left, the layers right) and one per layer page,
// which shows the same list with that page highlighted.
const playbook = JSON.parse(readFileSync('src/content/playbook.json', 'utf8'));
const layerList = current => playbook.pages.map((page, i) => {
  const on = page.slug === current;
  const dim = current && !on;
  return `<li style="display:flex;align-items:center;gap:14px;padding:${current ? '10px 14px' : '0'};border-radius:16px;background:${on ? '#efe8fb' : 'transparent'};color:${dim ? '#8b8496' : '#272331'}"><span style="flex:none;width:34px;height:34px;border-radius:50%;background:${dim ? '#d9d2e6' : '#6341b5'};color:#fff;font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center">${i + 1}</span><span>${escape(page.shortTitle)}</span></li>`;
}).join('');
const layerPanel = current => `<ol style="flex:none;width:400px;margin:0;padding:30px 28px;list-style:none;display:flex;flex-direction:column;justify-content:center;gap:${current ? 6 : 24}px;border-radius:28px;background:#fff;border:1px solid #e6e1ee;box-shadow:0 20px 50px rgba(60,40,110,.08);font-size:${current ? 22 : 25}px;font-weight:600;line-height:1.2">${layerList(current)}</ol>`;
const playbookCard = (eyebrow, title, size, footer, current) => [1200, 630, `<div style="width:1200px;height:630px;box-sizing:border-box;padding:64px 72px;display:flex;gap:48px;${ground}">
    <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between">
      ${brandRow}
      <div><div style="font-family:${code};font-size:18px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#6341b5">${eyebrow}</div>
      <div style="font-family:${heading};margin-top:18px;font-size:${size}px;font-weight:750;letter-spacing:-1.3px;line-height:1.06">${escape(title).replace(/-/g, '‑')}</div></div>
      ${footer}
    </div>
    ${layerPanel(current)}
  </div>`];
pages['og/playbook/index.png'] = playbookCard(`Playbook · ${playbook.pages.length} layers · ${escape(playbook.dotnet)}`, playbook.title, 70,
  `<div style="font-size:26px;line-height:1.35;color:#625b6e">Rules that AI coding agents read.<br>Guardrails that the build enforces.</div>`);
playbook.pages.forEach((page, i) => {
  pages[`og/playbook/${page.slug}.png`] = playbookCard(`AI Coding Playbook · Layer ${i + 1} of ${playbook.pages.length}`, page.title,
    page.title.length > 48 ? 54 : 62, chipRow(page.about.slice(0, 3)), page.slug);
});
// Wrapped: the year in blocks above the program's last line, in the colours of the page.
const wrappedDigits = {
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
};
const wrappedCell = 22.6;
const wrappedYear = [...'2026'].flatMap((digit, d) => wrappedDigits[digit].flatMap((row, y) => [...row].flatMap((bit, x) => bit === '0' ? [] :
  [[0, 0], [1, 0], [0, 1], [1, 1]].map(([sx, sy]) => `<rect x="${((d * 6 + x) * 2 + sx) * wrappedCell}" y="${(y * 2 + sy) * wrappedCell}" width="${wrappedCell * 0.86}" height="${wrappedCell * 0.86}" rx="4.5"/>`)))).join('');
pages['og/wrapped/2026.png'] = [1200, 630, `<div style="position:relative;width:1200px;height:630px;box-sizing:border-box;padding:44px 80px 0;font-family:${font};color:#fff;background:#1d0c47">
    <div style="display:flex;align-items:center;gap:14px"><img src="${markUri}" width="48" height="48"><span style="font-family:${heading};font-size:27px;font-weight:700;letter-spacing:-0.3px">${site.brand}</span></div>
    <div style="font-family:${heading};margin:12px 0 0 -3px;font-size:88px;font-weight:800;letter-spacing:-3.2px;line-height:1.1;white-space:nowrap">${escape(site.newsletter.title)} Wrapped</div>
    <svg style="display:block;margin-top:14px" width="${46 * wrappedCell}" height="${14 * wrappedCell}" fill="#c7adf7">${wrappedYear}</svg>
    <div style="position:absolute;left:0;right:0;bottom:0;height:70px;padding-left:80px;display:flex;align-items:center;gap:18px;background:#ffd34d;color:#1d0c47;font-family:${code};font-size:29px;font-weight:500"><span style="border:13px solid transparent;border-left:21px solid #1d0c47;border-right:0"></span><span><b style="color:#5a2ca0;font-weight:600">return new</b> Wrapped(links, people, card);</span></div>
  </div>`];
const only = process.env.ASSETS_ONLY;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [name, [width, height, body]] of Object.entries(pages)) {
  if (only && !name.startsWith(only)) continue;
  mkdirSync(dirname(`public/${name}`), { recursive: true });
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html><html><head><style>${fontFaces}</style></head><body style="margin:0;background:transparent">${body}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/${name}`, omitBackground: name === 'logo.png' });
  await page.close();
  console.log(`Rendered public/${name} (${width}×${height})`);
}
await browser.close();
