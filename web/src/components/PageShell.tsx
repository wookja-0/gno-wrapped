'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useCopy } from './useLocale';
import { useHydrated } from './useReducedMotion';
import { Footer, Nav, Backdrop } from './web';

/** The frame of a plain page (ground, top bar, footer) for server-rendered content. */
export function PageShell({ children, className = 'gw-main gw-personas' }: { children: ReactNode; className?: string }) {
  const hydrated = useHydrated();
  return (
    <div className="gw-page" data-hydrated={hydrated || undefined}>
      <Backdrop />
      <Nav />
      <main className={className}>{children}</main>
      <Footer />
    </div>
  );
}

export function PersonasUnavailable() {
  const c = useCopy();
  return <p className="gw-lede">{c.personasUnavailable}</p>;
}

/** A link that leads nowhere: say so, and offer the way home. */
export function NotFound() {
  const c = useCopy();
  return (
    <PageShell className="gw-main gw-empty">
      <h1 className="gw-h1">{c.notFoundTitle}</h1>
      <p className="gw-lede">{c.notFoundText}</p>
      <Link className="gw-btn gw-btn-primary gw-btn-lg" href="/">{c.notFoundHome}</Link>
    </PageShell>
  );
}
