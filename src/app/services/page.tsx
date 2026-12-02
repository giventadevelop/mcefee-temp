import Link from 'next/link';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { ProfileServiceCard } from '@/components/profile/ProfileServiceCard';
import {
  fetchActiveProfileServicesServer,
  fetchPublishedPublicProfileForPagesServer,
} from '@/lib/profileSiteServer';

export default async function ServicesListPage() {
  const [services, profile] = await Promise.all([
    fetchActiveProfileServicesServer(),
    fetchPublishedPublicProfileForPagesServer(),
  ]);

  return (
    <ModernistSubpage
      kicker="Services"
      title="Services"
      lede="Professional services offered on this site, such as tax consulting and financial consulting."
    >
      <div className="max-w-6xl">

          {services.length === 0 ? (
            <p className="font-body text-muted-foreground">No services listed yet.</p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service) => (
                <li key={service.id ?? service.slug ?? service.title}>
                  <ProfileServiceCard service={service} bookingUrl={profile?.bookingUrl} plain />
                </li>
              ))}
            </ul>
          )}

          <p className="mt-10">
            <Link href="/" className="text-primary font-semibold hover:underline">
              ← Back to home
            </Link>
          </p>
      </div>
    </ModernistSubpage>
  );
}
