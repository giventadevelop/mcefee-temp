import { getApiBaseUrl, getTenantId } from '@/lib/env';
import { fetchWithJwtRetry } from '@/lib/proxyHandler';
import { logServerFetchFailure } from '@/lib/logServerFetchFailure';
import {
  normalizeEventDetailsList,
  normalizeEventMediasList,
} from '@/lib/homepage/homepageApiNormalize';
import { parseExecutiveCommitteeTeamMembersResponse } from '@/lib/parseExecutiveCommitteeTeamMembersResponse';
import type { EventSponsorsDTO, EventWithMedia, ExecutiveCommitteeTeamMemberDTO } from '@/types';

export type HomepageListing = {
  events: EventWithMedia[];
  isUpcoming: boolean;
};

function todayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

function parseSponsorList(data: unknown): EventSponsorsDTO[] {
  if (Array.isArray(data)) return data as EventSponsorsDTO[];
  if (data && typeof data === 'object' && Array.isArray((data as { content?: unknown }).content)) {
    return (data as { content: EventSponsorsDTO[] }).content;
  }
  return [];
}

async function fetchMediaFileUrl(query: string): Promise<string | undefined> {
  const res = await fetchWithJwtRetry(`${getApiBaseUrl()}/api/event-medias?${query}`, {
    cache: 'no-store',
  });
  if (!res.ok) return undefined;
  return normalizeEventMediasList(await res.json())[0]?.fileUrl || undefined;
}

/**
 * Same image the browser picks for a listing card (homepage hero image, then hero image).
 * Done on the server so the first HTML shows the real poster instead of the default image.
 */
async function withListingThumbnails(events: EventWithMedia[]): Promise<EventWithMedia[]> {
  const tenant = encodeURIComponent(getTenantId());
  return Promise.all(
    events.map(async (event) => {
      if (event.thumbnailUrl || event.id == null) return event;
      try {
        const base = `tenantId.equals=${tenant}&eventId.equals=${event.id}`;
        const thumbnailUrl =
          (await fetchMediaFileUrl(`${base}&isHomePageHeroImage.equals=true`)) ??
          (await fetchMediaFileUrl(`${base}&isHeroImage.equals=true`));
        return { ...event, thumbnailUrl };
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

/** First page of events that are still running or have not started. */
export async function fetchEventsListPageServer(): Promise<EventWithMedia[]> {
  try {
    const tenantId = getTenantId();
    return await fetchEventPage(
      new URLSearchParams({
        'tenantId.equals': tenantId,
        sort: 'startDate,asc',
        page: '0',
        size: '20',
        'endDate.greaterThanOrEqual': todayIsoDate(),
        'isActive.equals': 'true',
      })
    );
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
