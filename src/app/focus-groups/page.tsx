import Image from 'next/image';
import { FocusGroupsList } from '@adwiise/site-features/focus-groups';
import SiteFeaturesUI from '@/components/site-features/SiteFeaturesUI';
import { sfBackend } from '@/lib/site-features/backend';
import '@adwiise/site-features/styles.css';
import '@/styles/site-features-theme.css';
import FocusGroupsPageBackground from './FocusGroupsPageBackground';
import { PUBLIC_RIBBON_IMAGE } from '@/lib/publicRibbonImage';

export const dynamic = 'force-dynamic';

export default async function FocusGroupsPage() {
  // Data, search and paging: @adwiise/site-features/focus-groups
  return (
    <>
      <FocusGroupsPageBackground />
      <main className="mh-events-page modernist-home mh-focus-groups-page">
        <section className="mh-events-hero" aria-label="Focus Groups">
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
              <span>Community circles</span>
            </div>
            <h1>Focus Groups</h1>
            <p className="mh-events-hero-lede">
              Explore our specialized groups and their upcoming activities.
            </p>
          </div>
        </section>

        <div className="mh-events-body">
          <SiteFeaturesUI><FocusGroupsList backend={sfBackend} /></SiteFeaturesUI>
        </div>
      </main>
    </>
  );
}
