"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";

// A form field whose label is also the heading shown on the public website.
// The pencil renames it; an empty value keeps the default heading.
export function EditableHeadingField({
  heading,
  fallback,
  suffix,
  hint,
  onChange,
  children,
}: {
  heading?: string;
  fallback: string;
  suffix?: string;
  hint?: string;
  onChange: (value: string) => void;
  children?: React.ReactNode;
}) {
  const current = heading?.trim() || fallback;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);

  function startEditing() {
    setDraft(current);
    setEditing(true);
  }

  function save() {
    const value = draft.trim();
    onChange(value === fallback ? "" : value);
    setEditing(false);
  }

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5 min-h-[22px]">
        {editing ? (
          <>
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  save();
                } else if (e.key === "Escape") {
                  setEditing(false);
                }
              }}
              placeholder={fallback}
              aria-label="Heading shown on the website"
              className="h-6 flex-1 min-w-0 px-2 rounded-[5px] border border-accent text-[12px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            <button type="button" onClick={save} aria-label="Save heading" className="p-0.5 text-accent hover:text-accent-hover">
              <Check size={14} />
            </button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" className="p-0.5 text-ink-faint hover:text-ink">
              <X size={14} />
            </button>
          </>
        ) : (
          <>
            <span className="text-[12px] font-medium text-ink-soft">
              {current}
              {suffix && <span className="font-normal text-ink-faint"> {suffix}</span>}
            </span>
            <button
              type="button"
              onClick={startEditing}
              aria-label={`Rename heading "${current}"`}
              title="Rename the heading shown on the website"
              className="p-0.5 rounded text-ink-faint hover:text-accent"
            >
              <Pencil size={12} />
            </button>
          </>
        )}
      </div>
      {children}
      {hint && <p className="mt-1 text-[12px] text-ink-faint">{hint}</p>}
    </div>
  );
}
