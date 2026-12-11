import { describe, expect, test } from 'bun:test';
import {
  HEADER_TOP_ZONE_PX,
  nextHeaderScrollState,
  type HeaderScrollState,
} from './useScrollDirection';

const atTop: HeaderScrollState = {
  isScrollingDown: false,
  isVisible: true,
  lastScrollY: 0,
};

describe('nextHeaderScrollState', () => {
  test('stays visible through a load-time scroll settle near the top', () => {
    // Regression: mobile browsers settle scrollY a few dozen px down as
    // the page loads; that used to count as "scrolling down" and hide the
    // header at the top of the page.
    const settled = nextHeaderScrollState(atTop, 40);
    expect(settled.isVisible).toBe(true);
    expect(settled.isScrollingDown).toBe(false);
  });

  test('is visible at scroll position 0 and throughout the top zone', () => {
    expect(nextHeaderScrollState(atTop, 0).isVisible).toBe(true);
    expect(nextHeaderScrollState(atTop, HEADER_TOP_ZONE_PX).isVisible).toBe(true);
  });

  test('hides when scrolling down past the top zone', () => {
    const state = nextHeaderScrollState(atTop, HEADER_TOP_ZONE_PX);
    const hidden = nextHeaderScrollState(state, HEADER_TOP_ZONE_PX + 120);
    expect(hidden.isVisible).toBe(false);
    expect(hidden.isScrollingDown).toBe(true);
  });

  test('shows again when scrolling up', () => {
    const hidden: HeaderScrollState = {
      isScrollingDown: true,
      isVisible: false,
      lastScrollY: 600,
    };
    const shown = nextHeaderScrollState(hidden, 560);
    expect(shown.isVisible).toBe(true);
    expect(shown.isScrollingDown).toBe(false);
  });

  test('shows when returning to the top from deep in the page', () => {
    const hidden: HeaderScrollState = {
      isScrollingDown: true,
      isVisible: false,
      lastScrollY: 600,
    };
    expect(nextHeaderScrollState(hidden, 0).isVisible).toBe(true);
  });

  test('treats rubber-band overscroll as the top of the page', () => {
    const hidden: HeaderScrollState = {
      isScrollingDown: true,
      isVisible: false,
      lastScrollY: 300,
    };
    const bounced = nextHeaderScrollState(hidden, -25);
    expect(bounced.isVisible).toBe(true);
    expect(bounced.lastScrollY).toBe(0);
  });

  test('ignores movement within the threshold', () => {
    const state: HeaderScrollState = {
      isScrollingDown: false,
      isVisible: true,
      lastScrollY: 400,
    };
    expect(nextHeaderScrollState(state, 403)).toBe(state);
  });
});
