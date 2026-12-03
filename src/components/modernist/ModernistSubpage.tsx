import Image from 'next/image';
import type { ReactNode } from 'react';
import { PUBLIC_RIBBON_IMAGE } from '@/lib/publicRibbonImage';

type ModernistSubpageProps = {
  title: string;
  kicker: string;
  lede?: string;
  ariaLabel?: string;
  children: ReactNode;
};

/** Events-page shell: shared ribbon plus body. Used by public pages that were still on the glass layout. */
export default function ModernistSubpage({
  title,
  kicker,
  lede,
  ariaLabel,
  children,
}: ModernistSubpageProps) {
  return (
    <main className="mh-events-page modernist-home">
      <section className="mh-events-hero" aria-label={ariaLabel || title}>
        <figure className="mh-events-hero-media mh-grayscale">
          <Image
            src={PUBLIC_RIBBON_IMAGE}
            alt=""
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover' }}
          />
        </figure>
        <div className="mh-events-hero-scrim" aria-hidden="true" />
        <div className="mh-events-hero-content">
          <div className="mh-events-hero-kicker">
            <span className="mh-dot" aria-hidden="true" />
            <span>{kicker}</span>
          </div>
          <h1>{title}</h1>
          {lede ? <p className="mh-events-hero-lede">{lede}</p> : null}
        </div>
      </section>
      <div className="mh-events-body">{children}</div>
    </main>
  );
}
