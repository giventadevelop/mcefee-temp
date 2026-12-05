import { SponsorsList } from '@adwiise/site-features/sponsors';
import SiteFeaturesUI from '@/components/site-features/SiteFeaturesUI';
import { sfBackend } from '@/lib/site-features/backend';
import '@adwiise/site-features/styles.css';
import '@/styles/site-features-theme.css';
import Image from 'next/image';
import { PUBLIC_RIBBON_IMAGE } from '@/lib/publicRibbonImage';

export const dynamic = 'force-dynamic';

/** /sponsors: data, search and paging come from @adwiise/site-features/sponsors. */
export default function SponsorsPage() {
  return (
    <main className="mh-events-page modernist-home mh-sponsors-page">
      <section className="mh-events-hero" aria-label="Sponsors">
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
            <span>MCEFEE partners</span>
          </div>
          <h1>Our Sponsors</h1>
          <p className="mh-events-hero-lede">
            Meet the organizations that support our community initiatives.
          </p>
        </div>
      </section>

      <div className="mh-events-body">
        <div className="mh-events-toolbar">
          <div className="mh-events-head">
            <h2>Community Partners</h2>
          </div>
          <p className="mh-events-hint">
            Grateful for the sponsors who make our events and community programs
            possible.
          </p>
        </div>
        <SiteFeaturesUI><SponsorsList backend={sfBackend} /></SiteFeaturesUI>
      </div>
    </main>
  );
}
