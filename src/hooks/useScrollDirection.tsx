import { useState, useEffect, useRef } from 'react';

interface ScrollDirection {
  isScrollingDown: boolean;
  isVisible: boolean;
}

export interface HeaderScrollState extends ScrollDirection {
  lastScrollY: number;
}

/**
 * Distance from the top of the page (px) within which the header is always
 * shown. Matches the navbar height ($nav-height in navigation.scss).
 *
 * This used to be 10px, which hid the header on mobile page load: browsers
 * commonly settle the scroll position a few dozen px down as fonts/hero
 * media load (scroll anchoring, browser-chrome resize, overscroll bounce).
 * That settle fired a "scrolling down" event against the initial
 * lastScrollY of 0, hiding the header while the visitor was still
 * effectively at the top — they had to scroll down, then back up, to
 * reveal it.
 */
export const HEADER_TOP_ZONE_PX = 85;

export function nextHeaderScrollState(
  state: HeaderScrollState,
  rawScrollY: number,
  threshold: number = 5
): HeaderScrollState {
  // Clamp rubber-band overscroll (negative on iOS) to the top of the page.
  const currentScrollY = Math.max(0, rawScrollY);

  // Always show the header at (or near) the top of the page.
  if (currentScrollY <= HEADER_TOP_ZONE_PX) {
    return { isScrollingDown: false, isVisible: true, lastScrollY: currentScrollY };
  }

  // Only react once movement exceeds the threshold, so small jitter and
  // load-time settling don't toggle the header.
  if (Math.abs(currentScrollY - state.lastScrollY) <= threshold) {
    return state;
  }

  const isScrollingDown = currentScrollY > state.lastScrollY;
  return {
    isScrollingDown,
    isVisible: !isScrollingDown,
    lastScrollY: currentScrollY,
  };
}

export function useScrollDirection(threshold: number = 5): ScrollDirection {
  const [scrollState, setScrollState] = useState<HeaderScrollState>({
    isScrollingDown: false,
    isVisible: true,
    lastScrollY: 0,
  });
  const stateRef = useRef(scrollState);

  useEffect(() => {
    // Start from where the page actually is (scroll restoration, anchor
    // links, load-time settling) instead of assuming scrollY 0, and make
    // sure the header is visible if we mounted at the top.
    const initialScrollY = Math.max(0, window.scrollY);
    stateRef.current = {
      isScrollingDown: false,
      isVisible: initialScrollY <= HEADER_TOP_ZONE_PX,
      lastScrollY: initialScrollY,
    };
    setScrollState(stateRef.current);

    const handleScroll = () => {
      const next = nextHeaderScrollState(stateRef.current, window.scrollY, threshold);
      if (next !== stateRef.current) {
        stateRef.current = next;
        setScrollState(next);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [threshold]);

  return {
    isScrollingDown: scrollState.isScrollingDown,
    isVisible: scrollState.isVisible,
  };
}
