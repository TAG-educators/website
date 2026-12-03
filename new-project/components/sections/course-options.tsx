'use client';

import { useEffect, useMemo, useState } from 'react';
import { Clock, Calendar, Check, GraduationCap, BookOpen, Award, Users } from 'lucide-react';
import { courseHeading, type Course } from '@/lib/courses';
import { useCurrency } from '@/components/providers/currency-provider';
import { SUBJECT_SEPARATOR, levelPriceFor, subLevelPriceFor } from '@/lib/pricing';
import type { ClassSession } from '@/lib/courses';
import { groupSessions, localTimezoneLabel, sessionsForLevel, sessionsForSubLevel, toLocalSessions } from '@/lib/schedule';
import { levelSeats, subLevelSeats, type Seats } from '@/lib/seats';

const levelIcons: Record<string, typeof GraduationCap> = {
  'O Level/IGCSE': GraduationCap,
  'AS Level': BookOpen,
  'A2 Level': Award,
  'A Level': Award,
};

export function CourseOptions({
  course,
  selectedLevels,
  onToggleLevel,
  selectedSubLevels,
  onToggleSubLevel,
}: {
  course: Course;
  selectedLevels: string[];
  onToggleLevel: (level: string) => void;
  selectedSubLevels: string[];
  onToggleSubLevel: (subLevel: string) => void;
}) {
  // Class days in the visitor's timezone, keyed by level and by "Level — Sub-level".
  // Computed after mount because it depends on the visitor's timezone.
  const [schedules, setSchedules] = useState<Record<string, ClassSession[]> | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const { format, convert, currency } = useCurrency();
  // The full batch the visitor last tried to pick (shows the "batch is full" message on that card).
  const [fullNotice, setFullNotice] = useState<string | null>(null);

  // Pakistan-time schedules, rendered invisibly until the local times are ready so
  // the cards already have their final height on the first paint.
  const pktSchedules = useMemo(() => buildSchedules(course, (s) => s), [course]);
  useEffect(() => {
    setSchedules(buildSchedules(course, toLocalSessions));
    setTimezone(localTimezoneLabel());
  }, [course]);
  const shownSchedules = schedules ?? pktSchedules;
  const pending = !schedules;
  const hasAnyTiming = Object.values(shownSchedules).some((s) => s.length > 0);

  // One card per (level, sub-level); the key matches the cart label "Level — Sub-level".
  const activeSubLevels = selectedLevels.flatMap((level) =>
    (course.subLevels?.[level] ?? []).map((sub) => ({ level, sub, key: `${level}${SUBJECT_SEPARATOR}${sub}` }))
  );
  const showLevelOnSubCards = selectedLevels.filter((l) => (course.subLevels?.[l]?.length ?? 0) > 0).length > 1;

  return (
    <div className="mb-16">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#b472cc] text-xs font-bold text-white">
          1
        </span>
        <h2 className="font-display text-2xl font-bold text-white">{courseHeading(course, 'chooseLevel', 'Choose your level')}</h2>
      </div>
        <div className={`grid gap-4 sm:grid-cols-2 ${course.levels.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'}`}>
        {course.levels.map((level) => {
          const selected = selectedLevels.includes(level);
          const Icon = levelIcons[level] ?? GraduationCap;
          const levelPrice = levelPriceFor(course, level);
          const seats = levelSeats(course, level);
          const blocked = seats.full && !selected;
          return (
            <button
              key={level}
              type="button"
              onClick={() => {
                if (blocked) return setFullNotice(level);
                setFullNotice(null);
                onToggleLevel(level);
              }}
              aria-disabled={blocked || undefined}
              className={`relative rounded-2xl border p-5 text-left transition-all duration-300 ${
                selected
                  ? 'border-transparent bg-gradient-to-br from-[#6b2f78] to-[#a855c4] text-white shadow-premium-lg'
                  : blocked
                  ? 'cursor-not-allowed border-border bg-white text-foreground opacity-80'
                  : 'border-border bg-white text-foreground hover:border-[#b472cc]/60 hover:shadow-premium'
              }`}
            >
              <span
                className={`absolute left-0 top-5 bottom-5 w-1 rounded-r-full transition-all ${
                  selected ? 'bg-white/40' : 'bg-[#b472cc]/30'
                }`}
              />

              <div className="flex items-center justify-between gap-3 pl-2">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    selected ? 'bg-white/20' : 'bg-[#b472cc]/10'
                  }`}>
                    <Icon className={`h-4.5 w-4.5 ${selected ? 'text-white' : 'text-[#b472cc]'}`} />
                  </span>
                  <span className="text-lg font-bold">{level}</span>
                </div>
                {selected && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25">
                    <Check className="h-3.5 w-3.5 text-white" />
                  </span>
                )}
              </div>

              <span className={`mt-2 block pl-2 text-sm ${selected ? 'text-white/80' : 'text-muted-foreground'}`}>
                Live {course.name} classes and exam preparation.
              </span>

              <EnrolledStudents seats={seats} selected={selected} blocked={blocked} />
              {blocked && fullNotice === level && <FullMessage />}

              <BatchTiming sessions={shownSchedules[level]} selected={selected} pending={pending} />

              {/* Price */}
              <div className={`mt-4 border-t pt-3 pl-2 ${selected ? 'border-white/20' : 'border-border'}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[0.72rem] font-semibold uppercase tracking-wider ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>Price</span>
                  <span className="rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider" style={selected ? { background: 'rgba(255,255,255,0.2)', color: '#fff' } : { background: 'rgba(107,47,120,0.1)', color: '#b472cc' }}>
                    Save {format(levelPrice.originalPrice - levelPrice.price)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className={`text-[0.82rem] line-through ${selected ? 'text-white/40' : 'text-muted-foreground'}`}>{format(levelPrice.originalPrice)}</span>
                  <span className={`text-[1.1rem] font-bold ${selected ? 'text-white' : 'text-foreground'}`}>{format(levelPrice.price)}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Sub-levels */}
      {activeSubLevels.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#b472cc] text-xs font-bold text-white">
              1b
            </span>
            <h3 className="font-display text-xl font-bold text-white">{courseHeading(course, 'chooseSubLevel', 'Choose your subjects')}</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeSubLevels.map(({ level, sub, key }) => {
              const selected = selectedSubLevels.includes(key);
              const { price: subPrice, originalPrice: subOriginal } = subLevelPriceFor(course, level, sub);
              const seats = subLevelSeats(course, level, sub);
              const blocked = seats.full && !selected;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (blocked) return setFullNotice(key);
                    setFullNotice(null);
                    onToggleSubLevel(key);
                  }}
                  aria-disabled={blocked || undefined}
                  className={`relative rounded-2xl border p-5 text-left transition-all duration-300 ${
                    selected
                      ? 'border-transparent bg-gradient-to-br from-[#6b2f78] to-[#a855c4] text-white shadow-premium-lg'
                      : blocked
                      ? 'cursor-not-allowed border-border bg-white text-foreground opacity-80'
                      : 'border-border bg-white text-foreground hover:border-[#b472cc]/60 hover:shadow-premium'
                  }`}
                >
                  <span
                    className={`absolute left-0 top-5 bottom-5 w-1 rounded-r-full transition-all ${
                      selected ? 'bg-white/40' : 'bg-[#b472cc]/30'
                    }`}
                  />

                  <div className="flex items-center justify-between gap-3 pl-2">
                    <span className="text-base font-bold">{sub}</span>
                    {selected && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25">
                        <Check className="h-3.5 w-3.5 text-white" />
                      </span>
                    )}
                  </div>

                  <span className={`mt-2 block pl-2 text-sm ${selected ? 'text-white/80' : 'text-muted-foreground'}`}>
                    {showLevelOnSubCards ? `${course.name} — ${level}` : `${course.name} — ${sub}`}
                  </span>

                  <EnrolledStudents seats={seats} selected={selected} blocked={blocked} />
                  {blocked && fullNotice === key && <FullMessage />}

                  <BatchTiming sessions={shownSchedules[key]} selected={selected} pending={pending} />

                  {/* Price */}
                  <div className={`mt-4 border-t pt-3 pl-2 ${selected ? 'border-white/20' : 'border-border'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[0.72rem] font-semibold uppercase tracking-wider ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>Price</span>
                      <span className="rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider" style={selected ? { background: 'rgba(255,255,255,0.2)', color: '#fff' } : { background: 'rgba(107,47,120,0.1)', color: '#b472cc' }}>
                        Save {format(subOriginal - subPrice)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className={`text-[0.82rem] line-through ${selected ? 'text-white/40' : 'text-muted-foreground'}`}>{format(subOriginal)}</span>
                      <span className={`text-[1.1rem] font-bold ${selected ? 'text-white' : 'text-foreground'}`}>{format(subPrice)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasAnyTiming && (
        <p className="mt-4 text-[0.78rem] text-white/50" style={timezone ? undefined : { visibility: 'hidden' }}>
          Times shown in your local timezone ({timezone ?? 'Local'}). Contact us on WhatsApp for other slots.
        </p>
      )}
    </div>
  );
}

// "Enrolled students: 25 / 30", set per level / sub-level in the admin; hidden when neither is set.
function EnrolledStudents({ seats, selected, blocked }: { seats: Seats; selected: boolean; blocked: boolean }) {
  if (seats.enrolled <= 0 && seats.max <= 0) return null;
  return (
    <span className={`mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 pl-2 text-[0.82rem] ${selected ? 'text-white/85' : 'text-muted-foreground'}`}>
      <Users className={`h-3.5 w-3.5 shrink-0 ${selected ? 'text-white/70' : 'text-[#b472cc]'}`} />
      Enrolled students:
      <span className={`font-semibold ${selected ? 'text-white' : seats.full ? 'text-red-600' : 'text-foreground'}`}>
        {seats.max > 0 ? `${seats.enrolled} / ${seats.max}` : seats.enrolled}
      </span>
      {blocked && <FullBadge />}
    </span>
  );
}

function FullBadge() {
  return (
    <span className="ml-1 shrink-0 whitespace-nowrap rounded-full bg-red-50 px-2.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-wider text-red-600">
      Batch full
    </span>
  );
}

// Shown on a full card after the visitor tries to pick it.
function FullMessage() {
  return (
    <span role="alert" className="mt-2 block pl-2 text-[0.82rem] font-medium text-red-600">
      This batch is full. Please choose another level or message us on WhatsApp to join the waiting list.
    </span>
  );
}

// One line per time slot: "Mon, Wed   7:00 PM · 90 mins".
function BatchTiming({ sessions, selected, pending }: { sessions: ClassSession[] | undefined; selected: boolean; pending: boolean }) {
  if (!sessions || sessions.length === 0) return null;
  const groups = groupSessions(sessions);
  return (
    <div
      className={`mt-4 border-t pt-3 pl-2 ${selected ? 'border-white/20' : 'border-border'}`}
      style={pending ? { visibility: 'hidden' } : undefined}
      aria-hidden={pending || undefined}
    >
      <div className="flex items-center gap-2">
        <Clock className={`h-3.5 w-3.5 ${selected ? 'text-white/70' : 'text-[#b472cc]'}`} />
        <span className={`text-[0.72rem] font-semibold uppercase tracking-wider ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>
          Batch Timing
        </span>
      </div>
      <ul className="mt-2 space-y-1">
        {groups.map((s, i) => (
          <li key={i} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <Calendar className={`h-3.5 w-3.5 shrink-0 ${selected ? 'text-white/60' : 'text-muted-foreground'}`} />
              <span className={`text-[0.82rem] font-medium ${selected ? '' : 'text-foreground'}`}>{s.days.join(', ')}</span>
            </span>
            <span className="text-right text-[0.82rem]">
              <span className={`font-semibold ${selected ? '' : 'text-[#b472cc]'}`}>{s.time}</span>
              {s.durationMins > 0 && (
                <span className={`text-[0.68rem] ${selected ? 'opacity-60' : 'text-muted-foreground'}`}> · {s.durationMins} mins</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Class times keyed by level and by "Level — Sub-level", converted with `convert`.
function buildSchedules(course: Course, convert: (s: ClassSession[]) => ClassSession[]) {
  const out: Record<string, ClassSession[]> = {};
  for (const level of course.levels) {
    out[level] = convert(sessionsForLevel(course, level));
    for (const sub of course.subLevels?.[level] ?? []) {
      out[`${level}${SUBJECT_SEPARATOR}${sub}`] = convert(sessionsForSubLevel(course, level, sub));
    }
  }
  return out;
}
