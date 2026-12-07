# Fonts

Self-hosted web fonts, loaded by `src/lib/fonts.ts` through `next/font/local`. The files are served from dotnetdevs.io, so no visitor request goes to Google Fonts or any other font host, and the cookie consent setup and `/privacy/` page need no change. `scripts/render-brand-assets.mjs` embeds the same files so the sharing cards match the site.

| File | Family | Used for | Weights kept |
|---|---|---|---|
| `PlusJakartaSans.woff2` | Plus Jakarta Sans | `h1`, `h2`, card titles and large figures (`--heading`) | 500 to 800 (variable) |
| `Inter.woff2` | Inter | Body text, summaries and UI (`--font`) | 400 to 800 (variable, optical size fixed at 14) |
| `CascadiaMono.woff2` | Cascadia Mono | Code, eyebrows and metadata badges (`--mono`) | 400 to 700 (variable) |

Cascadia Mono is the version of Microsoft's Cascadia Code without programming ligatures, so operators such as `=>`, `??` and `!=` show as typed.

## Source and license

All three come from the Google Fonts repository (github.com/google/fonts, commit 4662aa0, December 7, 2026): `ofl/plusjakartasans`, `ofl/inter` and `ofl/cascadiamono`. They are licensed under the SIL Open Font License 1.1; each license is kept beside its font (`*-OFL.txt`). Only upright styles are included because the site sets no italic text.

## How the files were made

Each variable font was narrowed to the weights the site uses with the fontTools instancer, then subset to Latin, Latin Extended-A and common punctuation, arrows and currency signs, and saved as WOFF2. Cascadia Mono also keeps Greek, math operators and box drawing for code samples.

```sh
TEXT="U+0000-017F,U+0192,U+0218-021B,U+02B9-02DD,U+0300-0308,U+0329,U+2000-206F,U+20AC,U+20B9,U+20BD,U+2116,U+2122,U+2190-2199,U+21A9,U+2212,U+2215,U+FEFF,U+FFFD"
FEAT="kern,liga,calt,ccmp,locl,mark,mkmk,tnum,case,frac,sups,subs"
fonttools varLib.instancer "Inter[opsz,wght].ttf" opsz=14 wght=400:800 -o inter.ttf
fonttools varLib.instancer "PlusJakartaSans[wght].ttf" wght=500:800 -o jakarta.ttf
fonttools varLib.instancer "CascadiaMono[wght].ttf" wght=400:700 -o cascadia.ttf
# Plus Jakarta Sans has no glyph for U+2011 (non-breaking hyphen), which titles use to stop
# "hand-picked" splitting across lines; map it to the ordinary hyphen so it does not fall back.
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('jakarta.ttf'); [t.cmap.__setitem__(0x2011,'hyphen') for t in f['cmap'].tables if t.isUnicode()]; f.save('jakarta.ttf')"
pyftsubset inter.ttf --unicodes="$TEXT" --layout-features="$FEAT" --flavor=woff2 --output-file=Inter.woff2
pyftsubset jakarta.ttf --unicodes="$TEXT" --layout-features="$FEAT" --flavor=woff2 --output-file=PlusJakartaSans.woff2
pyftsubset cascadia.ttf --unicodes="$TEXT,U+0370-03FF,U+2200-22FF,U+2500-259F" --layout-features="kern,ccmp,locl,mark,mkmk,case" --flavor=woff2 --output-file=CascadiaMono.woff2
```

WOFF2 output needs the `brotli` Python package next to fontTools. A character outside these ranges (an emoji, for example) falls back to the system fonts listed after each web font in `globals.css`.
