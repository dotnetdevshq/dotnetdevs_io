import Link from 'next/link';
import Image from 'next/image';
import { Menu } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { ThemeToggle } from './ThemeToggle';
import { CookieSettingsButton } from './CookieConsent';
import { site, socialLinks, isDesignPreview, validDestination, externalProps } from '@/lib/site';

export const navigation = [
  { href: '/newsletter/', label: 'Newsletter' },
  { href: '/links/', label: 'Library' },
  { href: '/guides/', label: 'Guides' },
  { href: '/playbook/', label: 'Playbook' },
  { href: '/articles/', label: 'Articles' },
] as const;

export const legal = [
  { href: '/about/', label: 'About' },
  { href: '/sponsor/', label: 'Sponsor us' },
  { href: '/privacy/', label: 'Privacy and cookies' },
  { href: '/terms/', label: 'Terms of use' },
] as const;

type Section = (typeof navigation)[number]['href'] | '/sponsor/' | '/about/' | '/privacy/' | '/terms/' | 'home';

function NavLinks({ current }: { current: Section }) {
  return <>
    {navigation.map(item => <Link key={item.href} href={item.href} aria-current={current === item.href ? 'page' : undefined}>{item.label}</Link>)}
    <Link className="nav-sponsor" href="/sponsor/" aria-current={current === '/sponsor/' ? 'page' : undefined}>Sponsor</Link>
  </>;
}

// Shown above the footer everywhere except the sponsor page itself and the legal pages.
const withoutSponsorStrip: Section[] = ['/sponsor/', '/privacy/', '/terms/'];

function SponsorStrip() {
  return <aside className="container" aria-label="Sponsorship">
    <div className="sponsor-strip">
      <p><strong>Make something for .NET developers?</strong> Sponsor {site.newsletter.title} or a post on our LinkedIn page.</p>
      <Link className="button button-small button-secondary" href="/sponsor/">See sponsor slots</Link>
    </div>
  </aside>;
}

// `immersive` leaves out the header, for a page that fills the screen and brings its own way home.
export function SiteChrome({ current, immersive = false, children }: { current: Section; immersive?: boolean; children: React.ReactNode }) {
  return <div className="site">
    <a className="skip-link" href="#main">Skip to content</a>
    {isDesignPreview && <aside className="preview-notice"><strong>Local design preview</strong><span>Unconfigured channels are non-clickable samples. They are omitted from the production build.</span></aside>}
    {!immersive && <header className="site-header">
      <div className="container header-row">
        <Link href="/" className="wordmark" aria-label={`${site.brand} home`}>
          <LogoMark size={40} />
          <span>{site.brand}</span>
        </Link>
        <nav className="site-nav" aria-label="Main"><NavLinks current={current} /></nav>
        <div className="header-actions">
          <ThemeToggle />
          <a className="button button-small" href={site.newsletter.subscribeUrl} {...externalProps(site.newsletter.subscribeUrl)}>Subscribe</a>
          {/* A details element keeps the phone menu working without JavaScript. */}
          <details className="mobile-menu">
            <summary aria-label="Menu"><Menu size={20} aria-hidden="true" /></summary>
            <nav aria-label="Main">
              <NavLinks current={current} />
              <span className="menu-theme"><span>Theme</span><ThemeToggle /></span>
            </nav>
          </details>
        </div>
      </div>
    </header>}
    <main id="main" tabIndex={-1}>{children}</main>
    {!withoutSponsorStrip.includes(current) && <SponsorStrip />}
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link href="/" className="wordmark" aria-label={`${site.brand} home`}>
            <LogoMark size={36} />
            <span>{site.brand}</span>
          </Link>
          <p>{site.tagline}</p>
          {validDestination(site.contact.url, true) && <a className="footer-contact" href={site.contact.url!}>{site.contact.url!.replace(/^mailto:/, '')}</a>}
        </div>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explore</h2>
          <ul>{navigation.map(item => <li key={item.href}><Link href={item.href} aria-current={current === item.href ? 'page' : undefined}>{item.label}</Link></li>)}</ul>
        </nav>
        <nav aria-labelledby="footer-about">
          <h2 id="footer-about">About and legal</h2>
          <ul>
            {legal.map(item => <li key={item.href}><Link href={item.href} aria-current={current === item.href ? 'page' : undefined}>{item.label}</Link></li>)}
            <li><CookieSettingsButton /></li>
          </ul>
        </nav>
        {socialLinks.length > 0 && <div>
          <h2>Follow</h2>
          <ul className="footer-social">
            {socialLinks.map(link => <li key={link.id}><a href={link.url!} aria-label={link.label} title={link.label} {...externalProps(link.url!)}><Image src={`/icons/${link.id}.svg`} width={18} height={18} alt="" unoptimized /></a></li>)}
          </ul>
        </div>}
      </div>
      <div className="footer-bottom">
        <div className="container">
          <p>© {new Date().getFullYear()} {site.brand}. Every link credits its original author.</p>
          <a className="button button-small" href={site.newsletter.subscribeUrl} {...externalProps(site.newsletter.subscribeUrl)}>Subscribe to {site.newsletter.title}</a>
        </div>
      </div>
    </footer>
  </div>;
}
