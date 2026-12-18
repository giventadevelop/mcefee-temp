import type { TenantOrganizationDTO, TenantSettingsDTO } from '@/types';
import { getApiBaseUrl, getTenantId } from '@/lib/env';
import { fetchWithJwtRetry } from '@/lib/proxyHandler';
import { logServerFetchFailure } from '@/lib/logServerFetchFailure';
import { isTenantOrganizationStub } from '@/lib/resolveTenantOrganizationIdentity';

const CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

interface TenantSettingsCacheEntry {
  settings: TenantSettingsDTO | null;
  fetchedAt: number;
}

const tenantSettingsCache: Record<string, TenantSettingsCacheEntry> = {};

export async function getTenantSettings(tenantId: string): Promise<TenantSettingsDTO | null> {
  const now = Date.now();
  const cacheEntry = tenantSettingsCache[tenantId];
  if (cacheEntry && now - cacheEntry.fetchedAt < CACHE_DURATION_MS) {
    return cacheEntry.settings;
  }
  try {
    const apiBase = getApiBaseUrl();
    const scopedTenantId = tenantId || getTenantId();
    const url = `${apiBase}/api/tenant-settings?tenantId.equals=${encodeURIComponent(scopedTenantId)}`;
    const res = await fetchWithJwtRetry(url, { cache: 'no-store' });
    if (!res.ok) {
      console.warn(`[tenantSettingsCache] Failed to fetch tenant settings for tenantId=${scopedTenantId}: ${res.status}`);
      return null;
    }
    const data = await res.json();
    let settings: TenantSettingsDTO | null = Array.isArray(data) ? data[0] : data;
    if (settings && isTenantOrganizationStub(settings.tenantOrganization)) {
      try {
        const orgRes = await fetchWithJwtRetry(
          `${apiBase}/api/tenant-organizations/${settings.tenantOrganization.id}`,
          { cache: 'no-store' }
        );
        if (orgRes.ok) {
          const orgData = (await orgRes.json()) as TenantOrganizationDTO;
          if (orgData && !Array.isArray(orgData)) {
            settings = { ...settings, tenantOrganization: orgData };
          }
        }
      } catch (orgError) {
        logServerFetchFailure('tenantSettingsCache.organization', orgError);
      }
    }
    tenantSettingsCache[tenantId] = { settings, fetchedAt: now };
    return settings;
  } catch (error) {
    logServerFetchFailure('tenantSettingsCache', error);
    return null;
  }
}
