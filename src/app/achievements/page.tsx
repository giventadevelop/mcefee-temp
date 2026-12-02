import Link from 'next/link';
import Image from 'next/image';
import ModernistSubpage from '@/components/modernist/ModernistSubpage';
import { fetchProfileAchievementsServer } from '@/lib/profileSiteServer';
import { formatProfileDate } from '@/lib/profileSitePaths';

export default async function AchievementsListPage() {
  const items = await fetchProfileAchievementsServer();

  return (
    <ModernistSubpage
      kicker="Achievements"
      title="Achievements"
      lede="Awards, honors, speaking, and education milestones."
    >
      <div className="max-w-4xl">

          {items.length === 0 ? (
            <p className="font-body text-muted-foreground">No achievements listed yet.</p>
          ) : (
            <ul className="space-y-6">
              {items.map((a) => (
                <li key={a.id ?? a.title} className="rounded-lg border border-neutral-200 bg-white p-6 border-l-4 border-neutral-800">
                  <div className="flex flex-col sm:flex-row gap-4 justify-between items-start">
                    {a.imageUrl && (
                      <div className="relative w-full sm:w-28 h-28 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                        <Image src={a.imageUrl} alt="" fill className="object-cover" unoptimized />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h2 className="font-heading font-semibold text-lg">{a.title}</h2>
                          {a.issuer && <p className="text-sm text-muted-foreground">{a.issuer}</p>}
                          {a.category && (
                            <p className="font-caption text-xs text-primary mt-1">{a.category}</p>
                          )}
                        </div>
                        {a.achievementDate && (
                          <span className="text-sm font-caption text-primary whitespace-nowrap">
                            {formatProfileDate(a.achievementDate)}
                          </span>
                        )}
                      </div>
                      {a.description && (
                        <p className="font-body text-sm mt-2 text-muted-foreground">{a.description}</p>
                      )}
                      {a.url?.trim() && (
                        <a
                          href={a.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary font-semibold mt-2 inline-block hover:underline"
                        >
                          Learn more →
                        </a>
                      )}
                    </div>
                  </div>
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
