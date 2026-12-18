import realWeek from '../__fixtures__/zifra/week-2026-12-14-is-251.json';
import lessonTimesJson from '../__fixtures__/zifra/lesson-times.json';
import {
  parseDayResponse,
  parseWeekResponses,
  type LessonTimeSlot,
} from './scheduleParser';

const times = lessonTimesJson as LessonTimeSlot[];

describe('real zifra42 schedule.php response structure (ИС-251 week)', () => {
  it('parses the anonymized real week payload with site lesson times', () => {
    const week = parseWeekResponses(realWeek, {
      weekStart: '2026-12-14',
      times,
    });

    expect(week.weekStart).toBe('2026-12-14');
    expect(week.weekEnd).toBe('2026-12-20');
    expect(week.days.map((day) => day.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(week.days.map((day) => day.lessons.length)).toEqual([
      3, 4, 2, 3, 3, 4, 0,
    ]);

    expect(week.days[0].lessons[0]).toMatchObject({
      subject: 'Операционные системы и среды',
      room: '2306',
      start: '08:30',
      end: '09:45',
    });
    expect(week.days[0].lessons[0].subgroup).toBeUndefined();
    expect(week.days[0].lessons[0].format).toBeUndefined();
    expect(week.days[0].lessons[0].id).toBe('2026-12-14-1-1');

    expect(week.days[1].lessons.map((lesson) => lesson.subgroup)).toEqual([
      '1 подгруппа',
      undefined,
      undefined,
      '2 подгруппа',
    ]);

    // The real Wednesday has non-contiguous lesson numbers 5 and 6.
    expect(
      week.days[2].lessons.map((lesson) => [lesson.start, lesson.end]),
    ).toEqual([
      ['15:10', '16:25'],
      ['16:35', '17:50'],
    ]);

    // Saturday has self-study lessons with room "Дистант" and isOnline=false.
    expect(week.days[5].lessons).toHaveLength(4);
    expect(week.days[5].lessons[0]).toMatchObject({
      subject: 'СР Иностранный язык в профессиональной деятельности',
      room: 'Дистант',
      start: '08:30',
      end: '09:45',
    });
    expect(week.days[5].lessons[0].format).toBeUndefined();

    expect(week.days[6]).toEqual({ date: '2026-12-20', lessons: [] });
    expect(
      new Set(week.days.flatMap((day) => day.lessons.map((lesson) => lesson.id)))
        .size,
    ).toBe(19);
  });

  it('maps the real isOnline flag to the distance-learning format', () => {
    const day = parseDayResponse(
      [
        {
          number: 1,
          subject: 'Онлайн-лекция',
          groupName: '',
          teacher: 'Преподаватель 1',
          room: '',
          territory: 'г. Кемерово',
          subgroup: '',
          isOnline: true,
          link: 'https://j.zifra42.ru/dist/',
          date: '2026-12-18',
        },
      ],
      { date: '2026-12-18', times },
    );

    expect(day.lessons[0]).toMatchObject({
      subject: 'Онлайн-лекция',
      start: '08:30',
      end: '09:45',
      format: 'дистанционно',
    });
    expect(day.lessons[0].room).toBeUndefined();
  });
});
