import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { SiteChrome } from '@/components/SiteChrome';
import { pageMetadata } from '@/lib/page-meta';
import { site, validDestination } from '@/lib/site';
import { mediaKit } from '@/lib/content';

export const metadata: Metadata = pageMetadata('/sponsor/', 'Sponsor dotnetdevs.io',
  `Sponsor ${site.newsletter.title} and the .NET Developers LinkedIn page. See the available slots, typical reach, audience figures and how booking works.`);

type Stat = { label: string; value: string; detail: string };

function StatGrid({ stats, className = 'stat-grid' }: { stats: Stat[]; className?: string }) {
  return <ul className={className}>
    {stats.map(stat => <li key={stat.label} className="stat-card">
      <span className="stat-value">{stat.value}</span>
      <span className="stat-label">{stat.label}</span>
      <span className="stat-detail">{stat.detail}</span>
    </li>)}
  </ul>;
}

export default function SponsorPage() {
  const contact = validDestination(site.contact.url, true) ? site.contact.url! : null;
  const mail = (subject: string) => `${contact}?subject=${encodeURIComponent(subject)}`;
  return <SiteChrome current="/sponsor/">
    <div className="container page">
    <section className="page-intro" aria-labelledby="page-title">
      <p className="eyebrow">Sponsorships</p>
      <h1 id="page-title">Put your product in front of .NET developers</h1>
      <p className="lead">{site.brand} publishes {site.newsletter.title} and runs the .NET Developers page on LinkedIn. We offer a small number of labeled sponsor slots for tools and services that C# and .NET developers can use at work.</p>
      <div className="button-row">
        {contact && <a className="button" href={mail('Sponsorship enquiry')}>Ask for rates and dates<ArrowRight size={18} aria-hidden="true" /></a>}
        <a className="button button-secondary" href="#slots">See the slots</a>
      </div>
    </section>

    <section className="content-section" aria-labelledby="audience-title">
      <div className="section-heading"><h2 id="audience-title">Audience</h2><p>As of {mediaKit.asOfLabel}</p></div>
      <StatGrid stats={mediaKit.audience} />
    </section>

    <section id="slots" className="content-section" aria-labelledby="slots-title">
      <div className="section-heading"><h2 id="slots-title">Sponsor slots</h2><p>Limited so each sponsor stands out</p></div>
      <ul className="slot-grid">
        {mediaKit.slots.map(slot => <li key={slot.id} className={slot.featured ? 'slot-card slot-featured' : 'slot-card'}>
          <p className="kicker">{slot.availability}</p>
          <h3>{slot.title}</h3>
          <p className="slot-summary">{slot.summary}</p>
          <ul className="slot-includes">
            {slot.includes.map(item => <li key={item}><Check size={17} aria-hidden="true" /><span>{item}</span></li>)}
          </ul>
          <dl className="slot-reach">
            {slot.reach.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
          </dl>
          {contact && <a className={slot.featured ? 'button' : 'button button-secondary'} href={mail(slot.subject)}>{slot.action}</a>}
        </li>)}
      </ul>
      <p className="page-note">{mediaKit.reachNote}</p>
      <p className="page-note">{mediaKit.addOn}</p>
    </section>

    <section className="content-section" aria-labelledby="year-title">
      <div className="section-heading"><h2 id="year-title">The past year in results</h2><p>{mediaKit.yearLabel}</p></div>
      <StatGrid stats={mediaKit.year} className="stat-grid stat-grid-year" />
    </section>

    <section className="content-section" aria-labelledby="who-title">
      <div className="section-heading"><h2 id="who-title">Who you reach</h2><p>{mediaKit.demographicsSource}</p></div>
      <dl className="fact-list">
        {mediaKit.demographics.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
      </dl>
    </section>

    <section className="content-section" aria-labelledby="steps-title">
      <div className="section-heading"><h2 id="steps-title">How it works</h2></div>
      <ol className="sponsor-steps">
        {mediaKit.steps.map((step, i) => <li key={step.title} className="offer-card">
          <span className="step-number" aria-hidden="true">{i + 1}</span>
          <h3>{step.title}</h3>
          <p>{step.description}</p>
        </li>)}
      </ol>
    </section>

    <section className="content-section prose" aria-labelledby="standards-title">
      <h2 id="standards-title">What we accept</h2>
      <ul>{mediaKit.standards.map(item => <li key={item}>{item}</li>)}</ul>
      <p>The full <Link href="/about/#editorial">editorial and sponsorship policy</Link> is on the About page.</p>
    </section>

    {contact && <section className="sponsor-cta" aria-labelledby="cta-title">
      <div>
        <h2 id="cta-title">Plan a placement</h2>
        <p>Tell us about your product and preferred dates. Write to <a href={contact}>{contact.replace(/^mailto:/, '')}</a>.</p>
      </div>
      <a className="button" href={mail('Sponsorship enquiry')}>Ask for rates and dates<ArrowRight size={18} aria-hidden="true" /></a>
    </section>}

    <ul className="page-note-list">{mediaKit.notes.map(note => <li key={note}>{note}</li>)}</ul>
    </div>
  </SiteChrome>;
}
