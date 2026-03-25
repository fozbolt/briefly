import * as ExpoCalendar from 'expo-calendar';
import type { Task } from '../types';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const PHONE_INTEGRATIONS_KEY = 'briefly.phoneIntegrations.v1';

export type PhoneIntegrationId = 'phone-todos' | 'phone-schedule';
type PhonePermissionStatus = 'undetermined' | 'denied' | 'granted';

export interface PhoneIntegrationConnection {
  id: PhoneIntegrationId;
  connected: boolean;
  permission: PhonePermissionStatus;
  lastSyncedAt?: string;
  error?: string;
}

type PhoneIntegrationState = Record<PhoneIntegrationId, PhoneIntegrationConnection>;

type PermissionResponseLike = {
  granted?: boolean;
  status?: string;
};

type DeviceTaskCandidate = {
  id: string;
  title: string;
  subtitle: string;
  dueAt?: Date;
};

type CalendarRuntime = typeof ExpoCalendar & {
  default?: Record<string, unknown>;
};

function getCalendarRuntime(): CalendarRuntime {
  return ExpoCalendar as CalendarRuntime;
}

function getCalendarMethod<T extends (...args: any[]) => any>(
  Calendar: CalendarRuntime,
  name: string
): T | undefined {
  const direct = (Calendar as Record<string, unknown>)[name];
  if (typeof direct === 'function') {
    return direct as T;
  }
  const fallback = Calendar.default?.[name];
  if (typeof fallback === 'function') {
    return fallback as T;
  }
  return undefined;
}

function getEntityType(Calendar: CalendarRuntime, key: 'EVENT' | 'REMINDER'): string {
  const directEnum = (Calendar as any).EntityTypes?.[key];
  if (typeof directEnum === 'string') {
    return directEnum;
  }
  const fallbackEnum = (Calendar.default as any)?.EntityTypes?.[key];
  if (typeof fallbackEnum === 'string') {
    return fallbackEnum;
  }
  return key === 'EVENT' ? 'event' : 'reminder';
}

function createDefaultState(): PhoneIntegrationState {
  return {
    'phone-schedule': {
      id: 'phone-schedule',
      connected: false,
      permission: 'undetermined',
    },
    'phone-todos': {
      id: 'phone-todos',
      connected: false,
      permission: 'undetermined',
    },
  };
}

function normalizePermission(status?: string): PhonePermissionStatus {
  if (status === 'granted' || status === 'denied' || status === 'undetermined') {
    return status;
  }
  return 'undetermined';
}

function isPermissionGranted(permission: PermissionResponseLike): boolean {
  return permission.granted === true || permission.status === 'granted';
}

function toDate(value?: string | Date | null): Date | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

function formatTaskTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function normalizeState(raw: unknown): PhoneIntegrationState {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const parsed = raw as Partial<Record<PhoneIntegrationId, Partial<PhoneIntegrationConnection>>>;
  const next = createDefaultState();
  (Object.keys(next) as PhoneIntegrationId[]).forEach((id) => {
    const current = parsed[id];
    if (!current || typeof current !== 'object') {
      return;
    }
    next[id] = {
      ...next[id],
      ...current,
      id,
      connected: Boolean(current.connected),
      permission: normalizePermission(current.permission),
      error: current.error?.trim() || undefined,
      lastSyncedAt: current.lastSyncedAt,
    };
  });

  return next;
}

async function readState(): Promise<PhoneIntegrationState> {
  const raw = await storageGetItem(PHONE_INTEGRATIONS_KEY);
  if (!raw) {
    return createDefaultState();
  }
  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

async function writeState(state: PhoneIntegrationState): Promise<void> {
  await storageSetItem(PHONE_INTEGRATIONS_KEY, JSON.stringify(state));
}

async function upsertConnection(
  id: PhoneIntegrationId,
  update: Partial<PhoneIntegrationConnection>
): Promise<PhoneIntegrationConnection> {
  const state = await readState();
  state[id] = {
    ...state[id],
    ...update,
    id,
    connected: Boolean(update.connected ?? state[id].connected),
    permission: normalizePermission(update.permission ?? state[id].permission),
    error: update.error?.trim() || undefined,
  };
  await writeState(state);
  return state[id];
}

function buildCalendarPermissionDeniedError(): Error {
  return new Error(
    'Calendar permission denied. Enable it in iOS Settings > Briefly > Calendars.'
  );
}

function buildCalendarUnavailableError(cause?: unknown): Error {
  const base =
    'Calendar permissions are unavailable in this runtime. Reload Expo Go and try again, or use a development build.';
  const detail = cause instanceof Error ? cause.message.trim() : '';
  return new Error(detail ? `${base} (${detail})` : base);
}

function buildRemindersPermissionDeniedError(): Error {
  return new Error(
    'Reminders permission denied. Enable it in iOS Settings > Briefly > Reminders.'
  );
}

function buildRemindersUnavailableError(cause?: unknown): Error {
  const base =
    'Reminders are unavailable on this device/runtime. Use iOS with Expo Go or a development build.';
  const detail = cause instanceof Error ? cause.message.trim() : '';
  return new Error(detail ? `${base} (${detail})` : base);
}

export async function getPhoneIntegrationConnections(): Promise<PhoneIntegrationState> {
  return readState();
}

export async function connectPhoneIntegration(
  id: PhoneIntegrationId
): Promise<PhoneIntegrationConnection> {
  const Calendar = getCalendarRuntime();

  if (id === 'phone-schedule') {
    const requestCalendarPermissions =
      getCalendarMethod<() => Promise<PermissionResponseLike>>(
        Calendar,
        'requestCalendarPermissionsAsync'
      ) ??
      getCalendarMethod<() => Promise<PermissionResponseLike>>(
        Calendar,
        'requestPermissionsAsync'
      );

    if (!requestCalendarPermissions) {
      await upsertConnection(id, {
        connected: false,
        error: 'Calendar permission API unavailable',
      });
      throw buildCalendarUnavailableError();
    }

    const permission = await requestCalendarPermissions();
    if (!isPermissionGranted(permission)) {
      await upsertConnection(id, {
        connected: false,
        permission: normalizePermission(permission.status),
        error: 'Calendar permission denied',
      });
      throw buildCalendarPermissionDeniedError();
    }

    return upsertConnection(id, {
      connected: true,
      permission: 'granted',
      lastSyncedAt: new Date().toISOString(),
      error: undefined,
    });
  }

  try {
    const requestRemindersPermissions = getCalendarMethod<
      () => Promise<PermissionResponseLike>
    >(Calendar, 'requestRemindersPermissionsAsync');

    if (!requestRemindersPermissions) {
      await upsertConnection(id, {
        connected: false,
        error: 'Reminders permission API unavailable',
      });
      throw buildRemindersUnavailableError();
    }

    const permission = await requestRemindersPermissions();
    if (!isPermissionGranted(permission)) {
      await upsertConnection(id, {
        connected: false,
        permission: normalizePermission(permission.status),
        error: 'Reminders permission denied',
      });
      throw buildRemindersPermissionDeniedError();
    }

    return upsertConnection(id, {
      connected: true,
      permission: 'granted',
      lastSyncedAt: new Date().toISOString(),
      error: undefined,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('denied')) {
      throw error;
    }
    await upsertConnection(id, {
      connected: false,
      error: 'Reminders unavailable on this platform',
    });
    throw buildRemindersUnavailableError(error);
  }
}

export async function disconnectPhoneIntegration(id: PhoneIntegrationId): Promise<void> {
  await upsertConnection(id, {
    connected: false,
    error: undefined,
  });
}

async function getCalendarIds(
  Calendar: CalendarRuntime,
  entityType: string
): Promise<string[]> {
  const getCalendarsAsync = getCalendarMethod<
    (entityType: string) => Promise<Array<{ id?: string }>>
  >(Calendar, 'getCalendarsAsync');
  if (!getCalendarsAsync) {
    return [];
  }
  const calendars = await getCalendarsAsync(entityType);
  return calendars
    .map((item) => item.id)
    .filter((id): id is string => typeof id === 'string' && id.length > 0);
}

async function readCalendarEventTasks(
  Calendar: CalendarRuntime,
  from: Date,
  to: Date
): Promise<DeviceTaskCandidate[]> {
  const calendarIds = await getCalendarIds(Calendar, getEntityType(Calendar, 'EVENT'));
  if (calendarIds.length === 0) {
    return [];
  }

  const getEventsAsync = getCalendarMethod<
    (calendarIds: string[], from: Date, to: Date) => Promise<Array<Record<string, unknown>>>
  >(Calendar, 'getEventsAsync');
  if (!getEventsAsync) {
    return [];
  }
  const events = await getEventsAsync(calendarIds, from, to);
  const mapped: DeviceTaskCandidate[] = [];
  events.forEach((event) => {
    const dueAt = toDate(event.startDate as string | Date | null | undefined);
    if (!dueAt) {
      return;
    }
    mapped.push({
      id: `calendar:${String(event.id ?? Math.random().toString(36).slice(2))}`,
      title:
        (typeof event.title === 'string' ? event.title.trim() : '') || 'Calendar event',
      subtitle:
        (typeof event.location === 'string' ? event.location.trim() : '') ||
        (typeof event.notes === 'string' ? event.notes.trim() : '') ||
        'Imported from your phone calendar',
      dueAt,
    });
  });
  return mapped;
}

async function readReminderTasks(
  Calendar: CalendarRuntime
): Promise<DeviceTaskCandidate[]> {
  const calendarIds = await getCalendarIds(Calendar, getEntityType(Calendar, 'REMINDER'));
  if (calendarIds.length === 0) {
    return [];
  }

  const getRemindersAsync = getCalendarMethod<
    (
      calendarIds: string[],
      status: null,
      startDate: null,
      endDate: null
    ) => Promise<Array<Record<string, unknown>>>
  >(Calendar, 'getRemindersAsync');
  if (!getRemindersAsync) {
    throw buildRemindersUnavailableError();
  }

  const reminders = await getRemindersAsync(calendarIds, null, null, null);
  const now = new Date();
  const fourteenDaysOut = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const candidates: DeviceTaskCandidate[] = [];

  reminders
    .filter((reminder) => !Boolean(reminder.completed))
    .forEach((reminder) => {
      const dueAt =
        toDate(
          (reminder.dueDate as string | Date | null | undefined) ??
            (reminder.startDate as string | Date | null | undefined) ??
            null
        ) ?? undefined;

      if (!dueAt || dueAt < now || dueAt > fourteenDaysOut) {
        return;
      }

      candidates.push({
        id: `reminder:${String(reminder.id ?? Math.random().toString(36).slice(2))}`,
        title:
          (typeof reminder.title === 'string' ? reminder.title.trim() : '') || 'Reminder',
        subtitle:
          (typeof reminder.notes === 'string' ? reminder.notes.trim() : '') ||
          (typeof reminder.location === 'string' ? reminder.location.trim() : '') ||
          'Scheduled reminder',
        dueAt,
      });
    });

  return candidates;
}

function toTask(candidate: DeviceTaskCandidate): Task {
  return {
    id: candidate.id,
    title: candidate.title,
    subtitle: candidate.subtitle,
    time: candidate.dueAt ? formatTaskTime(candidate.dueAt) : '',
    done: false,
    dueAt: candidate.dueAt?.toISOString(),
    source: candidate.id.startsWith('reminder:') ? 'reminder' : 'calendar',
  };
}

async function getCalendarRuntimeTasks(): Promise<DeviceTaskCandidate[]> {
  const state = await readState();
  if (!state['phone-schedule'].connected) {
    return [];
  }

  const Calendar = getCalendarRuntime();
  const now = new Date();
  const sevenDaysOut = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  try {
    const tasks = await readCalendarEventTasks(Calendar, now, sevenDaysOut);
    await upsertConnection('phone-schedule', {
      lastSyncedAt: new Date().toISOString(),
      error: undefined,
    });
    return tasks;
  } catch {
    await upsertConnection('phone-schedule', {
      connected: false,
      error: 'Calendar sync failed',
    });
    return [];
  }
}

async function getReminderRuntimeTasks(): Promise<DeviceTaskCandidate[]> {
  const state = await readState();
  if (!state['phone-todos'].connected) {
    return [];
  }

  const Calendar = getCalendarRuntime();
  try {
    const tasks = await readReminderTasks(Calendar);
    await upsertConnection('phone-todos', {
      lastSyncedAt: new Date().toISOString(),
      error: undefined,
    });
    return tasks;
  } catch {
    await upsertConnection('phone-todos', {
      connected: false,
      error: 'Reminders sync failed',
    });
    return [];
  }
}

export async function fetchPhoneCalendarTasks(limit = 8): Promise<Task[]> {
  const tasks = await getCalendarRuntimeTasks();
  return tasks.slice(0, Math.max(1, limit)).map(toTask);
}

export async function fetchPhoneReminderTasks(limit = 8): Promise<Task[]> {
  const tasks = await getReminderRuntimeTasks();
  return tasks.slice(0, Math.max(1, limit)).map(toTask);
}

export async function fetchPhoneUpcomingTasks(limit = 8): Promise<Task[]> {
  const [calendarTasks, reminderTasks] = await Promise.all([
    getCalendarRuntimeTasks(),
    getReminderRuntimeTasks(),
  ]);
  const tasks: DeviceTaskCandidate[] = [...calendarTasks, ...reminderTasks];

  if (tasks.length === 0) {
    return [];
  }

  const now = new Date();
  const fallbackTimestamp = now.getTime() + 365 * 24 * 60 * 60 * 1000;
  tasks.sort(
    (left, right) =>
      (left.dueAt?.getTime() ?? fallbackTimestamp) -
      (right.dueAt?.getTime() ?? fallbackTimestamp)
  );

  return tasks.slice(0, Math.max(1, limit)).map(toTask);
}

export async function clearPhoneIntegrationsForTests(): Promise<void> {
  await storageRemoveItem(PHONE_INTEGRATIONS_KEY);
}

export async function setPhoneIntegrationConnectionForTests(
  id: PhoneIntegrationId,
  update: Partial<PhoneIntegrationConnection>
): Promise<void> {
  await upsertConnection(id, update);
}
