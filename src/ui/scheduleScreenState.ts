import type { AuthProbeResult } from '../auth/authSession';
import type { WeekSchedule } from '../domain/schedule';
import type { SyncMetadata } from '../storage/syncMetadataRepository';
import { needsRelogin } from './scheduleViewModel';

/** Pure state machine for the main screen (tasks 7.1/7.2).
 * React only dispatches actions and renders the derived view models.
 */

export type ScreenPhase = 'loading' | 'ready' | 'refreshing';

export type NoticeTone = 'info' | 'success' | 'warning' | 'error';

export interface ScreenNotice {
  tone: NoticeTone;
  text: string;
  action?: 'relogin';
}

export interface ScheduleScreenState {
  phase: ScreenPhase;
  week?: WeekSchedule;
  metadata: SyncMetadata;
  group?: string;
  session?: AuthProbeResult;
  fromCache: boolean;
  notice?: ScreenNotice;
  authOpen: boolean;
}

export const initialScheduleScreenState: ScheduleScreenState = {
  phase: 'loading',
  metadata: { status: 'idle' },
  fromCache: false,
  authOpen: false,
};

export type ScheduleScreenAction =
  | {
      type: 'initialized';
      week?: WeekSchedule;
      metadata: SyncMetadata;
      group?: string;
    }
  | { type: 'init-failed'; message: string }
  | { type: 'refresh-started' }
  | {
      type: 'refresh-finished';
      week?: WeekSchedule;
      metadata: SyncMetadata;
      status: 'success' | 'error';
      fromCache: boolean;
      error?: string;
    }
  | { type: 'refresh-failed'; message: string }
  | { type: 'session-updated'; result: AuthProbeResult }
  | { type: 'group-updated'; group?: string }
  | { type: 'auth-opened' }
  | { type: 'auth-closed' }
  | { type: 'notice-dismissed' };

const OFFLINE_HINT = ' · показаны данные из кеша';

function initializedNotice(week: WeekSchedule | undefined): ScreenNotice {
  return week
    ? { tone: 'info', text: 'Расписание загружено из локального кеша' }
    : {
        tone: 'warning',
        text: 'Расписание ещё не загружено. Войдите и нажмите «Обновить».',
      };
}

function refreshNotice(action: {
  status: 'success' | 'error';
  fromCache: boolean;
  error?: string;
}): ScreenNotice {
  if (action.status === 'success') {
    if (action.fromCache) {
      return { tone: 'warning', text: 'Показаны сохранённые данные из кеша' };
    }
    return { tone: 'success', text: 'Расписание обновлено' };
  }
  const base = action.error ?? 'Не удалось обновить расписание';
  const text = action.fromCache ? `${base}${OFFLINE_HINT}` : base;
  return {
    tone: 'error',
    text,
    ...(needsRelogin(action.error) ? { action: 'relogin' as const } : {}),
  };
}

export function scheduleScreenReducer(
  state: ScheduleScreenState,
  action: ScheduleScreenAction,
): ScheduleScreenState {
  switch (action.type) {
    case 'initialized':
      return {
        ...state,
        phase: 'ready',
        ...(action.week ? { week: action.week } : {}),
        metadata: action.metadata,
        ...(action.group ? { group: action.group } : {}),
        fromCache: Boolean(action.week),
        notice: initializedNotice(action.week),
      };

    case 'init-failed':
      return {
        ...state,
        phase: 'ready',
        notice: { tone: 'error', text: action.message },
      };

    case 'refresh-started':
      return {
        ...state,
        phase: 'refreshing',
        notice: { tone: 'info', text: 'Обновляем расписание…' },
      };

    case 'refresh-finished':
      return {
        ...state,
        phase: 'ready',
        ...(action.week ? { week: action.week } : {}),
        metadata: action.metadata,
        fromCache: action.fromCache,
        notice: refreshNotice(action),
      };

    case 'refresh-failed':
      return {
        ...state,
        phase: 'ready',
        notice: { tone: 'error', text: action.message },
      };

    case 'session-updated': {
      const group = action.result.user?.group?.trim();
      return {
        ...state,
        session: action.result,
        ...(group ? { group } : {}),
      };
    }

    case 'group-updated':
      return {
        ...state,
        ...(action.group ? { group: action.group } : {}),
      };

    case 'auth-opened':
      return { ...state, authOpen: true };

    case 'auth-closed':
      return { ...state, authOpen: false };

    case 'notice-dismissed': {
      const { notice: _notice, ...rest } = state;
      return rest;
    }

    default:
      return state;
  }
}
