'use client';

import { useEffect, useState } from 'react';
import { Clock, Calendar, Check, GraduationCap, BookOpen, Award } from 'lucide-react';
import type { Course } from '@/lib/courses';
import { useCurrency } from '@/components/providers/currency-provider';
import { SUBJECT_SEPARATOR, levelPriceFor, subLevelPriceFor } from '@/lib/pricing';
import { batchForLevel, batchForSubLevel, convertToLocal, type BatchSchedule } from '@/lib/schedule';

type LocalBatch = { days: string; time: string; tz: string; duration: number };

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
  // Keyed by level; computed after mount because it depends on the visitor's timezone.
  const [schedules, setSchedules] = useState<Record<string, LocalBatch> | null>(null);
  const { format, convert, currency } = useCurrency();

  // Keyed by level, and by "Level — Sub-level" for sub-levels.
  useEffect(() => {
    const out: Record<string, LocalBatch> = {};
    const toLocal = (b: BatchSchedule): LocalBatch => {
      const { time, tz } = convertToLocal(b.timeUTC);
      return { days: b.days, time, tz, duration: b.durationMins };
    };
    for (const level of course.levels) {
      const b = batchForLevel(course, level);
      if (b) out[level] = toLocal(b);
      for (const sub of course.subLevels?.[level] ?? []) {
        const sb = batchForSubLevel(course, level, sub);
        if (sb) out[`${level}${SUBJECT_SEPARATOR}${sub}`] = toLocal(sb);
      }
    }
    setSchedules(out);
  }, [course]);
  const anyBatch = schedules ? Object.values(schedules)[0] : undefined;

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
        <h2 className="font-display text-2xl font-bold text-white">Choose your level</h2>
      </div>
        <div className={`grid gap-4 sm:grid-cols-2 ${course.levels.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'}`}>
        {course.levels.map((level) => {
          const selected = selectedLevels.includes(level);
          const batch = schedules?.[level] ?? null;
          const Icon = levelIcons[level] ?? GraduationCap;
          const levelPrice = levelPriceFor(course, level);
          return (
            <button
              key={level}
              type="button"
              onClick={() => onToggleLevel(level)}
              className={`relative rounded-2xl border p-5 text-left transition-all duration-300 ${
                selected
                  ? 'border-transparent bg-gradient-to-br from-[#6b2f78] to-[#a855c4] text-white shadow-premium-lg'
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

              {batch && (
                <div className={`mt-4 border-t pt-3 pl-2 ${selected ? 'border-white/20' : 'border-border'}`}>
                  <div className="flex items-center gap-2">
                    <Clock className={`h-3.5 w-3.5 ${selected ? 'text-white/70' : 'text-[#b472cc]'}`} />
                    <span className={`text-[0.72rem] font-semibold uppercase tracking-wider ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>Batch Timing</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Calendar className={`h-3.5 w-3.5 ${selected ? 'text-white/60' : 'text-muted-foreground'}`} />
                      <span className={`text-[0.82rem] font-medium ${selected ? '' : 'text-foreground'}`}>{batch.days}</span>
                    </div>
                    <div className="text-right">
                      <div className={`text-[0.82rem] font-semibold ${selected ? '' : 'text-[#b472cc]'}`}>{batch.time}</div>
                      <div className={`text-[0.68rem] ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>{batch.duration} mins</div>
                    </div>
                  </div>
                </div>
              )}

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
            <h3 className="font-display text-xl font-bold text-white">Choose your subjects</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeSubLevels.map(({ level, sub, key }) => {
              const selected = selectedSubLevels.includes(key);
              const batch = schedules?.[key] ?? null;
              const { price: subPrice, originalPrice: subOriginal } = subLevelPriceFor(course, level, sub);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onToggleSubLevel(key)}
                  className={`relative rounded-2xl border p-5 text-left transition-all duration-300 ${
                    selected
                      ? 'border-transparent bg-gradient-to-br from-[#6b2f78] to-[#a855c4] text-white shadow-premium-lg'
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

                  {batch && (
                    <div className={`mt-4 border-t pt-3 pl-2 ${selected ? 'border-white/20' : 'border-border'}`}>
                      <div className="flex items-center gap-2">
                        <Clock className={`h-3.5 w-3.5 ${selected ? 'text-white/70' : 'text-[#b472cc]'}`} />
                        <span className={`text-[0.72rem] font-semibold uppercase tracking-wider ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>Batch Timing</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Calendar className={`h-3.5 w-3.5 ${selected ? 'text-white/60' : 'text-muted-foreground'}`} />
                          <span className={`text-[0.82rem] font-medium ${selected ? '' : 'text-foreground'}`}>{batch.days}</span>
                        </div>
                        <div className="text-right">
                          <div className={`text-[0.82rem] font-semibold ${selected ? '' : 'text-[#b472cc]'}`}>{batch.time}</div>
                          <div className={`text-[0.68rem] ${selected ? 'opacity-60' : 'text-muted-foreground'}`}>{batch.duration} mins</div>
                        </div>
                      </div>
                    </div>
                  )}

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

      {anyBatch && (
        <p className="mt-4 text-[0.78rem] text-white/50">
          Times shown in your local timezone ({anyBatch.tz}). Contact us on WhatsApp for other slots.
        </p>
      )}
    </div>
  );
}
