# dotnetdevs.io

A static content hub for C# and .NET developers: The .NET Insider archive, a curated link library organized by topic, a sponsor page, and ten owner-confirmed social destinations.

## Local preview

Use Node 24 and the existing lockfile:

```sh
npm ci
npm run build
npm run preview
```

Open http://localhost:3000. The preview serves the actual production export from `out/`, bound to the local machine. Stop it with Ctrl+C. For editing with automatic refresh, use `npm run dev` instead (stop the preview first if both use port 3000).

This machine's `npm` PowerShell shim currently points to a missing global npm installation. The working alternative used during implementation is:

```powershell
node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" run build
node scripts/preview.mjs
```

`npm run dev:preview` opens a separate developer-only design mode at http://localhost:3001. Missing social URLs render as clearly marked, non-clickable samples there. Production builds always omit those samples. With all ten current URLs configured, all ten cards are real links in either mode.

## Edit content

`src/config/site.json` contains the brand, description, page title, canonical URL, newsletter copy and destination, social labels/URLs/order/enabled flags, header logo (`logo`), app icon (`icon`), sharing-image path, and optional contact destination.

- Add or edit a social URL using the exact HTTPS profile/channel destination.
- Change `order` to reorder links; lower numbers come first.
- Set `enabled` to `false` to hide a destination, or remove its entry.
- Set `url` to `null` or an empty string when unknown. It is omitted in production.
- New platform identifiers require a matching local SVG in `public/icons/`.
- Contact is optional. Set `contact.url` to a real HTTPS or mailto destination; never invent an address.
- Rebuild after configuration edits. Content and links are present in the exported HTML and work without JavaScript.

External destinations consistently open in the same tab. Cards are single links, with visible platform labels and decorative icons. No forms, accounts, or backend are needed. Google Analytics and Vercel Web Analytics run only on the canonical production hostname. Google Analytics follows a regional consent rule (`src/lib/analytics.ts`, `src/components/CookieConsent.tsx`): for visitors in the EU/EEA, the UK and Switzerland it loads only after they choose Accept analytics in the cookie banner; elsewhere it loads by default with no banner, and Cookie settings in the footer turns it off. The region is taken from the browser time zone, and a European, unknown or UTC zone, or a Global Privacy Control signal, means ask first. Advertising features are off everywhere. Vercel Web Analytics is cookieless and runs without the banner. If you add any other service that sets cookies or tracks visitors, gate it the same way and list it on `/privacy/`.

## About and legal pages

`/about/`, `/privacy/` and `/terms/` are linked in the footer next to Cookie settings. Owner details and the last-updated dates live in `src/content/legal.json`; update the date whenever the policy text changes.

## Pages

| Route | Content source |
| --- | --- |
| `/` | Hero, newsletter card, latest issue, four most recent picks, social links |
| `/newsletter/` | `src/content/issues.json` (all published issues, linking to dotnet.news) |
| `/links/` and `/links/<topic>/` | `src/content/links.json`; topics are defined in `src/lib/content.ts` |
| `/guides/` and `/guides/<slug>/` | `src/content/guides.json`; each section lists URLs that must exist in `links.json` |
| `/playbook/` and `/playbook/<slug>/` | `src/content/playbook.json` for our copy; `src/content/playbook-rules.json` is a snapshot of the rule files in the playbook repository |
| `/guides/<slug>/` (written guides) | `src/content/written-guides.json`; original how-tos made of structured blocks, with their sources |
| `/articles/` and `/articles/<slug>/` | `src/content/articles.json`; further reading URLs must exist in `links.json` |
| `/sponsor/` | `src/content/media-kit.json`; contact from `site.json` |

Topic pages are generated only for topics that have at least one link. Everything is static; no client-side data fetching.

## Weekly update (after each Monday issue)

1. Add the new issue to the top of `src/content/issues.json`: `number`, `date` (send date, `YYYY-MM-DD`), `slug` (the part after `/p/` in the dotnet.news URL), Beehiiv `tags`, and an optional one-sentence `summary`.
2. Add each featured article to `src/content/links.json`: `title`, original `url`, `author` (or `null` if unknown; never guess), `issue`, one or more `topics` keys, and an optional `note`. Notes are dotnetdevs.io commentary and are labelled as such on the page. Leave out sponsor and ad placements.
3. Run `npm run build`. The export check fails if any issue or link is missing from the generated pages.

## Guides and articles

- A guide is an ordered reading path. Add one to `guides.json` with sections of library URLs; the build fails if a URL is not in `links.json`. Update `reviewed` / `reviewedLabel` whenever you revisit it.
- Code samples (article `setup` blocks and written-guide `code` blocks) are highlighted at build time by `src/lib/highlight.ts`, with no script on the page. `language` must be one of `csharp`, `json`, `shell`, `powershell`, `xml` (for `.csproj` and `.props`), `yaml`, `sql` or `text`; the build fails on any other value. The language shows as a label beside the sample's caption.
- A written guide is an original how-to in `written-guides.json`: sections of blocks (`p`, `ul`, `ol`, `checklist`, `table`, `faq`, and `code` for a highlighted sample: `{ "code": "...", "language": "csharp", "label": "Program.cs" }`) whose text supports `**bold**`, `` `code` `` and `[links](url)`. List every source it relies on in `sources`; the build checks that each one is linked on the page. Update `reviewed` / `reviewedLabel` when you revise it, and re-render its images (the 1200 × 630 share card plus `-4x3` and `-1x1` versions for search) with `ASSETS_ONLY=og/ npm run assets`. Each written guide also needs an `author` id from `authors.json`, `takeaways` (shown first and in llms.txt) and an `imageAlt`.
- An article is our own write-up in `articles.json`. Check every license, version and command against the project's own sources, set `published`, `reviewed` and `reviewedLabel`, and render its sharing card with `ASSETS_ONLY=og/articles/ npm run assets`.

## Playbook

The playbook section presents the rules from [dotnetdevshq/dotnet-ai-coding-playbook](https://github.com/dotnetdevshq/dotnet-ai-coding-playbook). That repository is the single source of truth for the rules. The site keeps a snapshot at one commit and adds the question, the short answer, and the list of checks for each layer.

- After the rules change in the playbook repository, run `node scripts/sync-playbook.mjs` (optionally with a commit SHA) and commit the updated `src/content/playbook-rules.json`. The script needs network access; the build does not.
- Never edit `playbook-rules.json` by hand. Change the rule in the playbook repository and sync.
- `src/content/playbook.json` holds our own copy. Update `reviewed` / `reviewedLabel` whenever you revisit a page. Keep each `description` at 160 characters or fewer.
- A page may add an `intro` (one paragraph under the title) and `sections` (written blocks, the same format as written guides) between the short answer and the checks. Only the Foundations page uses them; it lists the root `AGENTS.md` as its source.
- A check listed with `"test": true` must be named in one of the synced rule files, and every rule section must appear on its page. The build fails otherwise.
- The rule files may use level 2 headings, paragraphs, bullet lists, tables, fenced code, inline code, links and bold. `src/lib/playbook.ts` rejects other headings.

## Sponsor page figures

`src/content/media-kit.json` holds dated audience figures. Update `asOf`, `asOfLabel` and every figure together from a fresh snapshot; never mix dates. Channel totals overlap and must not be summed. The typical reach on each slot is a median for the dated window in `reachNote`; recalculate all of them together. No prices are published; rates are discussed by email.

## Design and assets

`src/app/globals.css` holds design direction A (October 2026): warm neutral ground, violet accent, white cards, with every color as a token redefined for dark mode. `SiteChrome.tsx` is the shared header (Newsletter, Library, Guides, Playbook, Articles, Sponsor, Subscribe; a no-JavaScript `<details>` menu on phones), the sponsor strip above the footer, and the footer (which also carries Sponsor us). `CommunityPage.tsx` is the homepage, `LinkLibrary.tsx` the library, and `LibrarySearch.tsx` the in-browser search; without JavaScript the full list still renders and older issues sit in a `<details>` block. `LogoMark.tsx` is the `<·>` mark. Type is self-hosted (no requests to font hosts): Plus Jakarta Sans for `h1`, `h2` and display text, Inter for body text, and Cascadia Mono for code and labels, loaded in `src/lib/fonts.ts` from `src/fonts/` (see its README for sources, licenses and how to rebuild the files).

Light and dark palettes follow the visitor's system preference by default. The moon/sun button in the header saves an explicit choice in local storage. `ThemeToggle.tsx` handles that control; `src/lib/theme.ts` applies saved choices before paint. Without JavaScript, the page still follows the system theme and all destination links work. Clear the `dotnetdevs-theme` local-storage entry to resume automatic system preference after an override.

The supplied `NET devs` mark is stored unchanged at its original 500 × 500 resolution in `public/logo.png`. Both `logo` and `icon` reference this full square image. The header displays it at 80 × 80 pixels (64 × 64 on mobile), with CSS rounded corners and no crop. The sharing image also uses the full square logo. To replace it, put an appropriately licensed asset in `public/` and update those root-relative paths. The header uses the logo alone, with an accessible home-link label; text branding is a fallback when no logo is configured.

The glassmorphic treatment uses translucent cards, backdrop blur, fine edge highlights, and static violet/blue/pink background gradients in both themes. Browsers without backdrop blur use solid surfaces, as does the reduced-transparency preference. Background decoration does not animate.

The original sharing image is `public/social-card.png`, exactly 1200 × 630 pixels. Replace it with a PNG at those dimensions or change `sharingImage` and rebuild. Run `npm run assets` to regenerate the supplied typographic artwork from configuration. The generator has its own palette constants to update if changing the site colors; it intentionally does not overwrite custom assets during every build. See [asset sources](docs/ASSETS.md).

## Build and checks

```sh
npm run assets       # Only after changing branding / to regenerate the original artwork
npm run build        # Validates configuration, builds, typechecks/lints, verifies the export
npm run typecheck
npm run lint
npm run preview
```

Deploy **only `out/`**. Next.js static export is enabled, so no Next.js server is required. Do not deploy `.next/`, source files, or the archived prototype. A lightweight preview server is included; it is not intended as a public hosting service. The footer year is set at build time; rebuild in a new year.

Optional browser regression checks: `node scripts/verify-browser.cjs` uses an already installed Playwright, or takes its absolute package path as the first argument. It writes screenshots and a report to ignored `.qa/`; it does not install browser dependencies. See [verification results](docs/VERIFICATION.md).

## Hosting and domain

Search metadata, community JSON-LD, `/robots.txt`, `/sitemap.xml`, and `/llms.txt` are generated during the build. Preview builds are excluded from indexing automatically on Vercel. GA4 uses `googleAnalyticsId` in the content configuration. See [SEO and analytics setup](docs/SEO.md) for crawler policy, search-console verification/submission, environment variables, and checks.

Vercel is the current deployment target. Use the Next.js framework preset, install command `npm ci`, build command `npm run build`, and automatic output-directory setting. The configuration enables static export. Next.js and its ESLint configuration are pinned to 15.5.25 to address the vulnerable-version deployment block; commit the updated lockfile alongside `package.json`. [Deployment notes](docs/DEPLOYMENT.md) explain Vercel recovery and the alternative Cloudflare Pages/GitHub Pages setups.

The live canonical homepage, robots.txt, and sitemap.xml returned HTTP 200 on September 16, 2026. Deploy these latest local changes, then verify the production metadata and Analytics reception. Preserve all email and unrelated DNS records.

## Preserved work and handoff

The old app routes and README/config are in `archive/prototype/`; old components and mock data remain unused in `src/`. None of that content is public. [Implementation decisions](docs/DECISIONS.md) record the scope and URL provenance for future sessions.

All ten social destinations and the header logo were supplied by the owner. Established brand colors and an optional contact destination remain optional inputs.
