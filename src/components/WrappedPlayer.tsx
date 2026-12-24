'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { externalProps, site } from '@/lib/site';
import type { Block, Favorite, IssueInfo, MonthEvent, Part, Statement } from '@/lib/wrapped-2026';
import { columnGrid, floor, mark, pack, tileGrid, year, type Spot, type Stage } from '@/lib/wrapped-layout';
import { buildOutput, cardHeight, cardWidth, drawCard, habits, recordCode, runtimes, type Answers } from '@/lib/wrapped-card';
import css from './WrappedPlayer.module.css';

// Steps 3, 6 and 9 are breakpoints: the program waits for the reader, who can also just step over them.
const LAST = 11;
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const topicChoices = ['tooling', 'releases', 'ai', 'csharp'];
const favoriteChoices = [2, 4, 1, 0, 3]; // Shown out of rank order, so the list does not give the answer away.

type Topic = { key: string; label: string; count: number };
type Props = {
  blocks: Block[]; issues: IssueInfo[]; topics: Topic[]; people: { name: string; url: string; count: number }[];
  events: MonthEvent[]; favorites: Favorite[]; statements: Statement[]; siteCount: number; microsoftCount: number;
};

export function SmartLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return href.startsWith('/') ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className} {...externalProps(href)}>{children}</a>;
}
export function Parts({ parts }: { parts: Part[] }) {
  return <>{parts.map((part, i) => part.href ? <SmartLink key={i} href={part.href}>{part.text}</SmartLink> : <span key={i}>{part.text}</span>)}</>;
}

export function WrappedPlayer({ blocks, issues, topics, people, events, favorites, statements, siteCount, microsoftCount }: Props) {
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState<Stage | null>(null);
  const [topicGuess, setTopicGuess] = useState<string | null>(null);
  const [favoriteGuess, setFavoriteGuess] = useState<number | null>(null);
  const [topic, setTopic] = useState(topics[0].key);
  const [month, setMonth] = useState(events[0].month);
  const [answers, setAnswers] = useState<Answers>({ runtime: null, habits: [] });
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const player = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const card = useRef<HTMLCanvasElement>(null);
  const moved = useRef(false);

  const go = useCallback((next: number) => {
    moved.current = true;
    setHovered(null); setPinned(null); setCopied(false);
    setStep(Math.max(0, Math.min(LAST, next)));
  }, []);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setStage({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Moving focus to the new heading lets a screen reader announce each step.
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); }, [step]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const box = player.current?.getBoundingClientRect();
      if (!box || box.bottom < innerHeight * 0.4 || box.top > innerHeight * 0.6 || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === 'F10' && !event.shiftKey) { event.preventDefault(); go(step + 1); }
      else if (event.shiftKey || (event.target as HTMLElement).closest?.('input, textarea, select, pre')) return;
      else if (event.key === 'ArrowRight') go(step + 1);
      else if (event.key === 'ArrowLeft') go(step - 1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [step, go]);

  const counts = useMemo(() => issues.map(issue => blocks.filter(block => block.issue === issue.number).length), [blocks, issues]);
  const place = useMemo(() => {
    const seen: Record<number, number> = {};
    return blocks.map(block => {
      const column = issues.findIndex(issue => issue.number === block.issue);
      seen[column] = (seen[column] ?? -1) + 1;
      return { column, row: seen[column] };
    });
  }, [blocks, issues]);

  const wide = (stage?.width ?? 0) > 560;
  const peopleRow = stage ? (stage.height * 0.7) / people.length : 0;
  const nameWidth = wide ? 190 : 0;

  const spots: Spot[] | null = useMemo(() => {
    if (!stage || stage.width < 40 || stage.height < 40) return null;
    const { width, height } = stage, n = blocks.length;
    // Splits the blocks into groups, lays each group out, and returns the spots in block order.
    const groups = (groupOf: (block: Block) => number, layouts: ((size: number) => Spot[])[]) => {
      const members: number[][] = layouts.map(() => []);
      blocks.forEach((block, i) => members[groupOf(block)].push(i));
      const out: Spot[] = new Array(n);
      members.forEach((group, g) => layouts[g](group.length).forEach((spot, i) => { out[group[i]] = spot; }));
      return out;
    };
    if (step === 0) return year(n, stage);
    if (step === 1) { const tiles = tileGrid(issues.length, stage); return place.map(({ column }) => ({ ...tiles[column], tone: 'on' as const })); }
    if (step === 2 || step === 5) {
      const grid = columnGrid(counts, stage);
      return place.map(({ column, row }) => ({ ...grid.at(column, row), tone: step === 2 || issues[column].month === month ? 'on' as const : 'off' as const }));
    }
    if (step === 4) return groups(block => block.topics.indexOf(topic) !== -1 ? 0 : 1, [
      size => pack(size, { x: 0, y: 0, w: width, h: height * 0.7 }, 44, 'on'),
      size => pack(size, { x: 0, y: height * 0.77, w: width, h: height * 0.23 }, 16, 'off'),
    ]);
    if (step === 7) {
      const row = height / favorites.length, size = Math.min(56, row * 0.7), rest = floor(n, stage);
      return blocks.map((block, i) => {
        const rank = favorites.findIndex(favorite => block.url.endsWith(favorite.url));
        return rank === -1 ? { ...rest[i], x: width + 20 } : { x: 0, y: rank * row + (row - size) / 2, size, tone: 'on' as const };
      });
    }
    if (step === 8) {
      const cell = Math.min((width - nameWidth) / people[0].count, wide ? peopleRow * 0.62 : peopleRow - 20, 34);
      const top = height * 0.7 + 34, half = width * 0.56;
      return groups(block => {
        const index = people.findIndex(person => person.name === block.author);
        return index !== -1 ? index : people.length + (block.microsoft ? 0 : 1);
      }, [
        ...people.map((_, p) => (size: number) => Array.from({ length: size }, (__, i): Spot => ({
          x: nameWidth + i * cell, y: p * peopleRow + (wide ? (peopleRow - cell) / 2 : 19), size: cell * 0.84, tone: 'on',
        }))),
        size => pack(size, { x: 0, y: top, w: half - 16, h: height - top }, 16, 'mid'),
        size => pack(size, { x: half, y: top, w: width - half, h: height - top }, 16, 'off'),
      ]);
    }
    if (step === LAST) return mark(n, stage);
    return floor(n, stage).map(spot => step === 9 || step === 10 ? { ...spot, y: height + 30 } : spot);
  }, [stage, step, topic, month, blocks, issues, counts, place, people, favorites, wide, peopleRow, nameWidth]);

  const exploring = step === 2 || step === 4 || step === 5 || step === 7 || step === 8 || step === LAST;
  const shown = hovered ?? pinned;
  const detail = shown === null ? null : blocks[shown];
  const pick = (event: React.PointerEvent | React.MouseEvent) => {
    const index = (event.target as HTMLElement).dataset.i;
    return index === undefined ? null : Number(index);
  };

  const asked = topicGuess !== null || favoriteGuess !== null;
  const right = Number(topicGuess === topics[0].key) + Number(favoriteGuess === 0);
  const total = Number(topicGuess !== null) + Number(favoriteGuess !== null);
  const code = useMemo(() => recordCode(answers, asked ? `${right} of ${total}` : null), [answers, asked, right, total]);

  useEffect(() => {
    if (step !== 10) return;
    let current = true;
    document.fonts.ready.then(() => { if (current && card.current) drawCard(card.current, code, blocks.length); });
    return () => { current = false; };
  }, [step, code, blocks.length]);

  const download = () => card.current?.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'my-2026-in-dotnet.png'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const copy = () => navigator.clipboard.writeText(`My year in .NET:\n\n${code.join('\n')}\n\nMake yours: ${site.canonicalUrl.replace(/\/$/, '')}/wrapped/2026/`).then(() => setCopied(true), () => setCopied(false));

  const activeTopic = topics.find(item => item.key === topic)!;
  const event = events.find(item => item.month === month)!;
  const top = topics[0];

  const scenes: { title: React.ReactNode; text: React.ReactNode }[] = [
    { title: 'Step through 2026', text: 'Our year in .NET, as a small C# program. Run it one line at a time. It stops twice so you can guess, and once to ask about your own year.' },
    { title: `${issues.length} issues`, text: `From Issue ${issues[0].number} on ${issues[0].date} to Issue ${issues[issues.length - 1].number} on ${issues[issues.length - 1].date}. Each tile is one email. Open any of them.` },
    { title: `${blocks.length} links inside them`, text: `One block is one article or release, from ${siteCount} different sites. Point at a block, or tap it, to see what it was.` },
    { title: 'What filled the most blocks?', text: 'Breakpoint hit. Take a guess, or step over it.' },
    { title: topic === top.key ? <>{top.label}: {top.count} links</> : <>{activeTopic.label}: {activeTopic.count} links</>,
      text: topic !== top.key ? 'A link can belong to more than one topic.' : `${topicGuess === null ? '' : topicGuess === top.key ? 'You guessed it. ' : `Not ${topics.find(item => item.key === topicGuess)?.label} this time. `}Almost one link in three. Pick another topic to move the blocks.` },
    { title: event.headline, text: <Parts parts={event.parts} /> },
    { title: 'Which of these did readers click most?', text: 'Breakpoint hit. These five got the most clicks this year. Only one came first.' },
    { title: favoriteGuess === null ? 'What you clicked most' : favoriteGuess === 0 ? 'Right, that was number one' : `You picked number ${favoriteGuess + 1}`, text: 'Ranked by how many readers clicked each link in the email. The last two are tied, and two of the five are our own articles.' },
    { title: 'The people who wrote it', text: `Five independent authors we linked to most, one block per article. Another ${microsoftCount} links came from Microsoft’s developer blogs.` },
    { title: 'And your 2026?', text: 'Last breakpoint. Pick what fits. Your answers stay in this browser.' },
    { title: 'Your year compiled', text: 'Save the picture or copy the code. Below is what your build had to say.' },
    { title: 'Thank you for 2026', text: 'To everyone who wrote, read, clicked and replied: these blocks are yours. See you in 2027.' },
  ];

  const locals: { name: string; value: string; at: number }[] = [
    { name: 'issues', value: `Count = ${issues.length}`, at: 1 },
    { name: 'links', value: `Count = ${blocks.length}`, at: 2 },
    { name: 'topTopic', value: `{[${top.key}, ${top.count}]}`, at: 4 },
    { name: 'moments', value: `Count = ${events.length}`, at: 5 },
    { name: 'favorite', value: '"Generative AI with Large…"', at: 7 },
    { name: 'people', value: `Count = ${people.length}`, at: 8 },
    { name: 'you', value: answers.runtime || answers.habits.length ? `{ Runtime = ${answers.runtime ? `"${answers.runtime}"` : 'null'}, … }` : 'null', at: 9 },
  ];
  const currentStatement = [...statements].reverse().find(statement => statement.step <= step);
  const nextLabel = step === 0 ? 'Start debugging' : step === LAST ? 'Restart' : step === 3 || step === 6 ? 'Skip the guess' : step === 9 ? 'Build my card' : 'Step over';
  const columns = stage && (step === 2 || step === 5) ? columnGrid(counts, stage) : null;
  const tiles = stage && step === 1 ? tileGrid(issues.length, stage) : null;
  let lineNumber = 0;

  return <section ref={player} className={css.player} aria-label="Wrapped 2026, interactive">
    <div className={css.code}>
      <p className={css.pane}>Wrapped.cs</p>
      <ol className={css.lines}>
        {statements.map(statement => {
          const current = statement === currentStatement;
          return <li key={statement.step}>
            <button type="button" className={css.statement} aria-current={current ? 'step' : undefined} data-done={statement.step < step && !current} title="Run to here" onClick={() => go(statement.step)}>
              {statement.lines.map((line, i) => <span key={i} className={css.line}>
                <span className={css.gutter} aria-hidden="true">{i === 0 && statement.breakpoint && <i className={css.breakpoint} />}{i === 0 && current && <i className={css.arrow} />}{++lineNumber}</span>
                <code>{line.map((token, t) => <span key={t} data-kind={token.kind ?? undefined}>{token.text}</span>)}</code>
              </span>)}
            </button>
          </li>;
        })}
      </ol>
      <div className={css.locals}>
        <p className={css.pane}>Locals</p>
        <dl>{locals.map(local => <div key={local.name} data-new={local.at === step} data-set={local.at <= step}><dt>{local.name}</dt><dd>{local.at <= step ? local.value : 'null'}</dd></div>)}</dl>
      </div>
    </div>

    <div className={css.scene} data-step={step}>
      <header className={css.header}>
        {step === 0
          ? <h1 id="page-title" ref={title} tabIndex={-1}>{scenes[0].title}</h1>
          : <h2 ref={title} tabIndex={-1}>{scenes[step].title}</h2>}
        <p>{scenes[step].text}</p>
      </header>

      {step === 4 && <div className={css.chips} role="group" aria-label="Topic">{topics.map(item => <button key={item.key} type="button" aria-pressed={item.key === topic} onClick={() => { setPinned(null); setTopic(item.key); }}>{item.label}</button>)}</div>}
      {step === 5 && <div className={css.chips} role="group" aria-label="Month">{events.map(item => <button key={item.month} type="button" aria-pressed={item.month === month} onClick={() => { setPinned(null); setMonth(item.month); }}>{item.name}</button>)}</div>}

      <div ref={stageRef} className={css.stage}>
        {spots && <div className={css.blocks} aria-hidden="true" data-explore={exploring}
          onPointerMove={exploring ? e => { if (e.pointerType === 'mouse') setHovered(pick(e)); } : undefined}
          onPointerLeave={() => setHovered(null)}
          onClick={exploring ? e => setPinned(pick(e)) : undefined}>
          {spots.map((spot, i) => <i key={i} data-i={i} data-tone={spot.tone} data-shown={shown === i}
            style={{ transform: `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) scale(${(spot.size / 20).toFixed(3)})`, transitionDelay: `${(i % 48) * 6}ms` }} />)}
        </div>}

        {tiles && tiles.map((tile, i) => <a key={issues[i].number} className={css.tile} href={issues[i].url} {...externalProps(issues[i].url)} aria-label={`Issue ${issues[i].number}, ${issues[i].date}`}
          style={{ left: tile.x, top: tile.y, width: tile.size, height: tile.size, fontSize: Math.max(13, tile.size * 0.28) }}>{issues[i].number}</a>)}
        {columns && <div className={css.axis} aria-hidden="true">{issues.map((issue, i) => (i === 0 || issues[i - 1].month !== issue.month) &&
          <span key={issue.number} style={{ left: columns.left + i * columns.cell }}>{columns.cell < 26 ? months[issue.month][0] : months[issue.month]}</span>)}</div>}

        {step === 3 && <div className={css.answers}>{topicChoices.map(key => <button key={key} type="button" onClick={() => { setTopicGuess(key); setTopic(top.key); go(4); }}>{topics.find(item => item.key === key)?.label}</button>)}</div>}
        {step === 6 && <div className={css.answers} data-long>{favoriteChoices.map(index => <button key={index} type="button" onClick={() => { setFavoriteGuess(index); go(7); }}>{favorites[index].title}</button>)}</div>}
        {step === 7 && <ol className={css.ranking}>{favorites.map((favorite, i) => <li key={favorite.url} data-picked={favoriteGuess === i}>
          <span className={css.rank} aria-hidden="true">{i + 1}</span>
          <span><SmartLink href={favorite.url}>{favorite.title}</SmartLink><small>{favorite.author}{favoriteGuess === i ? ', your guess' : ''}</small></span></li>)}</ol>}
        {step === 8 && <ul className={css.people}>{people.map((person, i) => <li key={person.name} style={{ top: i * peopleRow, height: wide ? peopleRow : 19 }}><SmartLink href={person.url}>{person.name}</SmartLink><span>{person.count}</span></li>)}
          <li className={css.rest} style={{ top: '70%' }}><span>Microsoft’s blogs, {microsoftCount}</span><span>Everyone else, {blocks.length - microsoftCount - people.reduce((sum, person) => sum + person.count, 0)}</span></li></ul>}
        {step === 9 && <div className={css.form}>
          <fieldset><legend>Mostly running on</legend><div className={css.chips}>{runtimes.map(runtime => <button key={runtime} type="button" aria-pressed={answers.runtime === runtime} onClick={() => setAnswers({ ...answers, runtime: answers.runtime === runtime ? null : runtime })}>{runtime}</button>)}</div></fieldset>
          <fieldset><legend>This year I</legend><div className={css.chips}>{habits.map(habit => {
            const on = answers.habits.indexOf(habit.id) !== -1;
            return <button key={habit.id} type="button" aria-pressed={on} onClick={() => setAnswers({ ...answers, habits: on ? answers.habits.filter(id => id !== habit.id) : [...answers.habits, habit.id] })}>{habit.label}</button>;
          })}</div></fieldset>
          <pre className={css.record} aria-label="Your year as C#">{code.join('\n')}</pre>
        </div>}
        {step === 10 && <div className={css.result}>
          <canvas ref={card} width={cardWidth} height={cardHeight} role="img" aria-label={`Your card: ${code.join(' ')}`} />
          <div>
            <div className={css.actions}><button type="button" onClick={download}>Save picture</button><button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy as text'}</button></div>
            <ul className={css.output} aria-label="Build output">{buildOutput(answers).map(message => <li key={message.text} data-level={message.level}><b>{message.level}</b> {message.text}{message.action && <> <SmartLink href={message.action.href}>{message.action.label}</SmartLink></>}</li>)}</ul>
          </div>
        </div>}
      </div>

      {exploring && step !== 7 && <p className={css.detail} aria-hidden={!detail}>{detail
        ? <><SmartLink href={detail.url}>{detail.title}</SmartLink> <span>{detail.by}, Issue {detail.issue}</span></>
        : step === LAST ? <><SmartLink href={site.newsletter.subscribeUrl}>Subscribe to {site.newsletter.title}</SmartLink> <SmartLink href="/links/">Search all the links</SmartLink></> : <span>Point at a block, or tap it, to see the article.</span>}</p>}
    </div>

    <div className={css.toolbar}>
      <button type="button" className={css.back} onClick={() => go(step - 1)} disabled={step === 0}>Step back</button>
      <progress value={step} max={LAST} aria-label="Progress" />
      <span className={css.keys} aria-hidden="true">F10 or arrow keys</span>
      <button type="button" className={css.next} onClick={() => { if (step === LAST) { setTopicGuess(null); setFavoriteGuess(null); setTopic(top.key); setMonth(events[0].month); go(0); } else go(step + 1); }}>{nextLabel}</button>
    </div>
  </section>;
}
