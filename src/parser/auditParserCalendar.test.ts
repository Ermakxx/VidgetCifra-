import type { LessonTimeSlot } from './scheduleParser';
import {
  parseWeekResponses,
  ScheduleApiError,
} from './scheduleParser';
import { createZifraScheduleClient } from './zifraScheduleClient';

const times: LessonTimeSlot[] = [
  { lessonNumber: 1, startTime: '08:30', endTime: '09:45' },
  { lessonNumber: 4, startTime: '13:15', endTime: '14:30' },
];
const emptyWeek = [[], [], [], [], [], [], []];

describe('audit: parser calendar validation and year/leap transitions', () => {
  it('rejects impossible calendar dates instead of rolling them over', () => {
    expect(() =>
      parseWeekResponses(emptyWeek, { weekStart: '2026-02-30', times }),
    ).toThrow(ScheduleApiError);
    expect(() =>
      parseWeekResponses(emptyWeek, { weekStart: '2026-13-01', times }),
    ).toThrow(ScheduleApiError);
  });

  it('rejects invalid week starts in the HTTP client with a typed error', async () => {
    const client = createZifraScheduleClient({
      transport: {
        async postJson() {
          return { status: 200, body: [] };
        },
      },
      group: 'ИС-251',
      times,
    });

    await expect(client.fetchWeek('не-дата')).rejects.toBeInstanceOf(
      ScheduleApiError,
    );
  });

  it('builds a week across New Year and preserves leap day', () => {
    const newYear = parseWeekResponses(emptyWeek, {
      weekStart: '2026-12-28',
      times,
    });
    expect(newYear.weekEnd).toBe('2027-01-03');
    expect(newYear.days.map((day) => day.date)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);

    const leap = parseWeekResponses(emptyWeek, {
      weekStart: '2028-02-28',
      times,
    });
    expect(leap.days.map((day) => day.date)).toEqual([
      '2028-02-28',
      '2028-02-29',
      '2028-03-01',
      '2028-03-02',
      '2028-03-03',
      '2028-03-04',
      '2028-03-05',
    ]);
  });

  it('accepts leap day as a week start', () => {
    const leap = parseWeekResponses(emptyWeek, {
      weekStart: '2028-02-29',
      times,
    });
    expect(leap.days[0].date).toBe('2028-02-29');
  });
});
