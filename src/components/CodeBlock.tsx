import type { ReactNode } from 'react';
import { highlight, languageNames, normalizeLanguage } from '@/lib/highlight';

// A code sample with its file name or caption and a language label. Highlighting happens at build time
// (src/lib/highlight.ts), so the page ships plain HTML spans and no script.
export function CodeBlock({ code, language, label, className, children }: {
  code: string; language?: string; label?: string; className?: string; children?: ReactNode;
}) {
  const lang = normalizeLanguage(language);
  const name = languageNames[lang];
  return <figure className={`code-figure${className ? ` ${className}` : ''}`}>
    {(label || name) && <figcaption>
      {label && <span className="code-label">{label}</span>}
      {name && <span className="code-lang">{name}</span>}
    </figcaption>}
    <pre className="code-block" tabIndex={0} data-language={lang}><code className={`language-${lang}`}>
      {highlight(code, lang).map((token, i) => token.kind ? <span key={i} className={`tok-${token.kind}`}>{token.text}</span> : token.text)}
    </code></pre>
    {children}
  </figure>;
}
