import { describe, it, expect } from 'vitest';
import { effectScope } from 'vue';
import { startOfWeek } from 'date-fns';
import { useCalendar, weekIdFromDate, weekFromWeekId } from '../lib';

function inScope<R>(fn: () => R): R { return effectScope().run(fn)!; }

const july2026 = (opts = {}) => inScope(() => useCalendar({ initialDate: new Date(2026, 6, 1), today: new Date(2026, 6, 15), firstDayOfWeek: 1 })
  .useMonthlyCalendar(opts)).currentMonth.value;

describe('Month.weeks rows follow the week boundaries', () => {
  it('without fullWeeks, the first and last rows are partial', () => {
    // July 2026 starts on a Wednesday and ends on a Friday.
    const { weeks } = july2026({ fullWeeks: false });

    expect(weeks.map(w => w.days.map(x => x.date.getDate()))).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10, 11, 12],
      [13, 14, 15, 16, 17, 18, 19],
      [20, 21, 22, 23, 24, 25, 26],
      [27, 28, 29, 30, 31],
    ]);
  });

  it('every row holds days of a single week, numbered after it', () => {
    for (const fullWeeks of [false, true]) {
      for (const row of july2026({ fullWeeks }).weeks) {
        const starts = new Set(row.days.map(x => startOfWeek(x.date, { weekStartsOn: 1 }).getTime()));
        expect(starts.size).toBe(1);
        expect(row.weekNumber).toBe(weekFromWeekId(weekIdFromDate(row.days[0].date, { firstDayOfWeek: 1 })));
      }
    }
  });

  it('full weeks and fixed weeks still give whole rows', () => {
    expect(july2026().weeks.every(w => w.days.length === 7)).toBe(true);
    const fixed = july2026({ fixedWeeks: true }).weeks;
    expect(fixed).toHaveLength(6);
    expect(fixed.every(w => w.days.length === 7)).toBe(true);
  });
});
