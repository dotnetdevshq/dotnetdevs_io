// Web fonts, self-hosted: the files live in src/fonts and are served from dotnetdevs.io,
// so no visitor request goes to Google or any other font host. See src/fonts/README.md.
//  - Plus Jakarta Sans: h1, h2 and large display text (--font-heading)
//  - Inter: body text, summaries and UI (--font-body)
//  - Cascadia Mono: code, eyebrows and metadata badges (--font-code); the no-ligature Cascadia
import localFont from 'next/font/local';

export const headingFont = localFont({
  src: '../fonts/PlusJakartaSans.woff2',
  weight: '500 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-heading',
});

export const bodyFont = localFont({
  src: '../fonts/Inter.woff2',
  weight: '400 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-body',
});

export const codeFont = localFont({
  src: '../fonts/CascadiaMono.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-code',
  // A metric-matched Arial fallback would be the wrong shape for monospace text.
  adjustFontFallback: false,
});

export const fontVariables = `${headingFont.variable} ${bodyFont.variable} ${codeFont.variable}`;
