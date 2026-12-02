import Link from 'next/link';
import Image from 'next/image';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { fetchPublishedProfileWritingsServer } from '@/lib/profileSiteServer';
import { getProfileWritingDetailPath, formatProfileDate } from '@/lib/profileSitePaths';

export default async function NewsListPage() {
  const writings = await fetchPublishedProfileWritingsServer();
  const articles = writings.filter((w) => w.writingType !== 'EXTERNAL_LINK');

  return (
    <ModernistSubpage
      kicker="News"
      title="News"
      lede="Published writings and perspectives for this site."
    >
      <div className="max-w-4xl">

          {articles.length === 0 ? (
            <p className="font-body text-muted-foreground">No published articles yet.</p>
          ) : (
            <ul className="space-y-6">
              {articles.map((writing) => {
                const href = getProfileWritingDetailPath(writing);
                const dateLabel = formatProfileDate(writing.publishedAt);
                return (
                  <li
                    key={writing.id ?? writing.slug}
                    className="rounded-lg border border-neutral-200 bg-white p-5 flex flex-col sm:flex-row gap-5"
                  >
                    {writing.featuredImageUrl && (
                      <div className="relative w-full sm:w-40 h-32 flex-shrink-0 rounded-sacred overflow-hidden">
                        <Image
                          src={writing.featuredImageUrl}
                          alt=""
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {dateLabel && (
                        <p className="font-caption text-xs uppercase tracking-wide text-muted-foreground mb-1">
                          {dateLabel}
                        </p>
                      )}
                      <h2 className="font-heading text-xl font-semibold text-foreground mb-2">
                        {href ? (
                          <Link href={href} className="hover:text-primary reverent-transition">
                            {writing.title}
                          </Link>
                        ) : (
                          writing.title
                        )}
                      </h2>
                      {writing.excerpt && (
                        <p className="font-body text-muted-foreground text-sm line-clamp-3 mb-3">
                          {writing.excerpt}
                        </p>
                      )}
                      {href && (
                        <Link href={href} className="text-sm text-primary font-semibold hover:underline">
                          Read more →
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
      </div>
    </ModernistSubpage>
  );
}
