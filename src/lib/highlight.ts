// Syntax highlighting for code samples, done at build time with no dependencies and no client script.
// Each language is a small hand-written lexer tuned for the samples this site publishes (C# first).
// It aims to look like Visual Studio and VS Code, not to be a full parser; when it is unsure, text stays plain.

export type TokenKind =
  | 'comment' | 'keyword' | 'type' | 'function' | 'string' | 'escape' | 'number'
  | 'property' | 'variable' | 'param' | 'tag' | 'meta';
export type Token = { kind: TokenKind | null; text: string };

export const codeLanguages = ['csharp', 'json', 'shell', 'powershell', 'xml', 'yaml', 'sql', 'text'] as const;
export type CodeLanguage = (typeof codeLanguages)[number];

const aliases: Record<string, CodeLanguage> = {
  cs: 'csharp', 'c#': 'csharp', csharp: 'csharp',
  json: 'json', jsonc: 'json',
  sh: 'shell', bash: 'shell', zsh: 'shell', shell: 'shell', console: 'shell',
  ps: 'powershell', ps1: 'powershell', pwsh: 'powershell', powershell: 'powershell',
  xml: 'xml', csproj: 'xml', props: 'xml', html: 'xml', razor: 'xml',
  yaml: 'yaml', yml: 'yaml',
  sql: 'sql', tsql: 'sql',
  text: 'text', txt: 'text', plaintext: 'text', none: 'text',
};
export const normalizeLanguage = (language: string | undefined): CodeLanguage =>
  aliases[(language ?? 'text').toLowerCase()] ?? 'text';

export const languageNames: Record<CodeLanguage, string> = {
  csharp: 'C#', json: 'JSON', shell: 'Shell', powershell: 'PowerShell', xml: 'XML', yaml: 'YAML', sql: 'SQL', text: '',
};

export function highlight(code: string, language: string | undefined): Token[] {
  const lang = normalizeLanguage(language);
  const tokens = lang === 'csharp' ? csharp(code) : lang === 'json' ? json(code) : lang === 'shell' ? shell(code, false)
    : lang === 'powershell' ? shell(code, true) : lang === 'xml' ? xml(code) : lang === 'yaml' ? yaml(code)
    : lang === 'sql' ? sql(code) : [{ kind: null, text: code }];
  return merge(tokens);
}

// Adjacent tokens of the same kind become one span.
function merge(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (const token of tokens) {
    if (!token.text) continue;
    const last = out[out.length - 1];
    if (last && last.kind === token.kind) last.text += token.text;
    else out.push({ ...token });
  }
  return out;
}

const isIdentStart = (c: string) => /[A-Za-z_@]/.test(c);
const isIdent = (c: string) => /[A-Za-z0-9_]/.test(c);
const isSpace = (c: string) => c === ' ' || c === '\t' || c === '\n' || c === '\r';

// ---------------------------------------------------------------- C#

const csKeywords = new Set([
  'abstract', 'add', 'and', 'as', 'async', 'await', 'base', 'break', 'case', 'catch', 'checked', 'class', 'const',
  'continue', 'default', 'delegate', 'do', 'else', 'enum', 'event', 'explicit', 'extern', 'false', 'file', 'finally',
  'fixed', 'for', 'foreach', 'get', 'global', 'goto', 'if', 'implicit', 'in', 'init', 'interface', 'internal', 'is',
  'lock', 'managed', 'nameof', 'namespace', 'new', 'not', 'null', 'operator', 'or', 'out', 'override', 'params',
  'partial', 'private', 'protected', 'public', 'readonly', 'record', 'ref', 'remove', 'required', 'return', 'scoped',
  'sealed', 'set', 'sizeof', 'stackalloc', 'static', 'struct', 'switch', 'this', 'throw', 'true', 'try', 'typeof',
  'unchecked', 'unmanaged', 'unsafe', 'using', 'virtual', 'volatile', 'when', 'where', 'while', 'with', 'yield',
  'extension', 'field', 'union',
]);
// Built-in type keywords: coloured as keywords, as Visual Studio does, and they can precede a declared name.
const csBuiltins = new Set([
  'bool', 'byte', 'char', 'decimal', 'double', 'dynamic', 'float', 'int', 'long', 'nint', 'nuint', 'object', 'sbyte',
  'short', 'string', 'uint', 'ulong', 'ushort', 'var', 'void',
]);
// The name after these is a type.
const csTypeIntro = new Set(['class', 'record', 'struct', 'interface', 'enum', 'new', 'is', 'as', 'union', 'extension']);
// Contextual keywords that are ordinary names in most code; coloured only where they act as keywords.
const csContextual = new Set(['get', 'set', 'init', 'add', 'remove', 'field', 'union', 'extension', 'file', 'scoped', 'with', 'and', 'or', 'not', 'when', 'managed', 'unmanaged', 'where', 'record', 'required', 'partial', 'global', 'async', 'await', 'var', 'dynamic', 'nameof', 'yield']);

const accessors = new Set(['get', 'set', 'init']);
// typeof(X), nameof(X), sizeof(X), default(X): X is a type.
const typeOperators = new Set(['typeof', 'nameof', 'sizeof', 'default']);

type Raw = { kind: 'ws' | 'comment' | 'ident' | 'punct' | 'number' | 'meta' | 'string'; text: string; parts?: Token[] };

function csharp(code: string): Token[] {
  const raw = lexCSharp(code);
  const sig = raw.map((t, i) => i).filter(i => raw[i].kind !== 'ws' && raw[i].kind !== 'comment');
  const pos = new Map(sig.map((i, n) => [i, n]));
  const at = (n: number) => (n >= 0 && n < sig.length ? raw[sig[n]] : undefined);
  const out: Token[] = [];
  let namespaceMode = false;

  // After a '<' at significant position n, is this a generic argument list followed by '('?
  const genericThenCall = (n: number): boolean => {
    let depth = 0;
    for (let k = n; k < sig.length; k++) {
      const t = raw[sig[k]];
      if (t.kind === 'punct' && t.text === '<') depth++;
      else if (t.kind === 'punct' && t.text === '>') { depth--; if (depth === 0) return at(k + 1)?.text === '('; }
      else if (!(t.kind === 'ident' || (t.kind === 'punct' && /^[.,?[\]]$/.test(t.text)))) return false;
    }
    return false;
  };
  const isGenericList = (n: number): boolean => {
    let depth = 0;
    for (let k = n; k < sig.length; k++) {
      const t = raw[sig[k]];
      if (t.kind === 'punct' && t.text === '<') depth++;
      else if (t.kind === 'punct' && t.text === '>') { depth--; if (depth === 0) return true; }
      else if (!(t.kind === 'ident' || (t.kind === 'punct' && /^[.,?[\]]$/.test(t.text)))) return false;
    }
    return false;
  };

  raw.forEach((t, i) => {
    if (t.kind === 'ws' || t.kind === 'punct') {
      if (t.kind === 'punct' && (t.text === ';' || t.text === '=' || t.text === '{')) namespaceMode = false;
      out.push({ kind: null, text: t.text });
      return;
    }
    if (t.kind === 'comment') { out.push({ kind: 'comment', text: t.text }); return; }
    if (t.kind === 'meta') { out.push({ kind: 'meta', text: t.text }); return; }
    if (t.kind === 'number') { out.push({ kind: 'number', text: t.text }); return; }
    if (t.kind === 'string') { out.push(...(t.parts ?? [{ kind: 'string', text: t.text }])); return; }

    const n = pos.get(i)!;
    const word = t.text.replace(/^@/, '');
    const prev = at(n - 1), next = at(n + 1), after = at(n + 2);
    const prevText = prev?.text ?? '';
    const nextText = next?.text ?? '';

    if (csBuiltins.has(word) && !(word === 'var' && nextText === '(' ) && !t.text.startsWith('@')) {
      out.push({ kind: 'keyword', text: t.text }); return;
    }
    if (csKeywords.has(word) && !t.text.startsWith('@')) {
      const contextualName = csContextual.has(word) && (prevText === '.' || (next?.kind === 'punct' && /^[.,);=\]]$/.test(nextText) && !accessors.has(word)));
      if (!contextualName) {
        if ((word === 'using' || word === 'namespace') && next?.kind === 'ident' && !csKeywords.has(nextText) && !csBuiltins.has(nextText)) namespaceMode = true;
        out.push({ kind: 'keyword', text: t.text }); return;
      }
    }
    if (namespaceMode) { out.push({ kind: null, text: t.text }); return; }

    const calls = nextText === '(' || (nextText === '<' && genericThenCall(n + 1));
    const upper = /^[A-Z]/.test(word);

    if (!upper) { out.push({ kind: calls && prevText !== 'new' ? 'function' : null, text: t.text }); return; }
    if (prevText === '.') { out.push({ kind: calls ? 'function' : null, text: t.text }); return; }
    if (csTypeIntro.has(prevText) || prevText === ':' && !(nextText === ':') || prevText === '<' || (prevText === '(' && typeOperators.has(at(n - 2)?.text ?? ''))) {
      out.push({ kind: 'type', text: t.text }); return;
    }
    if (calls) { out.push({ kind: prevText === '[' || (prevText === ',' && insideAttribute(raw, sig, n)) ? 'type' : 'function', text: t.text }); return; }
    if (nextText === '=' && after?.text !== '=' && after?.text !== '>') { out.push({ kind: null, text: t.text }); return; }
    if (nextText === ':' && after?.text !== ':' && (prevText === '(' || prevText === ',')) { out.push({ kind: null, text: t.text }); return; }
    const declaresName = prev && ((prev.kind === 'ident' && !csKeywords.has(prevText)) || csBuiltins.has(prevText) || /^[>\]?]$/.test(prevText))
      && /^[{;,)=]$/.test(nextText);
    if (declaresName && !(prevText === '>' && !isGenericCloser(raw, sig, n - 1))) { out.push({ kind: null, text: t.text }); return; }
    if (nextText === '<' && !isGenericList(n + 1)) { out.push({ kind: null, text: t.text }); return; }
    out.push({ kind: 'type', text: t.text });
  });
  return out;
}

// Is the '>' at significant position n the end of a generic list (rather than a comparison)?
function isGenericCloser(raw: Raw[], sig: number[], n: number): boolean {
  let depth = 0;
  for (let k = n; k >= 0; k--) {
    const t = raw[sig[k]];
    if (t.kind === 'punct' && t.text === '>') depth++;
    else if (t.kind === 'punct' && t.text === '<') { depth--; if (depth === 0) return true; }
    else if (!(t.kind === 'ident' || (t.kind === 'punct' && /^[.,?[\]]$/.test(t.text)))) return false;
  }
  return false;
}

// Is significant position n inside an attribute list such as [A, B(...)]?
function insideAttribute(raw: Raw[], sig: number[], n: number): boolean {
  for (let k = n - 1; k >= 0; k--) {
    const t = raw[sig[k]];
    if (t.kind === 'punct' && t.text === '[') return true;
    if (t.kind === 'punct' && /^[;{}()=]$/.test(t.text)) return false;
  }
  return false;
}

function lexCSharp(code: string): Raw[] {
  const out: Raw[] = [];
  let i = 0;
  let lineStart = true;
  while (i < code.length) {
    const c = code[i];
    if (isSpace(c)) {
      let j = i; while (j < code.length && isSpace(code[j])) { if (code[j] === '\n') lineStart = true; j++; }
      out.push({ kind: 'ws', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '#' && lineStart) {
      let j = code.indexOf('\n', i); if (j < 0) j = code.length;
      out.push({ kind: 'meta', text: code.slice(i, j) }); i = j; continue;
    }
    lineStart = false;
    if (c === '/' && code[i + 1] === '/') {
      let j = code.indexOf('\n', i); if (j < 0) j = code.length;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '/' && code[i + 1] === '*') {
      let j = code.indexOf('*/', i + 2); j = j < 0 ? code.length : j + 2;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    const str = /^(\$@|@\$|\$+|@)?("+)/.exec(code.slice(i, i + 12));
    if (str && (str[1] || c === '"')) {
      const [parts, end] = lexCSharpString(code, i, str[1] ?? '', str[2].length);
      out.push({ kind: 'string', text: code.slice(i, end), parts }); i = end; continue;
    }
    if (c === "'") {
      const m = /^'(\\.[^']*|[^'\\])'/.exec(code.slice(i));
      if (m) { out.push({ kind: 'string', text: m[0] }); i += m[0].length; continue; }
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] ?? ''))) {
      const m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?|\.[0-9][0-9_]*([eE][+-]?[0-9]+)?)([uU][lL]?|[lL][uU]?|[fFdDmM])?/.exec(code.slice(i))!;
      out.push({ kind: 'number', text: m[0] }); i += m[0].length; continue;
    }
    if (isIdentStart(c)) {
      let j = i + 1; while (j < code.length && isIdent(code[j])) j++;
      out.push({ kind: 'ident', text: code.slice(i, j) }); i = j; continue;
    }
    out.push({ kind: 'punct', text: c }); i++;
  }
  return out;
}

// A C# string literal from `start`: regular, verbatim (@), interpolated ($) or raw ("""). Returns its tokens and end.
function lexCSharpString(code: string, start: number, prefix: string, quotes: number): [Token[], number] {
  const interpolated = prefix.includes('$');
  const verbatim = prefix.includes('@');
  const dollars = (prefix.match(/\$/g) ?? []).length;
  const raw = quotes >= 3;
  const open = start + prefix.length + (raw ? quotes : 1);
  const parts: Token[] = [{ kind: 'string', text: code.slice(start, open) }];
  const closer = raw ? '"'.repeat(quotes) : '"';
  const braces = raw ? Math.max(dollars, 1) : 1;
  let i = open, from = open;
  const flush = (to: number) => { if (to > from) parts.push({ kind: 'string', text: code.slice(from, to) }); };
  while (i < code.length) {
    const c = code[i];
    if (!raw && !verbatim && c === '\\') {
      flush(i); parts.push({ kind: 'escape', text: code.slice(i, i + 2) }); i += 2; from = i; continue;
    }
    if (!raw && !verbatim && c === '\n') break; // unterminated: stop at the line end
    if (code.startsWith(closer, i)) {
      if (!raw && verbatim && code[i + 1] === '"') { i += 2; continue; }
      i += closer.length; flush(i); return [parts, i];
    }
    if (interpolated && c === '{') {
      if (!raw && code[i + 1] === '{') { i += 2; continue; }
      if (raw && !code.startsWith('{'.repeat(braces), i)) { i++; continue; }
      flush(i);
      const holeOpen = i + braces;
      const holeEnd = findHoleEnd(code, holeOpen);
      parts.push({ kind: 'escape', text: code.slice(i, holeOpen) });
      // {value,alignment:format}: the expression is code, the alignment and format string are not.
      const hole = code.slice(holeOpen, holeEnd);
      const split = formatStart(hole);
      parts.push(...csharp(hole.slice(0, split)), { kind: 'string', text: hole.slice(split) });
      const closeEnd = Math.min(code.length, holeEnd + braces);
      parts.push({ kind: 'escape', text: code.slice(holeEnd, closeEnd) });
      i = closeEnd; from = i; continue;
    }
    i++;
  }
  flush(i);
  return [parts, i];
}

// Where the alignment (,) or format (:) part of an interpolation hole starts, outside brackets and strings.
function formatStart(hole: string): number {
  let depth = 0;
  for (let i = 0; i < hole.length; i++) {
    const c = hole[i];
    if (c === '"') { i++; while (i < hole.length && hole[i] !== '"') { if (hole[i] === '\\') i++; i++; } continue; }
    if (c === '(' || c === '[' || c === '{' || c === '<') depth++;
    else if (c === ')' || c === ']' || c === '}' || c === '>') depth = Math.max(0, depth - 1);
    else if (depth === 0 && (c === ':' && hole[i + 1] !== ':' && hole[i - 1] !== ':' || c === ',')) return i;
  }
  return hole.length;
}

// The end of an interpolation hole: the '}' that closes it, skipping nested braces and strings.
function findHoleEnd(code: string, from: number): number {
  let depth = 0;
  for (let i = from; i < code.length; i++) {
    const c = code[i];
    if (c === '"') { i++; while (i < code.length && code[i] !== '"' && code[i] !== '\n') { if (code[i] === '\\') i++; i++; } continue; }
    if (c === '{') depth++;
    else if (c === '}') { if (depth === 0) return i; depth--; }
    else if (c === '\n') return i;
  }
  return code.length;
}

// ---------------------------------------------------------------- JSON

function json(code: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    if (c === '"') {
      let j = i + 1; while (j < code.length && code[j] !== '"' && code[j] !== '\n') { if (code[j] === '\\') j++; j++; }
      j = Math.min(code.length, j + 1);
      let k = j; while (k < code.length && isSpace(code[k])) k++;
      out.push({ kind: code[k] === ':' ? 'property' : 'string', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '/' && code[i + 1] === '/') {
      let j = code.indexOf('\n', i); if (j < 0) j = code.length;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    const m = /^(-?\d+(\.\d+)?([eE][+-]?\d+)?|true|false|null)/.exec(code.slice(i));
    if (m && !isIdent(code[i - 1] ?? '')) {
      out.push({ kind: /\d/.test(m[0][m[0].length - 1]) ? 'number' : 'keyword', text: m[0] }); i += m[0].length; continue;
    }
    out.push({ kind: null, text: c }); i++;
  }
  return out;
}

// ---------------------------------------------------------------- Shell and PowerShell

const psKeywords = new Set(['begin', 'break', 'catch', 'class', 'continue', 'data', 'do', 'dynamicparam', 'else', 'elseif', 'end', 'exit', 'filter', 'finally', 'for', 'foreach', 'function', 'if', 'in', 'param', 'process', 'return', 'switch', 'throw', 'trap', 'try', 'until', 'while']);
const shKeywords = new Set(['if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case', 'esac', 'function', 'export', 'return', 'exit', 'local']);

// After these keywords a name or value follows rather than a command.
const namesFollow = new Set(['for', 'in', 'case', 'function', 'export', 'local', 'return', 'exit', 'param', 'foreach', 'throw', 'class', 'filter']);

function shell(code: string, powershell: boolean): Token[] {
  const out: Token[] = [];
  let i = 0;
  let command = true; // the next word is a command name
  while (i < code.length) {
    const c = code[i];
    if (c === '\n') {
      // A line ending in \ (shell) or ` (PowerShell) continues the same command on the next line.
      const line = code.slice(code.lastIndexOf('\n', i - 1) + 1, i);
      command = !/[\\`]\s*$/.test(line);
      out.push({ kind: null, text: c }); i++; continue;
    }
    if (isSpace(c)) { let j = i; while (j < code.length && isSpace(code[j]) && code[j] !== '\n') j++; out.push({ kind: null, text: code.slice(i, j) }); i = j; continue; }
    if (powershell && c === '<' && code[i + 1] === '#') {
      let j = code.indexOf('#>', i + 2); j = j < 0 ? code.length : j + 2;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '#' && (i === 0 || isSpace(code[i - 1]))) {
      let j = code.indexOf('\n', i); if (j < 0) j = code.length;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < code.length && code[j] !== c) { if (c === '"' && (code[j] === '\\' || code[j] === '`')) j++; j++; }
      j = Math.min(code.length, j + 1);
      out.push(...stringWithVariables(code.slice(i, j), c === '"')); i = j; command = false; continue;
    }
    if (c === '$') {
      const m = /^\$(\{[^}\n]*\}|[A-Za-z_][A-Za-z0-9_]*(:[A-Za-z_][A-Za-z0-9_]*)?|[0-9?@#*!$])/.exec(code.slice(i));
      if (m) { out.push({ kind: 'variable', text: m[0] }); i += m[0].length; command = false; continue; }
    }
    if (/[|;&()]/.test(c) || (powershell && (c === '{' || c === '}'))) {
      // A pipe, separator or bracket starts a new command (PowerShell script blocks too).
      let j = i + 1; while (j < code.length && /[|;&]/.test(code[j])) j++;
      out.push({ kind: null, text: code.slice(i, j) }); i = j; command = true; continue;
    }
    const stop = powershell ? /[|;&()"'${}]/ : /[|;&()"'$]/;
    let j = i; while (j < code.length && !isSpace(code[j]) && !stop.test(code[j])) j++;
    if (j === i) { out.push({ kind: null, text: c }); i++; continue; }
    const word = code.slice(i, j);
    const keywords = powershell ? psKeywords : shKeywords;
    const lower = powershell ? word.toLowerCase() : word;
    let kind: TokenKind | null = null;
    if (command && /^[A-Za-z_][A-Za-z0-9_]*=/.test(word)) {
      // FOO=bar before a command: the name is a variable and the command still follows.
      const eq = word.indexOf('=');
      out.push({ kind: 'variable', text: word.slice(0, eq) }, { kind: null, text: word.slice(eq) });
      i = j; continue;
    }
    if (keywords.has(lower)) kind = 'keyword';
    else if (/^-{1,2}[A-Za-z]/.test(word)) kind = 'param';
    else if (powershell && /^\[[A-Za-z.]+(\[\])?\]$/.test(word)) kind = 'type';
    else if (command && !/^[\\`]$/.test(word)) kind = 'function';
    else if (powershell && /^[A-Z][a-z]+-[A-Z][A-Za-z]+$/.test(word)) kind = 'function';
    else if (/^\d+(\.\d+)?$/.test(word)) kind = 'number';
    out.push({ kind, text: word });
    // After most keywords a command follows (if, then, do, else); after these, names or values do.
    command = kind === 'keyword' && !namesFollow.has(lower);
    i = j;
  }
  return out;
}

function stringWithVariables(text: string, expand: boolean): Token[] {
  if (!expand) return [{ kind: 'string', text }];
  const parts: Token[] = [];
  const re = /\$(\{[^}\n]*\}|[A-Za-z_][A-Za-z0-9_]*(:[A-Za-z_][A-Za-z0-9_]*)?)/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    parts.push({ kind: 'string', text: text.slice(last, m.index) }, { kind: 'variable', text: m[0] });
    last = m.index + m[0].length;
  }
  parts.push({ kind: 'string', text: text.slice(last) });
  return parts;
}

// ---------------------------------------------------------------- XML (.csproj, .props, config files)

function xml(code: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < code.length) {
    if (code.startsWith('<!--', i)) {
      let j = code.indexOf('-->', i + 4); j = j < 0 ? code.length : j + 3;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    if (code.startsWith('<![CDATA[', i)) {
      let j = code.indexOf(']]>', i); j = j < 0 ? code.length : j + 3;
      out.push({ kind: 'string', text: code.slice(i, j) }); i = j; continue;
    }
    const open = code[i] === '<' ? /^<([/?!]?)([A-Za-z_][\w.:-]*)/.exec(code.slice(i)) : null;
    if (open) {
      const meta = open[1] === '?' || open[1] === '!';
      out.push({ kind: meta ? 'meta' : null, text: '<' + open[1] }, { kind: meta ? 'meta' : 'tag', text: open[2] });
      i += open[0].length;
      while (i < code.length && code[i] !== '>') {
        const c = code[i];
        if (c === '"' || c === "'") {
          let j = code.indexOf(c, i + 1); j = j < 0 ? code.length : j + 1;
          out.push({ kind: 'string', text: code.slice(i, j) }); i = j; continue;
        }
        const name = /^[A-Za-z_][\w.:-]*/.exec(code.slice(i));
        if (name) { out.push({ kind: meta ? 'meta' : 'property', text: name[0] }); i += name[0].length; continue; }
        out.push({ kind: null, text: c }); i++;
      }
      if (i < code.length) { out.push({ kind: null, text: '>' }); i++; }
      continue;
    }
    if (code[i] === '&') {
      const m = /^&(#\d+|#x[0-9a-fA-F]+|[A-Za-z]+);/.exec(code.slice(i));
      if (m) { out.push({ kind: 'escape', text: m[0] }); i += m[0].length; continue; }
    }
    out.push({ kind: null, text: code[i] }); i++;
  }
  return out;
}

// ---------------------------------------------------------------- YAML (GitHub Actions, Docker Compose, Aspire)

function yaml(code: string): Token[] {
  const out: Token[] = [];
  for (const [n, line] of code.split('\n').entries()) {
    if (n > 0) out.push({ kind: null, text: '\n' });
    const m = /^(\s*(?:-\s+)?)([^\s#'"{}[\],:][^#:]*?|"[^"]*"|'[^']*')(\s*:)(?=\s|$)/.exec(line);
    let rest = line;
    if (m) {
      out.push({ kind: null, text: m[1] }, { kind: 'property', text: m[2] }, { kind: null, text: m[3] });
      rest = line.slice(m[0].length);
    }
    out.push(...yamlValue(rest));
  }
  return out;
}

function yamlValue(text: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '#' && (i === 0 || isSpace(text[i - 1]))) { out.push({ kind: 'comment', text: text.slice(i) }); break; }
    if (c === '"' || c === "'") {
      let j = text.indexOf(c, i + 1); j = j < 0 ? text.length : j + 1;
      out.push({ kind: 'string', text: text.slice(i, j) }); i = j; continue;
    }
    if (text.startsWith('${{', i)) {
      let j = text.indexOf('}}', i); j = j < 0 ? text.length : j + 2;
      out.push({ kind: 'variable', text: text.slice(i, j) }); i = j; continue;
    }
    const word = /^[^\s#"',[\]{}]+/.exec(text.slice(i));
    if (word) {
      const w = word[0];
      const kind: TokenKind | null = /^(true|false|null|yes|no|on|off|~)$/i.test(w) ? 'keyword'
        : /^-?\d+(\.\d+)?$/.test(w) ? 'number' : /^[&*!]/.test(w) ? 'meta' : null;
      out.push({ kind, text: w }); i += w.length; continue;
    }
    out.push({ kind: null, text: c }); i++;
  }
  return out;
}

// ---------------------------------------------------------------- SQL

const sqlKeywords = new Set(('add all alter and as asc begin between by case check column commit constraint create cross database default delete desc distinct drop else end exec execute exists foreign from full go group having if in index inner insert into is join key left like limit merge not null offset on or order outer primary procedure references returning right rollback select set table then top transaction truncate union unique update values view when where with')
  .split(' '));
const sqlTypes = new Set('bigint binary bit boolean char date datetime datetime2 datetimeoffset decimal float int integer money nchar numeric nvarchar real smallint text time timestamp tinyint uniqueidentifier varbinary varchar uuid jsonb serial'.split(' '));

function sql(code: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    if (c === '-' && code[i + 1] === '-') {
      let j = code.indexOf('\n', i); if (j < 0) j = code.length;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '/' && code[i + 1] === '*') {
      let j = code.indexOf('*/', i + 2); j = j < 0 ? code.length : j + 2;
      out.push({ kind: 'comment', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === "'") {
      let j = i + 1; while (j < code.length && !(code[j] === "'" && code[j + 1] !== "'")) { if (code[j] === "'") j++; j++; }
      j = Math.min(code.length, j + 1);
      out.push({ kind: 'string', text: code.slice(i, j) }); i = j; continue;
    }
    if (c === '@' || c === ':' && /[A-Za-z_]/.test(code[i + 1] ?? '') && code[i - 1] !== ':') {
      const m = /^[@:][A-Za-z_][A-Za-z0-9_]*/.exec(code.slice(i));
      if (m) { out.push({ kind: 'variable', text: m[0] }); i += m[0].length; continue; }
    }
    if (/[0-9]/.test(c) && !isIdent(code[i - 1] ?? '')) {
      const m = /^[0-9]+(\.[0-9]+)?/.exec(code.slice(i))!;
      out.push({ kind: 'number', text: m[0] }); i += m[0].length; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1; while (j < code.length && isIdent(code[j])) j++;
      const word = code.slice(i, j), lower = word.toLowerCase();
      let k = j; while (k < code.length && code[k] === ' ') k++;
      const kind: TokenKind | null = sqlKeywords.has(lower) ? 'keyword' : sqlTypes.has(lower) ? 'type' : code[k] === '(' ? 'function' : null;
      out.push({ kind, text: word }); i = j; continue;
    }
    out.push({ kind: null, text: c }); i++;
  }
  return out;
}
