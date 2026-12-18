import type { TenantOrganizationDTO, TenantSettingsDTO } from '@/types';
import { normalizeWebsiteUrl } from '@/lib/formatAddress';
import type { SocialPlatform } from '@/components/social/SocialIconLink';

export type TenantSocialPlatform = Extract<
  SocialPlatform,
  'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'youtube' | 'tiktok'
>;

export interface TenantSocialLink {
  platform: TenantSocialPlatform;
  href: string;
  ariaLabel: string;
}

export interface ResolvedTenantContact {
  organizationName: string;
  description: string;
  email: string;
  phone: string;
  addressLines: string[];
  addressSingleLine: string;
  socialLinks: TenantSocialLink[];
}

export type TenantOrganizationIdentity = Pick<
  TenantOrganizationDTO,
  | 'description'
  | 'addressLine1'
  | 'addressLine2'
  | 'city'
  | 'stateProvince'
  | 'zipCode'
  | 'country'
  | 'websiteUrl'
>;

const IDENTITY_KEYS: (keyof TenantOrganizationIdentity)[] = [
  'description',
  'addressLine1',
  'addressLine2',
  'city',
  'stateProvince',
  'zipCode',
  'country',
  'websiteUrl',
];

/** Deprecated tenant_settings identity fields — must not be sent on PATCH/POST (v2.0). */
export const DEPRECATED_SETTINGS_IDENTITY_KEYS = [
  'description',
  'addressLine1',
  'addressLine2',
  'city',
  'stateProvince',
  'zipCode',
  'country',
] as const;

function pickIdentityValue(
  key: keyof TenantOrganizationIdentity,
  org: TenantOrganizationDTO | null | undefined,
  settings: TenantSettingsDTO | null | undefined
): string | null {
  const orgVal = org?.[key];
  if (orgVal != null && String(orgVal).trim() !== '') {
    return String(orgVal).trim();
  }
  const settingsVal = settings?.[key as keyof TenantSettingsDTO];
  if (settingsVal != null && String(settingsVal).trim() !== '') {
    return String(settingsVal).trim();
  }
  return null;
}

/** True when an embedded tenantOrganization is just a stub with an id and null data fields. */
export function isTenantOrganizationStub(
  org: TenantOrganizationDTO | null | undefined
): org is TenantOrganizationDTO & { id: number } {
  return Boolean(
    org?.id &&
      !org.organizationName?.trim() &&
      !org.contactEmail?.trim() &&
      !org.contactPhone?.trim() &&
      !org.addressLine1?.trim() &&
      !org.description?.trim()
  );
}

/** Street/city/region lines for public footer and contact blocks. */
export function formatTenantFooterAddress(
  identity: TenantOrganizationIdentity,
  organizationName?: string | null
): string[] {
  const street = [identity.addressLine1, identity.addressLine2]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
  const cityRegion = [identity.city, identity.stateProvince, identity.zipCode]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(', ');
  const country = identity.country?.trim() || '';
  const hasLocation = street.length > 0 || Boolean(cityRegion) || Boolean(country);
  if (!hasLocation) return [];

  const lines: string[] = [];
  const name = organizationName?.trim();
  if (name) lines.push(name);
  lines.push(...street);
  if (cityRegion) lines.push(cityRegion);
  if (country) lines.push(country);
  return lines;
}

const SOCIAL_FIELD_CONFIG: Array<{
  key: keyof Pick<
    TenantSettingsDTO,
    'facebookUrl' | 'instagramUrl' | 'twitterUrl' | 'linkedinUrl' | 'youtubeUrl' | 'tiktokUrl'
  >;
  platform: TenantSocialPlatform;
  ariaLabel: string;
}> = [
  { key: 'facebookUrl', platform: 'facebook', ariaLabel: 'Follow us on Facebook' },
  { key: 'instagramUrl', platform: 'instagram', ariaLabel: 'Follow us on Instagram' },
  { key: 'twitterUrl', platform: 'twitter', ariaLabel: 'Follow us on X (Twitter)' },
  { key: 'linkedinUrl', platform: 'linkedin', ariaLabel: 'Connect with us on LinkedIn' },
  { key: 'youtubeUrl', platform: 'youtube', ariaLabel: 'Subscribe to our YouTube channel' },
  { key: 'tiktokUrl', platform: 'tiktok', ariaLabel: 'Follow us on TikTok' },
];

/** Org-first, settings-fallback public contact and social links for UI and SSR pages. */
export function resolveTenantContact(
  org: TenantOrganizationDTO | null | undefined,
  settings: TenantSettingsDTO | null | undefined,
  identity?: TenantOrganizationIdentity
): ResolvedTenantContact {
  const resolvedIdentity = identity ?? resolveTenantOrganizationIdentity(org, settings);
  const organizationName =
    org?.organizationName?.trim() || settings?.tenantName?.trim() || '';
  const description = resolvedIdentity.description?.trim() || '';
  const email = org?.contactEmail?.trim() || settings?.email?.trim() || '';
  const phone = org?.contactPhone?.trim() || settings?.phoneNumber?.trim() || '';
  const addressLines = formatTenantFooterAddress(resolvedIdentity, organizationName || undefined);
  const locationOnlyLines = formatTenantFooterAddress(resolvedIdentity);
  const addressSingleLine = locationOnlyLines.join(', ');

  const socialLinks: TenantSocialLink[] = [];
  for (const { key, platform, ariaLabel } of SOCIAL_FIELD_CONFIG) {
    const raw = settings?.[key];
    if (typeof raw === 'string' && raw.trim()) {
      socialLinks.push({
        platform,
        href: normalizeWebsiteUrl(raw),
        ariaLabel,
      });
    }
  }

  return {
    organizationName,
    description,
    email,
    phone,
    addressLines,
    addressSingleLine,
    socialLinks,
  };
}

/** Org-first; settings columns are legacy read fallback until v2.1 DROP. */
export function resolveTenantOrganizationIdentity(
  org: TenantOrganizationDTO | null | undefined,
  settings: TenantSettingsDTO | null | undefined
): TenantOrganizationIdentity {
  const resolved = {} as TenantOrganizationIdentity;
  for (const key of IDENTITY_KEYS) {
    resolved[key] = pickIdentityValue(key, org, settings);
  }
  return resolved;
}

/** Strip deprecated identity fields before tenant-settings create/update payloads. */
export function stripDeprecatedSettingsIdentityFields<T extends Record<string, unknown>>(
  data: T
): Omit<T, (typeof DEPRECATED_SETTINGS_IDENTITY_KEYS)[number]> {
  const result = { ...data };
  for (const key of DEPRECATED_SETTINGS_IDENTITY_KEYS) {
    delete result[key];
  }
  return result as Omit<T, (typeof DEPRECATED_SETTINGS_IDENTITY_KEYS)[number]>;
}
