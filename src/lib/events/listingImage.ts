import type { EventWithMedia } from '@/types';
import { isAwsPresignedQueryUrl } from '@/lib/officialDocumentDownload';
import {
  getHeroSliderImageUrl,
  normalizeEventMediasResponse,
  type HeroMediaRow,
} from '@/lib/hero/heroSliderMedia';

/**
 * Listing card image for an event: the event's homepage hero image, otherwise its
 * hero image. Used by the events page, the home page upcoming events section and
 * the server-rendered first HTML, so every listing shows the same picture.
 */

/**
 * First usable image URL in an event-medias response. A plain (unsigned) file URL
 * is preferred because it never expires, so it is safe to keep in the listing
 * cache; otherwise an unexpired signed URL is used.
 */
export function pickListingImageUrl(data: unknown): string | undefined {
  for (const media of normalizeEventMediasResponse(data) as HeroMediaRow[]) {
    const fileUrl = (media.fileUrl || media.file_url || '').trim();
    if (fileUrl && !isAwsPresignedQueryUrl(fileUrl)) return fileUrl;
    const url = getHeroSliderImageUrl(media);
    if (url) return url;
  }
  return undefined;
}

export function listingMediaQuery(
  eventId: number | string,
  flag: 'isHomePageHeroImage' | 'isHeroImage',
  tenantId?: string
): string {
  const params = new URLSearchParams();
  if (tenantId) params.set('tenantId.equals', tenantId);
  params.set('eventId.equals', String(eventId));
  params.set(`${flag}.equals`, 'true');
  return params.toString();
}

const RETRY_DELAY_MS = 700;

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

/** GET event-medias through the proxy; one retry for network errors and 5xx/429. Throws on failure. */
async function fetchMediaJson(query: string, signal?: AbortSignal): Promise<unknown> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) await wait(RETRY_DELAY_MS, signal);
    try {
      const res = await fetch(`/api/proxy/event-medias?${query}`, { cache: 'no-store', signal });
      if (res.ok) return await res.json();
      lastError = new Error(`event-medias returned ${res.status}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError ?? new Error('event-medias request failed');
}

/**
 * Listing image URL for one event, or undefined when the event really has no
 * hero image. Throws when the API could not be reached, so callers can keep the
 * image they already show instead of swapping in the placeholder.
 * Both lookups run in parallel instead of one after the other.
 */
export async function fetchEventListingImageUrl(
  eventId: number | string,
  options: { tenantId?: string; signal?: AbortSignal } = {}
): Promise<string | undefined> {
  const { tenantId, signal } = options;
  const [homepageHero, hero] = await Promise.allSettled([
    fetchMediaJson(listingMediaQuery(eventId, 'isHomePageHeroImage', tenantId), signal),
    fetchMediaJson(listingMediaQuery(eventId, 'isHeroImage', tenantId), signal),
  ]);

  if (homepageHero.status === 'fulfilled') {
    const url = pickListingImageUrl(homepageHero.value);
    if (url) return url;
  } else {
    // Cannot tell whether a homepage hero image exists, so do not settle for the plain hero image.
    throw homepageHero.reason;
  }

  if (hero.status === 'fulfilled') return pickListingImageUrl(hero.value);
  throw hero.reason;
}

/**
 * Add `thumbnailUrl` to each event. When an event's lookup fails, keep the image
 * it already had (from the server HTML, the cache or the previous load).
 * `complete` is false when any lookup failed, so callers should not cache the result.
 */
export async function attachListingImages<T extends EventWithMedia>(
  events: T[],
  options: { previous?: EventWithMedia[]; tenantId?: string; signal?: AbortSignal } = {}
): Promise<{ events: T[]; complete: boolean }> {
  const { previous = [], tenantId, signal } = options;
  const previousById = new Map<string, string>();
  for (const event of previous) {
    if (event?.id != null && event.thumbnailUrl) previousById.set(String(event.id), event.thumbnailUrl);
  }

  let complete = true;
  const withImages = await Promise.all(
    events.map(async (event) => {
      if (event?.id == null) return event;
      try {
        const thumbnailUrl = await fetchEventListingImageUrl(event.id, { tenantId, signal });
        return { ...event, thumbnailUrl };
      } catch (error) {
        if (signal?.aborted) throw error;
        complete = false;
        return {
          ...event,
          thumbnailUrl: event.thumbnailUrl || previousById.get(String(event.id)),
        };
      }
    })
  );
  return { events: withImages, complete };
}
