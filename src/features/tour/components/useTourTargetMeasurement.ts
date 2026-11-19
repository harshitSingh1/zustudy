import { useCallback, useEffect, useRef, useState } from 'react';
import type { TourPlacement } from '@/types/tour';

export interface SpotlightGeometry {
  top: number;
  left: number;
  width: number;
  height: number;
  borderRadius: number;
}

export type ResolvedCoachmarkSide = 'top' | 'bottom' | 'left' | 'right';

export interface CoachmarkLayout {
  top: number;
  left: number;
  width: number;
  side: ResolvedCoachmarkSide;
  arrowOffset: number;
}

export interface TourTargetMeasurementResult {
  targetFound: boolean;
  isMobile: boolean;
  spotlight: SpotlightGeometry | null;
  coachmark: CoachmarkLayout;
  coachmarkRef: React.RefObject<HTMLDivElement | null>;
  recalculate: () => void;
}

const VIEWPORT_MARGIN = 16;
const TOP_HEADER_SAFE = 72;
const MOBILE_BREAKPOINT = 640;
const MOBILE_SHEET_SAFE_HEIGHT = 228;
const SPOTLIGHT_PADDING = 6;
const COACHMARK_GAP = 14;
const DEFAULT_CARD_WIDTH = 336;
const DEFAULT_CARD_HEIGHT = 232;

function isElementVisible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;

  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      Number(style.opacity) === 0
    ) {
      return false;
    }
  }
  return true;
}

function findVisibleTarget(
  primarySelector?: string,
  fallbackSelector?: string,
): HTMLElement | null {
  if (typeof document === 'undefined') return null;

  const selectors = [primarySelector, fallbackSelector].filter(
    (s): s is string => Boolean(s && s.trim().length > 0),
  );

  for (const selector of selectors) {
    try {
      const nodes = Array.from(document.querySelectorAll(selector));
      for (const node of nodes) {
        if (isElementVisible(node)) {
          return node;
        }
      }
    } catch {
      // Ignore invalid selector syntax
    }
  }

  return null;
}

function parseElementBorderRadius(el: HTMLElement): number {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return 16;
  }
  const raw = window.getComputedStyle(el).borderRadius;
  const parsed = Number.parseFloat(raw);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return Math.min(32, Math.max(10, Math.round(parsed) + 4));
  }
  return 16;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function computeCoachmarkLayout(
  spotlight: SpotlightGeometry | null,
  preferredPlacement: TourPlacement,
  cardWidth: number,
  cardHeight: number,
  viewportW: number,
  viewportH: number,
): CoachmarkLayout {
  // Fallback when no target is found on screen: compact bottom-right floating guide card
  if (!spotlight) {
    return {
      top: clamp(
        viewportH - cardHeight - 24,
        TOP_HEADER_SAFE + VIEWPORT_MARGIN,
        Math.max(TOP_HEADER_SAFE + VIEWPORT_MARGIN, viewportH - cardHeight - 24),
      ),
      left: clamp(
        viewportW - cardWidth - 24,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, viewportW - cardWidth - 24),
      ),
      width: cardWidth,
      side: 'bottom',
      arrowOffset: Math.round(cardWidth / 2),
    };
  }

  const spaceTop = spotlight.top - TOP_HEADER_SAFE - VIEWPORT_MARGIN;
  const spaceBottom =
    viewportH - (spotlight.top + spotlight.height) - VIEWPORT_MARGIN;
  const spaceLeft = spotlight.left - VIEWPORT_MARGIN;
  const spaceRight =
    viewportW - (spotlight.left + spotlight.width) - VIEWPORT_MARGIN;

  const basePreferred: ResolvedCoachmarkSide =
    preferredPlacement.startsWith('top')
      ? 'top'
      : preferredPlacement.startsWith('bottom')
        ? 'bottom'
        : preferredPlacement === 'left'
          ? 'left'
          : preferredPlacement === 'right'
            ? 'right'
            : 'bottom';

  const fitsSide = (side: ResolvedCoachmarkSide): boolean => {
    if (side === 'bottom') return spaceBottom >= cardHeight + COACHMARK_GAP;
    if (side === 'top') return spaceTop >= cardHeight + COACHMARK_GAP;
    if (side === 'right') return spaceRight >= cardWidth + COACHMARK_GAP;
    if (side === 'left') return spaceLeft >= cardWidth + COACHMARK_GAP;
    return false;
  };

  let chosenSide: ResolvedCoachmarkSide = basePreferred;
  if (!fitsSide(chosenSide)) {
    const candidates: Array<{ side: ResolvedCoachmarkSide; space: number }> = [
      { side: 'bottom', space: spaceBottom },
      { side: 'top', space: spaceTop },
      { side: 'right', space: spaceRight },
      { side: 'left', space: spaceLeft },
    ];
    const fitting = candidates.find((c) => fitsSide(c.side));
    if (fitting) {
      chosenSide = fitting.side;
    } else {
      candidates.sort((a, b) => b.space - a.space);
      chosenSide = candidates[0].side;
    }
  }

  const targetCenterX = spotlight.left + spotlight.width / 2;
  const targetCenterY = spotlight.top + spotlight.height / 2;

  let top = 0;
  let left = 0;

  if (chosenSide === 'bottom' || chosenSide === 'top') {
    top =
      chosenSide === 'bottom'
        ? spotlight.top + spotlight.height + COACHMARK_GAP
        : spotlight.top - cardHeight - COACHMARK_GAP;

    if (preferredPlacement.endsWith('-start')) {
      left = spotlight.left;
    } else if (preferredPlacement.endsWith('-end')) {
      left = spotlight.left + spotlight.width - cardWidth;
    } else {
      left = targetCenterX - cardWidth / 2;
    }
  } else {
    left =
      chosenSide === 'right'
        ? spotlight.left + spotlight.width + COACHMARK_GAP
        : spotlight.left - cardWidth - COACHMARK_GAP;
    top = targetCenterY - cardHeight / 2;
  }

  const minTop = TOP_HEADER_SAFE + 8;
  const maxTop = Math.max(minTop, viewportH - cardHeight - VIEWPORT_MARGIN);
  const minLeft = VIEWPORT_MARGIN;
  const maxLeft = Math.max(minLeft, viewportW - cardWidth - VIEWPORT_MARGIN);

  const clampedTop = clamp(Math.round(top), minTop, maxTop);
  const clampedLeft = clamp(Math.round(left), minLeft, maxLeft);

  const arrowOffset =
    chosenSide === 'bottom' || chosenSide === 'top'
      ? clamp(Math.round(targetCenterX - clampedLeft), 24, cardWidth - 24)
      : clamp(Math.round(targetCenterY - clampedTop), 24, cardHeight - 24);

  return {
    top: clampedTop,
    left: clampedLeft,
    width: cardWidth,
    side: chosenSide,
    arrowOffset,
  };
}

export function useTourTargetMeasurement(params: {
  enabled: boolean;
  stepId: string;
  pathname: string;
  targetSelector?: string;
  fallbackSelector?: string;
  placement: TourPlacement;
}): TourTargetMeasurementResult {
  const {
    enabled,
    stepId,
    pathname,
    targetSelector,
    fallbackSelector,
    placement,
  } = params;

  const coachmarkRef = useRef<HTMLDivElement | null>(null);
  const scrolledKeyRef = useRef<string>('');

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT : false,
  );
  const [spotlight, setSpotlight] = useState<SpotlightGeometry | null>(null);
  const [coachmark, setCoachmark] = useState<CoachmarkLayout>(() =>
    computeCoachmarkLayout(
      null,
      placement,
      DEFAULT_CARD_WIDTH,
      DEFAULT_CARD_HEIGHT,
      typeof window !== 'undefined' ? window.innerWidth : 1280,
      typeof window !== 'undefined' ? window.innerHeight : 800,
    ),
  );

  const measureNow = useCallback(() => {
    if (!enabled || typeof window === 'undefined') {
      setSpotlight(null);
      return;
    }

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const mobile = vw < MOBILE_BREAKPOINT;
    setIsMobile(mobile);

    const cardWidth = Math.min(DEFAULT_CARD_WIDTH, vw - VIEWPORT_MARGIN * 2);
    const measuredCardHeight =
      coachmarkRef.current?.getBoundingClientRect().height || DEFAULT_CARD_HEIGHT;

    const targetEl = findVisibleTarget(targetSelector, fallbackSelector);
    if (!targetEl) {
      setSpotlight(null);
      setCoachmark(
        computeCoachmarkLayout(
          null,
          placement,
          cardWidth,
          measuredCardHeight,
          vw,
          vh,
        ),
      );
      return;
    }

    const stepTargetKey = `${pathname}::${stepId}::${targetSelector ?? ''}`;
    const rawRect = targetEl.getBoundingClientRect();

    const safeTop = TOP_HEADER_SAFE + 12;
    const safeBottom = mobile
      ? vh - MOBILE_SHEET_SAFE_HEIGHT
      : vh - VIEWPORT_MARGIN - 20;

    // Scroll target into visible viewport once per step transition if needed
    if (scrolledKeyRef.current !== stepTargetKey) {
      scrolledKeyRef.current = stepTargetKey;
      const isFixedNav =
        targetEl.closest('header') !== null ||
        targetEl.closest('nav') !== null ||
        targetEl.closest('aside') !== null;

      if (
        !isFixedNav &&
        (rawRect.top < safeTop || rawRect.bottom > safeBottom) &&
        typeof targetEl.scrollIntoView === 'function'
      ) {
        try {
          targetEl.scrollIntoView({
            behavior: 'smooth',
            block: mobile ? 'start' : 'center',
            inline: 'nearest',
          });
        } catch {
          // Ignore scroll errors in headless environments
        }
      }
    }

    const updatedRect = targetEl.getBoundingClientRect();
    if (updatedRect.width <= 0 || updatedRect.height <= 0) {
      setSpotlight(null);
      return;
    }

    // Clamp overly tall containers so spotlight stays within the visible viewport
    const maxVisibleBottom = mobile ? vh - 76 : vh - 12;
    const visibleTop = Math.max(8, updatedRect.top - SPOTLIGHT_PADDING);
    const visibleBottom = Math.min(
      maxVisibleBottom,
      updatedRect.bottom + SPOTLIGHT_PADDING,
    );
    const clampedHeight = Math.max(
      28,
      Math.min(
        updatedRect.height + SPOTLIGHT_PADDING * 2,
        visibleBottom - visibleTop,
      ),
    );

    const nextSpotlight: SpotlightGeometry = {
      top: Math.round(visibleTop),
      left: Math.round(Math.max(6, updatedRect.left - SPOTLIGHT_PADDING)),
      width: Math.round(
        Math.min(vw - 12, updatedRect.width + SPOTLIGHT_PADDING * 2),
      ),
      height: Math.round(clampedHeight),
      borderRadius: parseElementBorderRadius(targetEl),
    };

    // Never render a spotlight if it is completely off-screen
    if (
      nextSpotlight.top + nextSpotlight.height < 0 ||
      nextSpotlight.top > vh ||
      nextSpotlight.left + nextSpotlight.width < 0 ||
      nextSpotlight.left > vw
    ) {
      setSpotlight(null);
      setCoachmark(
        computeCoachmarkLayout(
          null,
          placement,
          cardWidth,
          measuredCardHeight,
          vw,
          vh,
        ),
      );
      return;
    }

    setSpotlight(nextSpotlight);
    setCoachmark(
      computeCoachmarkLayout(
        nextSpotlight,
        placement,
        cardWidth,
        measuredCardHeight,
        vw,
        vh,
      ),
    );
  }, [enabled, stepId, pathname, targetSelector, fallbackSelector, placement]);

  useEffect(() => {
    if (!enabled) {
      setSpotlight(null);
      return;
    }

    measureNow();

    // Multi-pass stabilization timers for route transitions, animations, and smooth scrolling
    const timers = [
      window.setTimeout(measureNow, 40),
      window.setTimeout(measureNow, 140),
      window.setTimeout(measureNow, 300),
      window.setTimeout(measureNow, 520),
    ];

    const handleScrollOrResize = () => {
      window.requestAnimationFrame(measureNow);
    };

    window.addEventListener('scroll', handleScrollOrResize, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        window.requestAnimationFrame(measureNow);
      });
      const targetEl = findVisibleTarget(targetSelector, fallbackSelector);
      if (targetEl) {
        resizeObserver.observe(targetEl);
      }
      if (document.body) {
        resizeObserver.observe(document.body);
      }
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('scroll', handleScrollOrResize, {
        capture: true,
      });
      window.removeEventListener('resize', handleScrollOrResize);
      resizeObserver?.disconnect();
    };
  }, [enabled, measureNow, targetSelector, fallbackSelector]);

  return {
    targetFound: spotlight !== null,
    isMobile,
    spotlight,
    coachmark,
    coachmarkRef,
    recalculate: measureNow,
  };
}
