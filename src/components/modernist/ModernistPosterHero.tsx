'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useTenantSettings } from '@/components/TenantSettingsProvider';
import { useDeferredFetch } from '@/hooks/usePageReady';
import { useSilentListingRefresh } from '@/hooks/useSilentListingRefresh';
import { getTenantId } from '@/lib/env';
import { BUNDLED_EMERGENCY_HERO_IMAGE, resolveHeroImages } from '@/lib/hero/defaultHeroImages';
import {
  fetchEventDetailsByIdForTenantOrThrow,
  fetchHomepageHeroMediaList,
  getHeroMediaDurationMs,
  getHeroSliderImageUrl,
  HERO_SLIDER_CAP,
  isUpcomingEventForHero,
} from '@/lib/hero/heroSliderMedia';
import { getHomepageCacheKey, HOMEPAGE_CACHE_INVALIDATE_CHANNEL } from '@/lib/homepageCacheKeys';
import { getOverlayInfo } from '@/lib/heroOverlay';
import type { EventDetailsDTO } from '@/types';

/** Transparent brand mark — left overlay on hero (no opaque plate). */
const HERO_LOGO = '/images/logos/Mcefee/mcefee_logo_black_border_transparent.png';
const CACHE_TTL_MS = 5 * 60 * 1000;
const CROSSFADE_MS = 420;
/** Retry a failed first load after these delays (ms), then keep the last one. */
const LOAD_RETRY_DELAYS_MS = [10_000, 30_000, 60_000, 120_000, 300_000];
/** How often the watchdog checks that the slideshow is still advancing. */
const WATCHDOG_INTERVAL_MS = 5_000;
/** Grace period past a slide's duration before the watchdog forces the next slide. */
const WATCHDOG_GRACE_MS = 4_000;
/** Minimum gap between reloads triggered by a slide image that failed to load. */
const IMAGE_ERROR_RELOAD_GAP_MS = 60_000;

type HeroOverlaySlide = {
  url: string;
  durationMs: number;
  /** From media title at upload — shown over the image when set. */
  overlayTitle: string | null;
  /** From media description at upload. */
  overlayDescription: string | null;
  eventId: number | null;
};

type HeroCachePayload = {
  slides: HeroOverlaySlide[];
};

const DEFAULT_SLIDE: HeroOverlaySlide = {
  url: BUNDLED_EMERGENCY_HERO_IMAGE,
  durationMs: 8000,
  overlayTitle: null,
  overlayDescription: null,
  eventId: null,
};

function readCache(cacheKey: string): HeroCachePayload | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { slides?: HeroOverlaySlide[]; timestamp?: number };
    if (
      parsed.timestamp == null ||
      Date.now() - parsed.timestamp >= CACHE_TTL_MS ||
      !Array.isArray(parsed.slides) ||
      parsed.slides.length === 0
    ) {
      return null;
    }
    return { slides: parsed.slides };
  } catch {
    return null;
  }
}

function writeCache(cacheKey: string, slides: HeroOverlaySlide[]) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({ slides, timestamp: Date.now() }));
  } catch {
    /* ignore quota */
  }
}

function slidesMatch(left: HeroOverlaySlide[], right: HeroOverlaySlide[]): boolean {
  if (left.length !== right.length) return false;
  return left.every(
    (slide, i) =>
      slide.url === right[i].url &&
      slide.eventId === right[i].eventId &&
      slide.durationMs === right[i].durationMs &&
      slide.overlayTitle === right[i].overlayTitle &&
      slide.overlayDescription === right[i].overlayDescription
  );
}

function preloadUrls(urls: string[], count = 2) {
  if (typeof window === 'undefined') return;
  urls
    .filter((u) => u?.trim())
    .slice(0, count)
    .forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
}

/**
 * Modernist homepage poster hero: rotates event/tenant hero images (same resolver as HeroSection),
 * transparent logo in the header band (top-left of nav), no headline text overlay, and
 * Buy Tickets / fundraiser image at bottom-right for ticketed upcoming events.
 * @see .cursor/rules/hero_section_image_rotation.mdc — Overlay Logic (Buy Tickets Click Here Image Pattern)
 * @see .cursor/rules/hero_featured_event_banner_section.mdc — same overlay under featured banner
 */
export default function ModernistPosterHero() {
  const { settings: tenantSettings, loading: tenantSettingsLoading } = useTenantSettings();
  const heroFetchEnabled = useDeferredFetch(500);
  const cacheKey = getHomepageCacheKey('homepage_modernist_hero_cache');

  const [slides, setSlides] = useState<HeroOverlaySlide[]>([DEFAULT_SLIDE]);
  const [index, setIndex] = useState(0);
  const [fadeIn, setFadeIn] = useState(true);
  const [ready, setReady] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [heroDataVersion, setHeroDataVersion] = useState(0);
  /** Event details keyed by id — used for Buy Tickets overlay (hero_section_image_rotation.mdc). */
  const [eventsById, setEventsById] = useState<Record<number, EventDetailsDTO>>({});

  const slidesRef = useRef(slides);
  const indexRef = useRef(index);
  const isPausedRef = useRef(isPaused);
  const rotationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const crossfadeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchHideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Wall-clock time the current slide should hand over to the next one (null = not rotating). */
  const nextRotationDueAtRef = useRef<number | null>(null);
  /** True when the last load fell back to the default slide because the API failed. */
  const loadFailedRef = useRef(false);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryAttemptRef = useRef(0);
  const lastImageErrorReloadAtRef = useRef(0);

  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const applySlides = useCallback(
    (next: HeroOverlaySlide[], markReady: boolean) => {
      const safe = next.length > 0 ? next : [DEFAULT_SLIDE];
      if (crossfadeTimeoutRef.current) {
        clearTimeout(crossfadeTimeoutRef.current);
        crossfadeTimeoutRef.current = null;
      }
      setFadeIn(true);
      setSlides(safe);
      slidesRef.current = safe;
      setIndex(0);
      indexRef.current = 0;
      if (markReady) {
        setReady(true);
        writeCache(cacheKey, safe);
      } else {
        setReady(false);
      }
    },
    [cacheKey]
  );

  useLayoutEffect(() => {
    const cached = readCache(cacheKey);
    if (cached) {
      applySlides(cached.slides, true);
      preloadUrls(cached.slides.map((s) => s.url));
      return;
    }
    applySlides([DEFAULT_SLIDE], false);
    preloadUrls([BUNDLED_EMERGENCY_HERO_IMAGE], 1);
  }, [cacheKey, applySlides]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(HOMEPAGE_CACHE_INVALIDATE_CHANNEL);
    channel.onmessage = () => {
      try {
        sessionStorage.removeItem(cacheKey);
      } catch {
        /* ignore */
      }
      applySlides([DEFAULT_SLIDE], false);
      setHeroDataVersion((v) => v + 1);
    };
    return () => channel.close();
  }, [cacheKey, applySlides]);

  const loadHero = useCallback(
    async (silent: boolean, signal?: AbortSignal) => {
      try {
        const eventUrls: string[] = [];
        const eventDurations: number[] = [];
        const eventOverlays: { title: string | null; description: string | null; eventId: number | null }[] =
          [];
        const displayEventHeroImages = tenantSettings?.displayEventHeroImages ?? true;

        const loadedEvents: Record<number, EventDetailsDTO> = {};

        if (displayEventHeroImages) {
          const tenantId = getTenantId();
          const heroList = await fetchHomepageHeroMediaList(tenantId);
          const capped = heroList.slice(0, HERO_SLIDER_CAP);
          const eventById = new Map<number, boolean>();

          for (const media of capped) {
            const url = getHeroSliderImageUrl(media);
            if (!url) continue;

            const eventId = media.eventId ?? media.event_id ?? null;
            if (eventId == null) continue;

            let upcoming = eventById.get(eventId);
            if (upcoming === undefined) {
              const event = await fetchEventDetailsByIdForTenantOrThrow(eventId, tenantId);
              if (event) loadedEvents[eventId] = event;
              upcoming = !!(event && isUpcomingEventForHero(event));
              eventById.set(eventId, upcoming);
            }
            if (!upcoming) continue;

            eventUrls.push(url);
            eventDurations.push(getHeroMediaDurationMs(media));
            const title = media.title?.trim() || null;
            const description = media.description?.trim() || null;
            eventOverlays.push({ title, description, eventId });
          }
        }

        const resolved = resolveHeroImages({
          eventImageUrls: eventUrls,
          eventDurationsMs: eventDurations,
          tenantSettings: tenantSettings
            ? {
                defaultHeroImageUrlsJson: tenantSettings.defaultHeroImageUrlsJson,
                defaultHeroDisplayMode: tenantSettings.defaultHeroDisplayMode,
                defaultHeroIncludeWithEvents: tenantSettings.defaultHeroIncludeWithEvents,
                defaultHeroMaxDisplayCount: tenantSettings.defaultHeroMaxDisplayCount,
              }
            : null,
        });

        const nextSlides: HeroOverlaySlide[] = resolved.imageUrls.map((url, i) => {
          const isEventSlide = i < resolved.eventSlideCount;
          const overlay = isEventSlide ? eventOverlays[i] : null;
          return {
            url,
            durationMs: resolved.durationsMs[i] ?? 8000,
            overlayTitle: overlay?.title ?? null,
            overlayDescription: overlay?.description ?? null,
            eventId: overlay?.eventId ?? null,
          };
        });

        if (signal?.aborted) return;

        loadFailedRef.current = false;
        retryAttemptRef.current = 0;
        setEventsById(loadedEvents);
        if (silent && slidesMatch(slidesRef.current, nextSlides)) {
          // Same slides: keep the current position and timer, just refresh the cache.
          writeCache(cacheKey, nextSlides.length > 0 ? nextSlides : [DEFAULT_SLIDE]);
        } else {
          applySlides(nextSlides, true);
        }
        preloadUrls(nextSlides.map((s) => s.url));
      } catch (err) {
        if (signal?.aborted) return;
        const message = err instanceof Error ? err.message : String(err);
        console.warn(`[ModernistPosterHero] Failed to load hero slides: ${message}`);
        // A failed load keeps a working slideshow already on screen (from the
        // session cache or an earlier load). Only when there is nothing to rotate
        // does it fall back to the default image, and then it retries with backoff
        // until the API answers again (for example after a backend restart).
        if (slidesRef.current.length > 1) return;
        loadFailedRef.current = true;
        if (!silent) applySlides([DEFAULT_SLIDE], true);
        const delay =
          LOAD_RETRY_DELAYS_MS[Math.min(retryAttemptRef.current, LOAD_RETRY_DELAYS_MS.length - 1)];
        retryAttemptRef.current += 1;
        if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = setTimeout(() => {
          retryTimeoutRef.current = null;
          void loadHero(true);
        }, delay);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applySlides, cacheKey, tenantSettings]
  );

  useEffect(() => {
    if (!heroFetchEnabled || tenantSettingsLoading) return;

    const controller = new AbortController();
    void loadHero(false, controller.signal);
    return () => {
      controller.abort();
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, [heroFetchEnabled, tenantSettingsLoading, tenantSettings, heroDataVersion, loadHero]);

  // Background refresh every 30 minutes (and when the tab comes back after that long).
  // Unlike a full reload it keeps the current slides when nothing changed or the API is down.
  useSilentListingRefresh(
    (signal) => loadHero(true, signal),
    heroFetchEnabled && !tenantSettingsLoading
  );

  const goToIndex = useCallback((nextIndex: number) => {
    const list = slidesRef.current;
    if (list.length < 2) return;
    const n = list.length;
    const target = ((nextIndex % n) + n) % n;
    // Push the watchdog deadline out while the crossfade is in flight.
    nextRotationDueAtRef.current = Date.now() + CROSSFADE_MS + WATCHDOG_GRACE_MS;
    setFadeIn(false);
    if (crossfadeTimeoutRef.current) clearTimeout(crossfadeTimeoutRef.current);
    crossfadeTimeoutRef.current = setTimeout(() => {
      crossfadeTimeoutRef.current = null;
      setIndex(target);
      indexRef.current = target;
      setFadeIn(true);
    }, CROSSFADE_MS / 2);
  }, []);

  const goNext = useCallback(() => {
    goToIndex(indexRef.current + 1);
  }, [goToIndex]);

  const goPrev = useCallback(() => {
    goToIndex(indexRef.current - 1);
  }, [goToIndex]);

  useEffect(() => {
    if (!ready || slides.length < 2 || isPaused) {
      if (rotationTimeoutRef.current) {
        clearTimeout(rotationTimeoutRef.current);
        rotationTimeoutRef.current = null;
      }
      return;
    }

    const schedule = () => {
      if (rotationTimeoutRef.current) clearTimeout(rotationTimeoutRef.current);
      const current = slidesRef.current[indexRef.current];
      const ms = current?.durationMs ?? 8000;
      nextRotationDueAtRef.current = Date.now() + ms;
      rotationTimeoutRef.current = setTimeout(() => {
        rotationTimeoutRef.current = null;
        if (isPausedRef.current) return;
        goNext();
      }, ms);
    };

    schedule();
    return () => {
      nextRotationDueAtRef.current = null;
      if (rotationTimeoutRef.current) {
        clearTimeout(rotationTimeoutRef.current);
        rotationTimeoutRef.current = null;
      }
    };
  }, [ready, slides, index, isPaused, goNext]);

  /*
   * Keep the slideshow moving after the browser suspends the page: sleep or
   * hibernate, a long-idle background tab (Chrome freezes or throttles its
   * timers), a back/forward cache restore, or a dev server restart. Timers can
   * be dropped or fire late in those cases, so check the wall clock on a slow
   * heartbeat and whenever the page becomes visible again, and advance if the
   * current slide is overdue. A failed first load is retried at the same time.
   */
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const check = (fromWake: boolean) => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

      if (fromWake && loadFailedRef.current && !retryTimeoutRef.current) {
        void loadHero(true);
      }

      if (isPausedRef.current || slidesRef.current.length < 2) return;
      const due = nextRotationDueAtRef.current;
      if (due == null) return;
      if (Date.now() < due + WATCHDOG_GRACE_MS) return;

      // Overdue: the timer was lost or frozen. Move on and let the rotation effect reschedule.
      nextRotationDueAtRef.current = null;
      if (rotationTimeoutRef.current) {
        clearTimeout(rotationTimeoutRef.current);
        rotationTimeoutRef.current = null;
      }
      if (crossfadeTimeoutRef.current) {
        // A crossfade never finished; finish it now.
        clearTimeout(crossfadeTimeoutRef.current);
        crossfadeTimeoutRef.current = null;
        setFadeIn(true);
      }
      goNext();
    };

    const onWake = () => check(true);
    const onPageShow = () => check(true);
    const heartbeat = window.setInterval(() => check(false), WATCHDOG_INTERVAL_MS);

    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onWake);
    window.addEventListener('online', onWake);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('online', onWake);
    };
  }, [goNext, loadHero]);

  /** A slide image failed (for example an expired signed URL): fetch fresh slides, at most once a minute. */
  const handleSlideImageError = useCallback(() => {
    const now = Date.now();
    if (now - lastImageErrorReloadAtRef.current < IMAGE_ERROR_RELOAD_GAP_MS) return;
    lastImageErrorReloadAtRef.current = now;
    void loadHero(true);
  }, [loadHero]);

  useEffect(() => {
    return () => {
      if (touchHideRef.current) clearTimeout(touchHideRef.current);
      if (crossfadeTimeoutRef.current) clearTimeout(crossfadeTimeoutRef.current);
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
    };
  }, []);

  const current = slides[index] ?? DEFAULT_SLIDE;
  const hasMultiple = ready && slides.length > 1;
  const eventHref = current.eventId != null ? `/events/${current.eventId}` : '/events';
  const currentEvent =
    current.eventId != null ? eventsById[current.eventId] ?? null : null;
  /** Buy Tickets / fundraiser image — bottom-right (hero_section_image_rotation.mdc). */
  const overlayInfo = getOverlayInfo(currentEvent);

  const bumpControls = () => {
    setShowControls(true);
    if (touchHideRef.current) clearTimeout(touchHideRef.current);
    touchHideRef.current = setTimeout(() => setShowControls(false), 3000);
  };

  return (
    <section
      className="mh-poster-hero"
      aria-label="Homepage hero"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
      onTouchStart={bumpControls}
    >
      <figure className="mh-poster-hero-media">
        <Image
          key={current.url + String(index)}
          src={current.url}
          alt={current.overlayTitle || 'MCEFEE cultural hero'}
          fill
          priority
          sizes="100vw"
          className={`mh-poster-hero-img${fadeIn ? ' is-visible' : ''}`}
          onError={current.url === BUNDLED_EMERGENCY_HERO_IMAGE ? undefined : handleSlideImageError}
          /* Desktop cover is CSS default; mobile overrides to contain via modernist-homepage.css */
          style={{ objectFit: 'fill', objectPosition: 'center center' }}
        />
      </figure>
      <div className="mh-poster-hero-scrim" aria-hidden />

      <div className="mh-poster-hero-logo">
        <Link href="/" title="MCEFEE home" aria-label="MCEFEE home" className="mh-poster-hero-logo-link">
          <Image
            src={HERO_LOGO}
            alt="MCEFEE"
            width={900}
            height={900}
            className="mh-poster-hero-logo-img"
            priority
          />
        </Link>
      </div>

      <div className="mh-poster-hero-content">
        <div className="mh-cta-row">
          <Link href={eventHref} className="mh-btn mh-btn-primary">
            {current.eventId != null ? 'View event' : 'Browse all events'}
          </Link>
        </div>
      </div>

      {overlayInfo && (
        <div className="mh-poster-hero-ticket-overlay">
          <Link
            href={overlayInfo.href}
            className="block cursor-pointer hover:scale-105 transition-transform duration-300"
            onClick={(e) => e.stopPropagation()}
            title={overlayInfo.alt}
            aria-label={overlayInfo.alt}
            {...(overlayInfo.external
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- CTA asset sized per hero_section_image_rotation.mdc */}
            <img
              src={overlayInfo.image}
              alt={overlayInfo.alt}
              className="object-contain w-[150px] h-[52px] sm:w-[200px] sm:h-[70px]"
            />
          </Link>
        </div>
      )}

      {hasMultiple && showControls && (
        <div className="mh-poster-hero-controls" aria-label="Hero slideshow controls">
          <button
            type="button"
            className="mh-poster-hero-control"
            title="Previous Image"
            aria-label="Previous Image"
            onClick={(e) => {
              e.preventDefault();
              goPrev();
            }}
          >
            <ChevronLeft size={22} aria-hidden />
          </button>
          <button
            type="button"
            className="mh-poster-hero-control"
            title={isPaused ? 'Play' : 'Pause'}
            aria-label={isPaused ? 'Play' : 'Pause'}
            onClick={(e) => {
              e.preventDefault();
              setIsPaused((p) => !p);
            }}
          >
            {isPaused ? <Play size={20} aria-hidden /> : <Pause size={20} aria-hidden />}
          </button>
          <button
            type="button"
            className="mh-poster-hero-control"
            title="Next Image"
            aria-label="Next Image"
            onClick={(e) => {
              e.preventDefault();
              goNext();
            }}
          >
            <ChevronRight size={22} aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}
