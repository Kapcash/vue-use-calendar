import { describe, it, expect, afterEach, vi } from 'vitest';
import { normalizeGlobalParameters } from '../lib/use-calendar';
import { useCalendar } from '../lib';

/** Zones on both sides of Greenwich, including a half-hour and a +14 offset. */
const ZONES = ['UTC', 'America/New_York', 'America/Santiago', 'Pacific/Kiritimati', 'Pacific/Niue', 'Asia/Kolkata'];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('S3-01 — a date-only string means that calendar day, locally', () => {
  describe.each(ZONES)('%s', (tz) => {
    it('startOn, minDate and maxDate land on the day that was written', () => {
      vi.stubEnv('TZ', tz);

      const options = normalizeGlobalParameters({
        startOn: '2026-05-10',
        minDate: '2026-05-01',
        maxDate: '2026-05-31',
      });

      expect(options.startOn.getFullYear()).toBe(2026);
      expect(options.startOn.getMonth()).toBe(4);
      expect(options.startOn.getDate()).toBe(10);
      expect(options.minDate!.getDate()).toBe(1);
      expect(options.maxDate!.getDate()).toBe(31);
    });

    it('a disabled date-only string greys out the day that was written', () => {
      vi.stubEnv('TZ', tz);

      const options = normalizeGlobalParameters({ disabled: ['2026-05-15'] });

      expect([...options.disabledIds]).toEqual(['2026-05-15']);
    });

    it('a date-only string agrees with the equivalent Date constructor', () => {
      vi.stubEnv('TZ', tz);

      const fromString = normalizeGlobalParameters({ startOn: '2026-05-10' }).startOn;
      const fromDate = normalizeGlobalParameters({ startOn: new Date(2026, 4, 10) }).startOn;

      expect(fromString.getTime()).toBe(fromDate.getTime());
    });

    it('the calendar built from a date-only string opens on that month', () => {
      vi.stubEnv('TZ', tz);

      const cal = useCalendar({ startOn: '2026-05-01' }).useMonthlyCalendar({ infinite: true });

      expect(cal.currentMonthAndYear.month).toBe(4);
      expect(cal.currentMonthAndYear.year).toBe(2026);
    });
  });

  it('a full ISO instant still means the local day containing that instant', () => {
    vi.stubEnv('TZ', 'America/New_York');

    // 2026-05-10T12:00:00Z is 08:00 on the 10th in New York
    const options = normalizeGlobalParameters({ startOn: '2026-05-10T12:00:00Z' });

    expect(options.startOn.getDate()).toBe(10);
  });

  it('a full ISO instant west of the date line falls on the following local day', () => {
    vi.stubEnv('TZ', 'Pacific/Kiritimati');

    // +14: 2026-05-10T12:00:00Z is 02:00 on the 11th
    const options = normalizeGlobalParameters({ startOn: '2026-05-10T12:00:00Z' });

    expect(options.startOn.getDate()).toBe(11);
  });

  it('a local-time ISO string is still local', () => {
    vi.stubEnv('TZ', 'America/New_York');

    const options = normalizeGlobalParameters({ startOn: '2026-05-10T00:30:00' });

    expect(options.startOn.getDate()).toBe(10);
  });
});
