'use server';

import { fetchWithJwtRetry } from '@/lib/proxyHandler';
import { getApiBaseUrl, getTenantId } from '@/lib/env';
import { parseProfileSiteListResponse } from '@/lib/parseProfileSiteResponses';
import type {
  PublicProfileDTO,
  ProfileWritingDTO,
  ProfileMediaAssetDTO,
  ProfileAffiliationDTO,
  ProfileServiceDTO,
  ProfileAchievementDTO,
  ProfileProjectDTO,
  ProfileFamilyMemberDTO,
} from '@/types/profileSite';
import type { TenantOrganizationDTO, TenantSettingsDTO } from '@/types';
import {
  isTenantOrganizationStub,
  resolveTenantContact,
  type ResolvedTenantContact,
} from '@/lib/resolveTenantOrganizationIdentity';

function getApiBase() {
  return getApiBaseUrl();
}

/**
 * Published public profile for the current tenant (About / Contact pages).
 */
export async function fetchPublishedPublicProfileForPagesServer(): Promise<PublicProfileDTO | null> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      size: '1',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/public-profiles?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = parseProfileSiteListResponse<PublicProfileDTO>(data);
    const profile = list[0] ?? null;
    if (!profile || profile.isPublished === false) return null;
    return profile;
  } catch (error) {
    console.error('[fetchPublishedPublicProfileForPagesServer]', error);
    return null;
  }
}

async function fetchHydratedTenantSettingsServer(): Promise<TenantSettingsDTO | null> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      size: '1',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/tenant-settings?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : [];
    const settings = (list[0] ?? (!Array.isArray(data) ? data : null)) as TenantSettingsDTO | null;
    if (!settings) return null;

    if (isTenantOrganizationStub(settings.tenantOrganization)) {
      try {
        const orgRes = await fetchWithJwtRetry(
          `${getApiBase()}/api/tenant-organizations/${settings.tenantOrganization.id}`,
          { cache: 'no-store' }
        );
        if (orgRes.ok) {
          const orgData = (await orgRes.json()) as TenantOrganizationDTO;
          if (orgData && !Array.isArray(orgData)) {
            return { ...settings, tenantOrganization: orgData };
          }
        }
      } catch (orgError) {
        console.error('[fetchHydratedTenantSettingsServer] org lookup failed', orgError);
      }
    }
    return settings;
  } catch (error) {
    console.error('[fetchHydratedTenantSettingsServer]', error);
    return null;
  }
}

/**
 * Tenant organization address fields for Contact page footer block.
 * Resolves via tenant-settings + /api/tenant-organizations/{id} (list endpoint ignores tenantId.equals).
 */
export async function fetchTenantOrganizationForProfilePagesServer(): Promise<TenantOrganizationDTO | null> {
  const settings = await fetchHydratedTenantSettingsServer();
  const org = settings?.tenantOrganization ?? null;
  if (!org || isTenantOrganizationStub(org)) return null;
  return org;
}

/**
 * Resolved public tenant contact info (org-first, settings-fallback) for SSR pages.
 */
export async function fetchTenantContactServer(): Promise<ResolvedTenantContact> {
  const settings = await fetchHydratedTenantSettingsServer();
  return resolveTenantContact(settings?.tenantOrganization, settings);
}

/**
 * Fetch a published profile writing by URL slug (public detail pages).
 */
export async function fetchProfileWritingBySlugServer(slug: string): Promise<ProfileWritingDTO | null> {
  if (!slug?.trim()) return null;
  try {
    const params = new URLSearchParams({
      'slug.equals': slug.trim(),
      'status.equals': 'PUBLISHED',
      size: '1',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-writings?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = parseProfileSiteListResponse<ProfileWritingDTO>(data);
    return list[0] ?? null;
  } catch (error) {
    console.error('[fetchProfileWritingBySlugServer]', error);
    return null;
  }
}

/**
 * Fetch a published profile writing by database id (fallback when slug is missing).
 */
export async function fetchProfileWritingByIdServer(id: number): Promise<ProfileWritingDTO | null> {
  if (!id || Number.isNaN(id)) return null;
  try {
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-writings/${id}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const writing = (await res.json()) as ProfileWritingDTO;
    if (writing.status && writing.status !== 'PUBLISHED') return null;
    return writing;
  } catch (error) {
    console.error('[fetchProfileWritingByIdServer]', error);
    return null;
  }
}

/**
 * Fetch a profile media asset by id (public download detail pages).
 */
export async function fetchProfileMediaAssetByIdServer(id: number): Promise<ProfileMediaAssetDTO | null> {
  if (!id || Number.isNaN(id)) return null;
  try {
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-media-assets/${id}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as ProfileMediaAssetDTO;
  } catch (error) {
    console.error('[fetchProfileMediaAssetByIdServer]', error);
    return null;
  }
}

/**
 * Published profile writings for the current tenant (News / Perspectives list).
 */
export async function fetchPublishedProfileWritingsServer(): Promise<ProfileWritingDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      'status.equals': 'PUBLISHED',
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-writings?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return parseProfileSiteListResponse<ProfileWritingDTO>(data);
  } catch (error) {
    console.error('[fetchPublishedProfileWritingsServer]', error);
    return [];
  }
}

/**
 * Downloadable profile media assets for the current tenant.
 */
export async function fetchDownloadableProfileMediaAssetsServer(): Promise<ProfileMediaAssetDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-media-assets?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = parseProfileSiteListResponse<ProfileMediaAssetDTO>(data);
    return list.filter((a) => a.isDownloadable !== false);
  } catch (error) {
    console.error('[fetchDownloadableProfileMediaAssetsServer]', error);
    return [];
  }
}

/** Active professional services for the current tenant (public listing). */
export async function fetchActiveProfileServicesServer(): Promise<ProfileServiceDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      'isActive.equals': 'true',
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-services?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = parseProfileSiteListResponse<ProfileServiceDTO>(data);
    return list.filter((s) => s.isActive !== false);
  } catch (error) {
    console.error('[fetchActiveProfileServicesServer]', error);
    return [];
  }
}

export async function fetchProfileServiceBySlugServer(slug: string): Promise<ProfileServiceDTO | null> {
  if (!slug?.trim()) return null;
  const list = await fetchActiveProfileServicesServer();
  const needle = slug.trim().toLowerCase();
  return list.find((s) => s.slug?.trim().toLowerCase() === needle) ?? null;
}

/**
 * Profile affiliations for Links page (optional org URLs).
 */
export async function fetchProfileAffiliationsForLinksServer(): Promise<ProfileAffiliationDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-affiliations?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return parseProfileSiteListResponse<ProfileAffiliationDTO>(data);
  } catch (error) {
    console.error('[fetchProfileAffiliationsForLinksServer]', error);
    return [];
  }
}

export async function fetchProfileFamilyMembersServer(): Promise<ProfileFamilyMemberDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-family-members?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return parseProfileSiteListResponse<ProfileFamilyMemberDTO>(data);
  } catch (error) {
    console.error('[fetchProfileFamilyMembersServer]', error);
    return [];
  }
}

export async function fetchProfileAchievementsServer(): Promise<ProfileAchievementDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-achievements?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return parseProfileSiteListResponse<ProfileAchievementDTO>(data);
  } catch (error) {
    console.error('[fetchProfileAchievementsServer]', error);
    return [];
  }
}

export async function fetchProfileProjectsServer(): Promise<ProfileProjectDTO[]> {
  try {
    const params = new URLSearchParams({
      'tenantId.equals': getTenantId(),
      sort: 'displayOrder,asc',
      size: '100',
    });
    const res = await fetchWithJwtRetry(`${getApiBase()}/api/profile-projects?${params}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return parseProfileSiteListResponse<ProfileProjectDTO>(data);
  } catch (error) {
    console.error('[fetchProfileProjectsServer]', error);
    return [];
  }
}

