import type { WeekSchedule } from './schedule';
import { resolveScheduleState } from './scheduleCore';
import { currentWeekStart } from '../sync/scheduleSyncService';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function localDateOf(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

function mondayOf(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

describe('audit: timezone-aware timestamps and calendar edges', () => {
  it('resolves the local calendar day and time for ISO timestamps with an explicit offset', () => {
    const candidates = [
      { iso: '2026-12-31T23:30:00-10:00', rawDate: '2026-12-31' },
      { iso: '2027-01-01T00:30:00+14:00', rawDate: '2027-01-01' },
    ];
    const chosen = candidates.find(
      (candidate) => localDateOf(candidate.iso) !== candidate.rawDate,
    );
    expect(chosen).toBeDefined();
    const iso = chosen!.iso;
    const local = new Date(iso);
    const localDate = localDateOf(iso);
    const localMinutes = local.getHours() * 60 + local.getMinutes();
    const startHour = Math.floor(localMinutes / 60);
    const start = `${pad(startHour)}:00`;
    const endMinutes = Math.min(1439, startHour * 60 + 120);
    const end = `${pad(Math.floor(endMinutes / 60))}:${pad(endMinutes % 60)}`;

    const week: WeekSchedule = {
      weekStart: '2026-12-28',
      weekEnd: '2027-01-03',
      days: [
        {
          date: localDate,
          lessons: [
            {
              id: 'local-slot',
              subject: 'Локальный день',
              start,
              end,
            },
          ],
        },
      ],
    };

    const state = resolveScheduleState(week, iso);

    expect(state.kind).toBe('lesson');
    expect(state.title).toBe('Локальный день');
  });

  it('computes the ISO week from the local date of a timezone-aware timestamp', () => {
    const candidates = [
      { iso: '2026-12-20T23:30:00-10:00', rawDate: '2026-12-20' },
      { iso: '2026-12-21T00:30:00+14:00', rawDate: '2026-12-21' },
    ];
    const chosen = candidates.find(
      (candidate) =>
        mondayOf(localDateOf(candidate.iso)) !== mondayOf(candidate.rawDate),
    );
    expect(chosen).toBeDefined();

    expect(currentWeekStart(chosen!.iso)).toBe(
      mondayOf(localDateOf(chosen!.iso)),
    );
  });

  it('keeps calendar boundaries across 31 December -> 1 January and leap years', () => {
    const newYearWeek: WeekSchedule = {
      weekStart: '2026-12-28',
      weekEnd: '2027-01-03',
      days: [
        {
          date: '2026-12-31',
          lessons: [
            {
              id: 'ny-eve',
              subject: 'Старый год',
              start: '09:00',
              end: '10:30',
            },
          ],
        },
        {
          date: '2027-01-01',
          lessons: [
            {
              id: 'ny-day',
              subject: 'Новый год',
              start: '09:00',
              end: '10:30',
            },
          ],
        },
      ],
    };

    expect(resolveScheduleState(newYearWeek, '2026-12-31T09:30:00').title).toBe(
      'Старый год',
    );
    expect(resolveScheduleState(newYearWeek, '2027-01-01T09:30:00').title).toBe(
      'Новый год',
    );
    expect(currentWeekStart('2026-12-31T23:30:00')).toBe('2026-12-28');
    expect(currentWeekStart('2027-01-01T00:30:00')).toBe('2026-12-28');

    const leapWeek: WeekSchedule = {
      weekStart: '2028-02-28',
      weekEnd: '2028-03-05',
      days: [
        {
          date: '2028-02-29',
          lessons: [
            {
              id: 'leap-day',
              subject: 'Високосный день',
              start: '09:00',
              end: '10:30',
            },
          ],
        },
      ],
    };
    expect(
      resolveScheduleState(leapWeek, '2028-02-29T09:30:00').title,
    ).toBe('Високосный день');
    expect(currentWeekStart('2028-02-29T10:00:00')).toBe('2028-02-28');
  });
});
