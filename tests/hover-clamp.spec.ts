import { describe, it, expect, afterEach, vi } from 'vitest';
import { addDays } from 'date-fns';
import { useCalendar } from '../lib';

/** S3-08 — the hoverRange clamp must use date-fns, per AGENTS.md. */
const ZONES = ['UTC', 'America/Santiago', 'Australia/Lord_Howe', 'Asia/Beirut'];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('S3-08 — the hoverRange clamp lands on the same day as addDays', () => {
  describe.each(ZONES)('%s', (tz) => {
    it.each([2, 3, 7])('maxRange %s clamps to the addDays result', (maxRange) => {
      vi.stubEnv('TZ', tz);

      const anchor = new Date(2026, 8, 5);
      const cal = useCalendar({ startOn: anchor })
        .useMonthlyCalendar({ mode: 'range', maxRange, infinite: true });
      const day = (date: Date) => cal.days.value.find(d => d.date.getDate() === date.getDate() && d.date.getMonth() === date.getMonth())!;

      cal.listeners.selectRange(day(anchor));
      cal.listeners.hoverRange(day(new Date(2026, 8, 25)));

      const expectedLast = addDays(anchor, maxRange - 1);
      const hovered = cal.days.value.filter(d => d.state.hovered).map(d => d.id);

      expect(hovered).toContain(day(expectedLast).id);
      expect(hovered).not.toContain(day(addDays(anchor, maxRange)).id);
    });

    it('clamps backwards symmetrically', () => {
      vi.stubEnv('TZ', tz);

      const anchor = new Date(2026, 8, 25);
      const cal = useCalendar({ startOn: anchor })
        .useMonthlyCalendar({ mode: 'range', maxRange: 3, infinite: true });
      const day = (date: Date) => cal.days.value.find(d => d.date.getDate() === date.getDate() && d.date.getMonth() === date.getMonth())!;

      cal.listeners.selectRange(day(anchor));
      cal.listeners.hoverRange(day(new Date(2026, 8, 5)));

      const hovered = cal.days.value.filter(d => d.state.hovered).map(d => d.id);

      expect(hovered).toContain(day(addDays(anchor, -2)).id);
      expect(hovered).not.toContain(day(addDays(anchor, -3)).id);
    });
  });
});
