import Link from 'next/link';
import { notFound } from 'next/navigation';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { ProfileWritingDetailView } from '@/components/profile/ProfileWritingViews';
import { fetchProfileWritingBySlugServer } from '@/lib/profileSiteServer';

interface WritingSlugPageProps {
  params: Promise<{ slug: string }>;
}

export default async function WritingSlugPage({ params }: WritingSlugPageProps) {
  const { slug } = await params;
  const writing = await fetchProfileWritingBySlugServer(decodeURIComponent(slug));
  if (!writing) {
    notFound();
  }

  return (
    <ModernistSubpage
      kicker="News"
      title={writing.title}
      lede="Published writing."
    >
      <div className="max-w-4xl mb-8">
        <Link href="/news" className="text-sm font-semibold hover:underline">
          ← Back to news
        </Link>
      </div>
      <ProfileWritingDetailView writing={writing} hideTitle />
    </ModernistSubpage>
  );
}
