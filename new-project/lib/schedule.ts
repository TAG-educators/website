import type { Course } from '@/lib/courses';

export type BatchSchedule = {
  days: string;
  timeUTC: string;
  durationMins: number;
};

// Used for levels the admin hasn't set a timing for, by level position.
const DEFAULT_BATCH_SCHEDULES: BatchSchedule[] = [
  { days: 'Mon & Wed', timeUTC: '14:00', durationMins: 90 },
  { days: 'Tue & Thu', timeUTC: '16:00', durationMins: 90 },
  { days: 'Sat', timeUTC: '09:00', durationMins: 120 },
];

// Pakistan Standard Time is UTC+5 all year (no daylight saving).
const PKT_OFFSET_HOURS = 5;

function pktToUtc(time: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hours = (Number(m[1]) - PKT_OFFSET_HOURS + 24) % 24;
  return `${String(hours).padStart(2, '0')}:${m[2]}`;
}

export function batchForLevel(course: Pick<Course, 'levels' | 'levelSchedules'>, level: string): BatchSchedule | null {
  const own = course.levelSchedules?.[level];
  const ownUtc = own?.time ? pktToUtc(own.time) : null;
  if (own && ownUtc) {
    return { days: own.days, timeUTC: ownUtc, durationMins: own.durationMins };
  }
  const idx = course.levels.indexOf(level);
  return idx >= 0 ? DEFAULT_BATCH_SCHEDULES[idx] ?? null : null;
}

// A sub-level's own timing wins; days/duration left blank borrow the level's.
export function batchForSubLevel(
  course: Pick<Course, 'levels' | 'levelSchedules' | 'subLevelSchedules'>,
  level: string,
  subLevel: string
): BatchSchedule | null {
  const levelBatch = batchForLevel(course, level);
  const own = course.subLevelSchedules?.[level]?.[subLevel];
  const ownUtc = own?.time ? pktToUtc(own.time) : null;
  if (!own || !ownUtc) return levelBatch;
  return {
    days: own.days || levelBatch?.days || '',
    timeUTC: ownUtc,
    durationMins: own.durationMins || levelBatch?.durationMins || 0,
  };
}

export function convertToLocal(timeUTC: string): { time: string; tz: string } {
  const [hours, minutes] = timeUTC.split(':').map(Number);
  const now = new Date();
  const utcDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hours, minutes));
  const time = utcDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  const tzShort = tz.split('/').pop()?.replace('_', ' ') || 'Local';
  return { time, tz: tzShort };
}
