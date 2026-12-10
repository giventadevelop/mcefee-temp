import { getApiBaseUrl, getTenantId } from '@/lib/env';
import { fetchWithJwtRetry } from '@/lib/proxyHandler';
import { logServerFetchFailure } from '@/lib/logServerFetchFailure';
import { normalizeEventDetailsList } from '@/lib/homepage/homepageApiNormalize';
import { listingMediaQuery, pickListingImageUrl } from '@/lib/events/listingImage';
import { parseExecutiveCommitteeTeamMembersResponse } from '@/lib/parseExecutiveCommitteeTeamMembersResponse';
import type { EventSponsorsDTO, EventWithMedia, ExecutiveCommitteeTeamMemberDTO } from '@/types';
import { todayInTimezone } from '@adwiise/site-features/events';

export type HomepageListing = {
  events: EventWithMedia[];
  isUpcoming: boolean;
};

/** Site-local today (shared rule from @adwiise/site-features/events). */
function todayIsoDate(): string {
  return todayInTimezone();
}

function parseSponsorList(data: unknown): EventSponsorsDTO[] {
  if (Array.isArray(data)) return data as EventSponsorsDTO[];
  if (data && typeof data === 'object' && Array.isArray((data as { content?: unknown }).content)) {
    return (data as { content: EventSponsorsDTO[] }).content;
  }
  return [];
}

async function fetchMediaImageUrl(query: string): Promise<string | undefined> {
  const res = await fetchWithJwtRetry(`${getApiBaseUrl()}/api/event-medias?${query}`, {
    cache: 'no-store',
  });
  if (!res.ok) return undefined;
  return pickListingImageUrl(await res.json());
}

/**
 * Same preference as browser listingImage: homepage hero → featured → hero → flyer → any.
 * Direct backend calls need tenantId.equals (not via /api/proxy).
 */
async function withListingThumbnails(events: EventWithMedia[]): Promise<EventWithMedia[]> {
  const tenantId = getTenantId();
  const flags = [
    'isHomePageHeroImage',
    'isFeaturedEventImage',
    'isHeroImage',
    'eventFlyer',
  ] as const;
  return Promise.all(
    events.map(async (event) => {
      if (event.thumbnailUrl || event.id == null) return event;
      try {
        for (const flag of flags) {
          const url = await fetchMediaImageUrl(listingMediaQuery(event.id, flag, tenantId));
          if (url) return { ...event, thumbnailUrl: url };
        }
        const anyUrl = await fetchMediaImageUrl(
          `tenantId.equals=${encodeURIComponent(tenantId)}&eventId.equals=${event.id}&size=20`
        );
        return { ...event, thumbnailUrl: anyUrl };
      } catch {
        return event;
      }
    })
  );
}

async function fetchEventPage(params: URLSearchParams): Promise<EventWithMedia[]> {
  const res = await fetchWithJwtRetry(
    `${getApiBaseUrl()}/api/event-details?${params.toString()}`,
    { cache: 'no-store' }
  );
  if (!res.ok) return [];
  return normalizeEventDetailsList(await res.json()).map((event) => ({
    ...event,
    startTime: event.startTime || '',
    endTime: event.endTime || '',
  }));
}

/**
 * Events still running or not yet started, otherwise the most recent past events.
 * Included in the first HTML response so a crawler sees the published calendar.
 */
export async function fetchHomepageListingEventsServer(): Promise<HomepageListing> {
  try {
    const tenantId = getTenantId();
    const today = todayIsoDate();
    const current = await fetchEventPage(
      new URLSearchParams({
        'tenantId.equals': tenantId,
        sort: 'startDate,asc',
        page: '0',
        size: '6',
        'endDate.greaterThanOrEqual': today,
        'isActive.equals': 'true',
      })
    );
    if (current.length > 0) {
      return { events: await withListingThumbnails(current), isUpcoming: true };
    }

    const past = await fetchEventPage(
      new URLSearchParams({
        'tenantId.equals': tenantId,
        sort: 'startDate,desc',
        page: '0',
        size: '6',
        'endDate.lessThan': today,
        'isActive.equals': 'true',
      })
    );
    return { events: await withListingThumbnails(past), isUpcoming: false };
  } catch (error) {
    logServerFetchFailure('fetchHomepageListingEventsServer', error);
    return { events: [], isUpcoming: true };
  }
}

/**
 * First page of events that are still running or have not started, with each
 * card's image, so the events page shows the real posters in the first HTML.
 */
export async function fetchEventsListPageServer(): Promise<EventWithMedia[]> {
  try {
    const tenantId = getTenantId();
    const events = await fetchEventPage(
      new URLSearchParams({
        'tenantId.equals': tenantId,
        sort: 'startDate,asc',
        page: '0',
        size: '20',
        'endDate.greaterThanOrEqual': todayIsoDate(),
        'isActive.equals': 'true',
      })
    );
    return await withListingThumbnails(events);
  } catch (error) {
    logServerFetchFailure('fetchEventsListPageServer', error);
    return [];
  }
}

export async function fetchHomepageTeamServer(): Promise<ExecutiveCommitteeTeamMemberDTO[]> {
  try {
    const params = new URLSearchParams({
      'isActive.equals': 'true',
      sort: 'priorityOrder,asc',
      size: '6',
      'tenantId.equals': getTenantId(),
    });
    const res = await fetchWithJwtRetry(
      `${getApiBaseUrl()}/api/executive-committee-team-members?${params.toString()}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    return parseExecutiveCommitteeTeamMembersResponse(await res.json()).slice(0, 6);
  } catch (error) {
    logServerFetchFailure('fetchHomepageTeamServer', error);
    return [];
  }
}

export async function fetchHomepageSponsorsServer(): Promise<EventSponsorsDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      'isActive.equals': 'true',
      sort: 'priorityRanking,asc',
      size: '8',
    });
    const res = await fetchWithJwtRetry(
      `${getApiBaseUrl()}/api/event-sponsors?${params.toString()}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    return parseSponsorList(await res.json()).slice(0, 8);
  } catch (error) {
    logServerFetchFailure('fetchHomepageSponsorsServer', error);
    return [];
  }
}
