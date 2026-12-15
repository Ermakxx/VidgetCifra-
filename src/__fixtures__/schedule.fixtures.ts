import type { WeekSchedule } from '../domain/schedule';

/** Synthetic fixtures based on the scenarios from SPEC.md 6.1.
 *
 * Times are fixture data only — not hard-coded business rules. When real
 * server responses are captured (5.1/5.3), these fixtures will be replaced
 * or supplemented with anonymised real data.
 */
export const weekWithLessonsAndEmptyDayFixture: WeekSchedule = {
  weekStart: '2026-12-14',
  weekEnd: '2026-12-20',
  days: [
    {
      date: '2026-12-14',
      lessons: [
        {
          id: 'mon-1',
          subject: 'Математика',
          room: '101',
          start: '09:00',
          end: '10:30',
        },
        {
          id: 'mon-2',
          subject: 'История',
          room: '102',
          start: '10:45',
          end: '12:15',
        },
        {
          id: 'mon-3',
          subject: 'Информатика',
          room: '204',
          start: '12:30',
          end: '14:00',
        },
        {
          id: 'mon-4',
          subject: 'Английский язык',
          room: '103',
          start: '14:15',
          end: '15:45',
        },
      ],
    },
    {
      date: '2026-12-16',
      lessons: [],
    },
    {
      date: '2026-12-18',
      lessons: [
        {
          id: 'fri-1',
          subject: 'Физика',
          room: '305',
          start: '09:00',
          end: '10:30',
          subgroup: '1 п/г',
          format: 'дистанционно',
        },
        {
          id: 'fri-2',
          subject: 'Химия',
          room: '306',
          start: '10:45',
          end: '12:15',
          subgroup: '2 п/г',
        },
      ],
    },
  ],
};

export const emptyWeekFixture: WeekSchedule = {
  weekStart: '2026-12-21',
  weekEnd: '2026-12-27',
  days: [],
};
