import type { ClassSession, Course } from '@/lib/courses';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Used for levels the admin hasn't set days for, by level position (Pakistan time).
const DEFAULT_LEVEL_SESSIONS: ClassSession[][] = [
  [
    { day: 'Mon', time: '19:00', durationMins: 90 },
    { day: 'Wed', time: '19:00', durationMins: 90 },
  ],
  [
    { day: 'Tue', time: '21:00', durationMins: 90 },
    { day: 'Thu', time: '21:00', durationMins: 90 },
  ],
  [{ day: 'Sat', time: '14:00', durationMins: 120 }],
];

// Pakistan Standard Time is UTC+5 all year (no daylight saving).
const PKT_OFFSET_HOURS = 5;

const isComplete = (s: ClassSession) => WEEK_DAYS.includes(s.day) && /^\d{1,2}:\d{2}$/.test(s.time);

/** Reads stored timing: per-day sessions, or the older single "days + time" format. */
export function parseSessions(raw: any): ClassSession[] {
  if (Array.isArray(raw?.sessions)) {
    // A row can cover several days at the same time; expand it to one session per day.
    return raw.sessions
      .flatMap((s: any) => {
        const days: unknown[] = Array.isArray(s?.days) ? s.days : s?.day ? [s.day] : [];
        return days.map((day) => ({
          day: String(day),
          time: String(s?.time ?? ''),
          durationMins: Number(s?.durationMins) || 0,
        }));
      })
      .filter(isComplete);
  }
  if (typeof raw?.time !== 'string' || raw.time === '') return [];
  const days = WEEK_DAYS.filter((d) => new RegExp(`\\b${d}`, 'i').test(String(raw.days ?? '')));
  return days.map((day) => ({ day, time: raw.time, durationMins: Number(raw.durationMins) || 0 })).filter(isComplete);
}

export function sessionsForLevel(course: Pick<Course, 'levels' | 'levelSchedules'>, level: string): ClassSession[] {
  const own = course.levelSchedules?.[level];
  if (own && own.length > 0) return own;
  const idx = course.levels.indexOf(level);
  return idx >= 0 ? DEFAULT_LEVEL_SESSIONS[idx] ?? [] : [];
}

// A sub-level's own days win; otherwise it follows its level.
export function sessionsForSubLevel(
  course: Pick<Course, 'levels' | 'levelSchedules' | 'subLevelSchedules'>,
  level: string,
  subLevel: string
): ClassSession[] {
  const own = course.subLevelSchedules?.[level]?.[subLevel];
  return own && own.length > 0 ? own : sessionsForLevel(course, level);
}

/** Converts Pakistan-time sessions to the visitor's timezone (the day can shift too). */
export function toLocalSessions(sessions: ClassSession[]): ClassSession[] {
  // Anchor to this week's Sunday so the visitor's current daylight-saving offset applies.
  const now = new Date();
  const sunday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - now.getUTCDay());
  return sessions.map((s) => {
    const [h, m] = s.time.split(':').map(Number);
    const date = new Date(sunday + ((WEEK_DAYS.indexOf(s.day) * 24 + h - PKT_OFFSET_HOURS) * 60 + m) * 60_000);
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      time: date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
      durationMins: s.durationMins,
    };
  });
}

export function localTimezoneLabel(): string {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  return tz.split('/').pop()?.replace('_', ' ') || 'Local';
}

export type SessionGroup = { days: string[]; time: string; durationMins: number };

/** Days sharing the same local time and duration, e.g. Mon, Wed, Fri at 7:00 PM. */
export function groupSessions(local: ClassSession[]): SessionGroup[] {
  const groups: SessionGroup[] = [];
  for (const s of local) {
    const g = groups.find((x) => x.time === s.time && x.durationMins === s.durationMins);
    if (g) {
      if (!g.days.includes(s.day)) g.days.push(s.day);
    } else {
      groups.push({ days: [s.day], time: s.time, durationMins: s.durationMins });
    }
  }
  for (const g of groups) g.days.sort((a, b) => WEEK_DAYS.indexOf(a) - WEEK_DAYS.indexOf(b));
  return groups;
}

/** "Mon, Wed 7:00 PM (90 mins); Tue 8:00 AM (60 mins)" for the cart and registration. */
export function sessionsSummary(local: ClassSession[]): string {
  return groupSessions(local)
    .map((g) => `${g.days.join(', ')} ${g.time}${g.durationMins ? ` (${g.durationMins} mins)` : ''}`)
    .join('; ');
}
