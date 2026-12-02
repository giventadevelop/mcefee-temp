import Link from 'next/link';
import { notFound } from 'next/navigation';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { ProfileServiceCard } from '@/components/profile/ProfileServiceCard';
import {
  fetchProfileServiceBySlugServer,
  fetchPublishedPublicProfileForPagesServer,
} from '@/lib/profileSiteServer';

interface ServiceSlugPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ServiceSlugPage({ params }: ServiceSlugPageProps) {
  const { slug } = await params;
  const [service, profile] = await Promise.all([
    fetchProfileServiceBySlugServer(decodeURIComponent(slug)),
    fetchPublishedPublicProfileForPagesServer(),
  ]);
  if (!service) {
    notFound();
  }

  return (
    <ModernistSubpage
      kicker="Services"
      title={service.title}
      lede="Service details."
    >
      <div className="max-w-3xl">
        <Link href="/services" className="text-sm font-semibold hover:underline">
          ← Back to services
        </Link>
        <div className="mt-8">
          <ProfileServiceCard service={service} bookingUrl={profile?.bookingUrl} variant="detail" plain />
        </div>
      </div>
    </ModernistSubpage>
  );
}
