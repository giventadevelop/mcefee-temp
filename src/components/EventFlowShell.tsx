import type { ReactNode } from 'react';
import Image from 'next/image';
import { PUBLIC_RIBBON_IMAGE } from '@/lib/publicRibbonImage';

/**
 * Wraps the ticket, checkout, registration and donation pages under /events/[id]/*
 * in the same ribbon as /events and the other inner pages. `.mh-flow-page` re-skins
 * the page body with the home-page design tokens (see src/styles/public-flow.css).
 */
export default function EventFlowShell({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <div className="mh-flow-page">
      <section className="mh-events-hero" aria-label={title}>
        <figure className="mh-events-hero-media mh-grayscale">
          <Image src={PUBLIC_RIBBON_IMAGE} alt="" fill priority sizes="100vw" style={{ objectFit: 'cover' }} />
        </figure>
        <div className="mh-events-hero-scrim" aria-hidden="true" />
        <div className="mh-events-hero-content">
          <div className="mh-events-hero-kicker">
            <span className="mh-dot" aria-hidden="true" />
            <span>{kicker ?? 'MCEFEE events'}</span>
          </div>
          <h1>{title}</h1>
        </div>
      </section>
      {children}
    </div>
  );
}
