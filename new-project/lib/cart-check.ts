import type { Course } from '@/lib/courses';
import { SUBJECT_SEPARATOR } from '@/lib/pricing';
import { levelSeats, subLevelSeats } from '@/lib/seats';

// A cart line as saved in the visitor's browser: which course (by slug) and which
// level, or "Level — Sub-level". The admin can delete or unpublish a course, or
// remove a level / sub-level, while it still sits in someone's saved cart.
export type CartSelection = { slug: string; selectedLevel: string };

export type CartCheck =
  | { ok: true; course: Course; level: string; subLevel: string | null }
  | { ok: false; reason: 'course' | 'level' | 'subLevel' | 'full' };

/** Checks a saved cart line against the courses currently offered on the site. */
export function checkCartSelection(courses: Course[], item: CartSelection): CartCheck {
  const course = courses.find((c) => c.slug === item.slug);
  if (!course) return { ok: false, reason: 'course' };

  const [level, ...rest] = item.selectedLevel.split(SUBJECT_SEPARATOR);
  if (!course.levels.includes(level)) return { ok: false, reason: 'level' };

  if (rest.length === 0) {
    if (levelSeats(course, level).full) return { ok: false, reason: 'full' };
    return { ok: true, course, level, subLevel: null };
  }
  const subLevel = rest.join(SUBJECT_SEPARATOR);
  if (!(course.subLevels?.[level] ?? []).includes(subLevel)) return { ok: false, reason: 'subLevel' };
  if (subLevelSeats(course, level, subLevel).full) return { ok: false, reason: 'full' };
  return { ok: true, course, level, subLevel };
}

export const cartKey = (item: CartSelection) => `${item.slug}-${item.selectedLevel}`;
