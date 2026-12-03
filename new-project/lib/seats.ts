import type { Course } from '@/lib/courses';

// Enrolled students and batch size, set per level / sub-level in the admin.
export type Seats = { enrolled: number; max: number; full: boolean };

type Seated = Pick<Course, 'levelPrices' | 'subLevelPrices'>;

function seats(v: { enrolled?: number; maxStudents?: number } | undefined): Seats {
  const enrolled = Math.max(0, Number(v?.enrolled) || 0);
  const max = Math.max(0, Number(v?.maxStudents) || 0);
  return { enrolled, max, full: max > 0 && enrolled >= max };
}

export const levelSeats = (course: Seated, level: string) => seats(course.levelPrices?.[level]);

// A sub-level has its own batch; it is also full when its level is full.
export function subLevelSeats(course: Seated, level: string, subLevel: string): Seats {
  const own = seats(course.subLevelPrices?.[level]?.[subLevel]);
  return levelSeats(course, level).full ? { ...own, full: true } : own;
}
