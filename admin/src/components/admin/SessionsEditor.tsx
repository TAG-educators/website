"use client";

import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { WEEK_DAYS, type ScheduleSession } from "@/lib/types";

// Edits timing rows. Each row has one or more days sharing a time (Pakistan time)
// and duration; add more rows for days with a different time.
export function SessionsEditor({
  sessions,
  onChange,
  addLabel = "Add timing",
  emptyText,
}: {
  sessions: ScheduleSession[];
  onChange: (sessions: ScheduleSession[]) => void;
  addLabel?: string;
  emptyText?: string;
}) {
  function update(index: number, patch: Partial<ScheduleSession>) {
    onChange(sessions.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function toggleDay(index: number, day: string) {
    const days = sessions[index].days;
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    update(index, { days: WEEK_DAYS.filter((d) => next.includes(d)) });
  }

  function add() {
    const used = new Set(sessions.flatMap((s) => s.days));
    const nextDay = WEEK_DAYS.find((d) => !used.has(d));
    const last = sessions[sessions.length - 1];
    onChange([
      ...sessions,
      { days: nextDay ? [nextDay] : [], time: last?.time ?? "", durationMins: last?.durationMins ?? 90 },
    ]);
  }

  return (
    <div className="grid gap-2">
      {sessions.length === 0 && emptyText && <p className="text-[12px] text-ink-faint">{emptyText}</p>}
      {sessions.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_80px_28px] sm:grid-cols-[1fr_110px_80px_28px] gap-2 items-center">
          <div className="col-span-3 sm:col-span-1 flex flex-wrap gap-1" role="group" aria-label="Days">
            {WEEK_DAYS.map((d) => {
              const on = s.days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(i, d)}
                  aria-pressed={on}
                  className={`h-7 min-w-9 px-1.5 rounded-[5px] border text-[11px] font-medium transition-colors ${
                    on
                      ? "bg-accent text-white border-accent"
                      : "bg-white text-ink-soft border-border hover:border-accent hover:text-accent"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
          <Input
            type="time"
            value={s.time}
            onChange={(e) => update(i, { time: e.target.value })}
            aria-label={`${s.days.join(", ") || "Days"} time (Pakistan time)`}
          />
          <Input
            type="number"
            min="0"
            value={s.durationMins || ""}
            onChange={(e) => update(i, { durationMins: e.target.value === "" ? 0 : Number(e.target.value) })}
            placeholder="Mins"
            aria-label={`${s.days.join(", ") || "Days"} duration in minutes`}
          />
          <button
            type="button"
            onClick={() => onChange(sessions.filter((_, j) => j !== i))}
            aria-label="Remove this timing"
            className="p-1 text-ink-faint hover:text-danger"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="justify-self-start inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:text-accent-hover"
      >
        <Plus size={13} /> {addLabel}
      </button>
    </div>
  );
}
