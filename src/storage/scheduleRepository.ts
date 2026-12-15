import type { WeekSchedule } from '../domain/schedule';

/** Storage contract for snapshots of the schedule (SPEC.md 5.2).
 * Implementations must not depend on UI or network.
 */
export interface ScheduleRepository {
  replaceSnapshot(week: WeekSchedule): Promise<void>;
  getWeek(weekStart: string): Promise<WeekSchedule | undefined>;
  getLatest(): Promise<WeekSchedule | undefined>;
  listWeeks(): Promise<string[]>;
}

function cloneWeek(week: WeekSchedule): WeekSchedule {
  return JSON.parse(JSON.stringify(week)) as WeekSchedule;
}

/** Testable in-memory implementation; mirrors SQLite repository semantics. */
export class InMemoryScheduleRepository implements ScheduleRepository {
  private readonly weeks = new Map<string, WeekSchedule>();

  async replaceSnapshot(week: WeekSchedule): Promise<void> {
    this.weeks.set(week.weekStart, cloneWeek(week));
  }

  async getWeek(weekStart: string): Promise<WeekSchedule | undefined> {
    const stored = this.weeks.get(weekStart);
    return stored ? cloneWeek(stored) : undefined;
  }

  async getLatest(): Promise<WeekSchedule | undefined> {
    const starts = await this.listWeeks();
    const latest = starts[starts.length - 1];
    return latest ? this.getWeek(latest) : undefined;
  }

  async listWeeks(): Promise<string[]> {
    return [...this.weeks.keys()].sort();
  }
}
