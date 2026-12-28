// The reader's own 2026: the choices, the C# they turn into, and the picture they can keep.
// Everything here runs in the browser. Nothing the reader picks is sent anywhere.
import { year } from '@/lib/wrapped-layout';

export const runtimes = ['.NET 11', '.NET 10', '.NET 8 or 9', '.NET Framework'] as const;
export type Runtime = (typeof runtimes)[number];
export const habits = [
  { id: 'agent', label: 'Let an agent write C#', code: 'AgentWroteCSharp = true' },
  { id: 'mcp', label: 'Built an MCP server', code: 'BuiltMcpServer = true' },
  { id: 'unions', label: 'Tried union types', code: 'TriedUnionTypes = true' },
  { id: 'guards', label: 'Wrote guard clauses', code: 'GuardClauses = "always"' },
  { id: 'deleted', label: 'Deleted more code than I wrote', code: 'NetLinesOfCode = -1' },
  { id: 'friday', label: 'Deployed on a Friday', code: 'DeployedOnFriday = true' },
] as const;
export type HabitId = (typeof habits)[number]['id'];
export type Answers = { runtime: Runtime | null; habits: HabitId[] };
export type Message = { level: 'warning' | 'info'; text: string; action?: { label: string; href: string } };

export function recordCode({ runtime, habits: picked }: Answers, guessed: string | null): string[] {
  const members = [
    ...(runtime ? [`Runtime = "${runtime}"`] : []),
    ...habits.filter(habit => picked.indexOf(habit.id) !== -1).map(habit => habit.code),
    ...(guessed ? [`Guesses = "${guessed}"`] : []),
  ];
  return members.length ? ['var my2026 = new Year(2026)', '{', ...members.map(member => `    ${member},`), '};'] : ['var my2026 = new Year(2026);'];
}

export function buildOutput({ runtime, habits: picked }: Answers): Message[] {
  const has = (id: HabitId) => picked.indexOf(id) !== -1;
  const out: Message[] = [];
  if (runtime === '.NET 8 or 9') out.push({ level: 'warning', text: 'Both reached end of support on November 10. .NET 10 is supported until November 2028.', action: { label: 'Plan the upgrade', href: 'https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/' } });
  if (runtime === '.NET 10') out.push({ level: 'info', text: 'You are on the long-term support release, supported until November 2028.', action: { label: 'See what .NET 11 adds', href: '/guides/dotnet-11/' } });
  if (runtime === '.NET 11') out.push({ level: 'info', text: 'You are on the newest release. Start with what changed since .NET 10.', action: { label: 'Open the .NET 11 guide', href: '/guides/dotnet-11/' } });
  if (runtime === '.NET Framework') out.push({ level: 'info', text: 'If a move is on your list for 2027, look at .NET 10 first. It has the long-term support.', action: { label: 'Browse release articles', href: '/links/releases/' } });
  if (has('agent')) out.push({ level: 'info', text: 'Give the agent rules it can read and checks your build can enforce.', action: { label: 'Open the playbook', href: '/playbook/' } });
  if (has('mcp')) out.push({ level: 'warning', text: 'MCP C# SDK 2.0 makes HTTP servers stateless by default. Check this if yours relies on sessions.', action: { label: 'Read the announcement', href: 'https://devblogs.microsoft.com/dotnet/announcing-v20-of-the-official-mcp-csharp-sdk/' } });
  if (has('unions')) out.push({ level: 'info', text: 'Milan Jovanović compared them with the Result pattern.', action: { label: 'Read the comparison', href: 'https://milanjovanovic.tech/blog/csharp-union-types-vs-result-pattern' } });
  if (has('guards')) out.push({ level: 'info', text: 'You are in good company. An article on guard clauses made our readers’ top five.', action: { label: 'Read it', href: 'https://www.nikolatech.net/blogs/guard-clauses-in-dotnet' } });
  if (has('friday')) out.push({ level: 'warning', text: 'We hope the weekend was quiet.' });
  if (!out.length) out.push({ level: 'info', text: 'Build succeeded. Scroll back up and pick a few things to fill in your card.' });
  return out;
}

export const cardWidth = 1080, cardHeight = 1350;
// Draws the 1080 x 1350 picture. Fonts come from the page, so call it after document.fonts.ready.
export function drawCard(canvas: HTMLCanvasElement, code: string[], blockCount: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const css = getComputedStyle(document.documentElement);
  const heading = css.getPropertyValue('--font-heading') || 'sans-serif', mono = css.getPropertyValue('--font-code') || 'monospace';
  canvas.width = cardWidth; canvas.height = cardHeight;
  ctx.fillStyle = '#2b1460'; ctx.fillRect(0, 0, cardWidth, cardHeight);
  for (const spot of year(blockCount, { width: 920, height: 300 })) {
    ctx.fillStyle = '#c7adf7';
    ctx.beginPath(); ctx.roundRect(80 + spot.x, 90 + spot.y, spot.size, spot.size, spot.size * 0.25); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'alphabetic';
  ctx.font = `750 64px ${heading}`; ctx.fillText('My year in .NET', 80, 500);
  ctx.fillStyle = '#180a38'; ctx.beginPath(); ctx.roundRect(56, 550, cardWidth - 112, 640, 32); ctx.fill();
  // Short records get larger type, so the panel never looks half empty.
  const longest = Math.max(...code.map(text => text.length));
  const size = Math.min(48, 860 / (longest * 0.6), (560 / code.length) * 0.62), line = size * 1.6;
  ctx.font = `400 ${size}px ${mono}`;
  code.forEach((text, i) => {
    const y = 870 + (i - (code.length - 1) / 2) * line + size * 0.35;
    const quote = text.search(/"|true|-1/);
    ctx.fillStyle = '#efe7ff'; ctx.fillText(quote > 0 ? text.slice(0, quote) : text, 96, y);
    if (quote > 0) { ctx.fillStyle = '#ffd34d'; ctx.fillText(text.slice(quote), 96 + ctx.measureText(text.slice(0, quote)).width, y); }
  });
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(92, 1244); ctx.lineTo(80, 1257); ctx.lineTo(92, 1270); ctx.moveTo(108, 1244); ctx.lineTo(120, 1257); ctx.lineTo(108, 1270); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(100, 1257, 4.6, 0, 7); ctx.fill();
  ctx.font = `650 32px ${heading}`; ctx.fillText('dotnetdevs.io/wrapped/2026', 142, 1268);
}
