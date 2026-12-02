import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { fetchProfileMediaAssetByIdServer } from '@/lib/profileSiteServer';

interface DownloadDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function DownloadDetailPage({ params }: DownloadDetailPageProps) {
  const { id } = await params;
  const numericId = Number(id);
  if (!numericId || Number.isNaN(numericId)) {
    notFound();
  }
  const asset = await fetchProfileMediaAssetByIdServer(numericId);
  if (!asset || asset.isDownloadable === false) {
    notFound();
  }

  return (
    <ModernistSubpage
      kicker="Downloads"
      title={asset.title}
      lede={asset.fileType || 'Download this file.'}
    >
      <div className="max-w-3xl">
          <Link href="/downloads" className="text-sm font-semibold hover:underline">
            ← Back to downloads
          </Link>

          {asset.coverImageUrl && (
            <div className="relative w-full h-48 sm:h-64 rounded-lg overflow-hidden mt-8 mb-8">
              <Image src={asset.coverImageUrl} alt="" fill className="object-cover" priority unoptimized />
            </div>
          )}

          {asset.fileType && (
            <p className="text-sm uppercase tracking-wide text-muted-foreground mb-6">{asset.fileType}</p>
          )}
          {asset.description && (
            <div className="font-body text-lg text-muted-foreground whitespace-pre-wrap leading-relaxed mb-8">
              {asset.description}
            </div>
          )}

          <a
            href={asset.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mh-btn mh-btn-primary"
          >
            Download file
          </a>
      </div>
    </ModernistSubpage>
  );
}
