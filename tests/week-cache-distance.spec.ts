import { describe, it, expect } from 'vitest';
import { differenceInCalendarWeeks } from 'date-fns';
import { createNavigation } from '../lib/core/navigation';
import { useCalendar } from '../lib';
import { normalizeGlobalParameters } from '../lib/use-calendar';
import { generateWeek, makeNextWeekId, makePrevWeekId, weekIdFromDate } from '../lib/utils/week';
import type { WeekId } from '../lib/types';

/**
 * S3-07 — WeekId packs year * 100 + week, so two adjacent weeks across a New Year look
 * 49 apart to plain numeric subtraction. Eviction must rank by real week distance.
 */
describe('S3-07 — eviction ranks weeks by real distance, not by packed id', () => {
  const options = normalizeGlobalParameters({});
  const startOfWeekFor = (id: WeekId) => generateWeek(id, options).days[0].date;

  function weekNavigation (startId: WeekId, maxCacheSize: number) {
    return createNavigation<WeekId, { id: WeekId }>(
      startId,
      (id) => ({ id }),
      true,
      undefined,
      undefined,
      makeNextWeekId(options),
      makePrevWeekId(options),
      maxCacheSize,
      undefined,
      1,
      1,
      (a, b) => Math.abs(differenceInCalendarWeeks(startOfWeekFor(a), startOfWeekFor(b))),
    );
  }

  it('evicts the temporally farthest week when the cache overflows', () => {
    // Week of 2027-01-03, id 202702.
    const january = weekIdFromDate(new Date(2027, 0, 5), options);
    const nav = weekNavigation(january, 3);

    // 202652 and 202701: 2 and 1 real weeks before the current one, but 50 and 1 by packed id.
    const december = [weekIdFromDate(new Date(2026, 11, 22), options), weekIdFromDate(new Date(2026, 11, 29), options)];
    // 202711 and 202712: 9 and 10 real weeks after, and 9 and 10 by packed id.
    const march = [weekIdFromDate(new Date(2027, 2, 9), options), weekIdFromDate(new Date(2027, 2, 16), options)];

    const januaryStart = startOfWeekFor(january);
    const realDistance = (id: WeekId) => Math.abs(differenceInCalendarWeeks(startOfWeekFor(id), januaryStart));

    // The two metrics disagree: December looks farthest by packed id, March is farthest in fact.
    expect(Math.abs(december[0] - january)).toBeGreaterThan(Math.abs(march[1] - january));
    expect(realDistance(december[0])).toBeLessThan(realDistance(march[1]));

    // March first, so that the final insert has to choose between two already-cached weeks:
    // 202652 (2 weeks away) and 202711 (9 weeks away). Anything freshly inserted is protected.
    for (const id of [...march, ...december]) { nav.ensureCached(id); }

    const cached = nav.allPeriods.value.map(p => p.id);

    expect(cached).toContain(december[0]);
    expect(cached).not.toContain(march[0]);
  });

  it('keeps the current week whichever side of New Year it sits on', () => {
    const nav = weekNavigation(weekIdFromDate(new Date(2026, 11, 29), options), 4);

    for (let i = 0; i < 12; i++) {
      nav.next();
      expect(nav.currentPeriod.value).toBeDefined();
    }
    for (let i = 0; i < 12; i++) {
      nav.prev();
      expect(nav.currentPeriod.value).toBeDefined();
    }
  });
});

describe('S3-07 — the weekly composable uses the week distance', () => {
  it('a week just before New Year outlives a week ten weeks ahead', () => {
    const cal = useCalendar({ initialDate: new Date(2027, 0, 5) }).useWeeklyCalendar({ infinite: true });
    const january = cal.currentWeek.value.id;

    // Reach ten weeks forward, then come back and step one week before New Year.
    for (let i = 0; i < 10; i++) { cal.nextWeek(); }
    const march = cal.currentWeek.value.id;
    for (let i = 0; i < 10; i++) { cal.prevWeek(); }
    for (let i = 0; i < 3; i++) { cal.prevWeek(); }
    const december = cal.currentWeek.value.id;

    expect(Math.abs(december - january)).toBeGreaterThan(Math.abs(march - january));

    const cached = cal.weeks.value.map(w => w.id);
    expect(cached).toContain(december);
  });
});
