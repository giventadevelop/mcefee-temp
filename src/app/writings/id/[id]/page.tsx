import Link from 'next/link';
import { notFound } from 'next/navigation';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { ProfileWritingDetailView } from '@/components/profile/ProfileWritingViews';
import { fetchProfileWritingByIdServer } from '@/lib/profileSiteServer';

interface WritingIdPageProps {
  params: Promise<{ id: string }>;
}

export default async function WritingIdPage({ params }: WritingIdPageProps) {
  const { id } = await params;
  const numericId = Number(id);
  if (!numericId || Number.isNaN(numericId)) {
    notFound();
  }
  const writing = await fetchProfileWritingByIdServer(numericId);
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
