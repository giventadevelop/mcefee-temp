import type { EventWithMedia } from '@/types';
import { isAwsPresignedQueryUrl } from '@/lib/officialDocumentDownload';
import {
  getHeroSliderImageUrl,
  normalizeEventMediasResponse,
  type HeroMediaRow,
} from '@/lib/hero/heroSliderMedia';
import { mediaImageUrl } from '@/lib/homepage/featuredEvents';

/**
 * Listing card image for an event. Preference matches Featured Events:
 * homepage hero → featured → hero → flyer → any media.
 * Used by the events page, the home page upcoming events section and
 * the server-rendered first HTML, so every listing shows the same picture.
 */

export type ListingImageFlag =
  | 'isHomePageHeroImage'
  | 'isFeaturedEventImage'
  | 'isHeroImage'
  | 'eventFlyer';

/**
 * First usable image URL in an event-medias response. Prefer mediaImageUrl
 * (presign-aware), then a plain unsigned file URL, then hero-slider URL helpers.
 */
export function pickListingImageUrl(data: unknown): string | undefined {
  for (const media of normalizeEventMediasResponse(data) as HeroMediaRow[]) {
    const fromMediaImageUrl = mediaImageUrl(media);
    if (fromMediaImageUrl) return fromMediaImageUrl;

    const fileUrl = (media.fileUrl || media.file_url || '').trim();
    if (fileUrl && !isAwsPresignedQueryUrl(fileUrl)) return fileUrl;
    const url = getHeroSliderImageUrl(media);
    if (url) return url;
  }
  return undefined;
}

/**
 * Build event-medias query for a listing image flag.
 * Do not pass tenantId for `/api/proxy/event-medias` — the proxy injects it.
 * Optional tenantId remains for rare direct-backend callers.
 */
export function listingMediaQuery(
  eventId: number | string,
  flag: ListingImageFlag,
  tenantId?: string
): string {
  const params = new URLSearchParams();
  if (tenantId) params.set('tenantId.equals', tenantId);
  params.set('eventId.equals', String(eventId));
  params.set(`${flag}.equals`, 'true');
  params.set('size', '5');
  return params.toString();
}

const LISTING_IMAGE_FLAGS: ListingImageFlag[] = [
  'isHomePageHeroImage',
  'isFeaturedEventImage',
  'isHeroImage',
  'eventFlyer',
];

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
 * displayable media. Throws when every lookup failed to reach the API, so
 * callers can keep the image they already show instead of swapping in the placeholder.
 * Preference: homepage hero → featured → hero → flyer → any.
 * Proxy injects tenant — do not pass tenantId.equals.
 */
export async function fetchEventListingImageUrl(
  eventId: number | string,
  options: { tenantId?: string; signal?: AbortSignal } = {}
): Promise<string | undefined> {
  const { signal } = options;
  let lastNetworkError: unknown = null;

  for (const flag of LISTING_IMAGE_FLAGS) {
    try {
      // Intentionally omit tenantId — proxy injects it
      const data = await fetchMediaJson(listingMediaQuery(eventId, flag), signal);
      const url = pickListingImageUrl(data);
      if (url) return url;
    } catch (error) {
      if (signal?.aborted) throw error;
      lastNetworkError = error;
    }
  }

  try {
    const data = await fetchMediaJson(`eventId.equals=${eventId}&size=20`, signal);
    const url = pickListingImageUrl(data);
    if (url) return url;
  } catch (error) {
    if (signal?.aborted) throw error;
    lastNetworkError = error;
  }

  if (lastNetworkError) throw lastNetworkError;
  return undefined;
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
  const { previous = [], signal } = options;
  const previousById = new Map<string, string>();
  for (const event of previous) {
    if (event?.id != null && event.thumbnailUrl) previousById.set(String(event.id), event.thumbnailUrl);
  }

  let complete = true;
  const withImages = await Promise.all(
    events.map(async (event) => {
      if (event?.id == null) return event;
      try {
        const thumbnailUrl = await fetchEventListingImageUrl(event.id, { signal });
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
