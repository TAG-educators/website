// ============================================================
// TAG Admin â€” Courses data access (Supabase)
// All reads/writes for the `courses` table go through here.
// Maps between DB snake_case and TS camelCase.
// ============================================================

import { supabase } from "./supabase";
import { WEEK_DAYS } from "./types";
import type { Course, CourseSectionHeadings, Level, LevelPrice, LevelSchedule, ScheduleSession, Status, SubLevel } from "./types";

// ---------- DB row shape (snake_case from Supabase) ----------
interface CourseRow {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  long_description: string;
  levels: string[];
  level: string;
  subject: string;
  icon: string;
  image_query: string;
  category: string;
  topics: string[];
  what_you_will_learn: string[];
  benefits: string[];
  teacher_ids: string[];
  price: number;
  original_price: number;
  currency: string;
  status: string;
  featured: boolean;
  start_date: string | null;
  batch_size: number;
  sort_order?: number;
  level_prices?: Record<string, Partial<LevelPrice>> | null;
  sub_levels?: Record<string, (Partial<SubLevel> & LegacyTiming)[]> | null;
  level_schedules?: Record<string, Partial<LevelSchedule> & LegacyTiming> | null;
  section_headings?: CourseSectionHeadings | null;
  updated_at: string;
}

// Timing saved before per-day sessions: one "days" text with a single time.
interface LegacyTiming {
  days?: string;
  time?: string;
  durationMins?: number;
}

function parseSessions(raw: (Partial<LevelSchedule> & LegacyTiming) | null | undefined): ScheduleSession[] {
  if (Array.isArray(raw?.sessions)) {
    return raw.sessions.map((s) => {
      // Rows saved with a single "day" become a one-day list.
      const legacyDay = (s as { day?: string })?.day;
      const days = Array.isArray(s?.days) ? s.days.map(String) : legacyDay ? [String(legacyDay)] : [];
      return {
        days: WEEK_DAYS.filter((d) => days.includes(d)),
        time: String(s?.time ?? ""),
        durationMins: Number(s?.durationMins) || 0,
      };
    });
  }
  if (!raw?.time) return [];
  // "Mon & Wed" at one time becomes one row with those days.
  const days = WEEK_DAYS.filter((d) => new RegExp(`\\b${d}`, "i").test(String(raw.days ?? "")));
  return [{ days, time: String(raw.time), durationMins: Number(raw.durationMins) || 0 }];
}

function parseLevelSchedules(raw: CourseRow["level_schedules"]): Record<string, LevelSchedule> {
  const out: Record<string, LevelSchedule> = {};
  for (const [level, s] of Object.entries(raw ?? {})) {
    out[level] = { sessions: parseSessions(s) };
  }
  return out;
}

function parseSubLevels(raw: CourseRow["sub_levels"]): Record<string, SubLevel[]> {
  const out: Record<string, SubLevel[]> = {};
  for (const [level, list] of Object.entries(raw ?? {})) {
    if (!Array.isArray(list)) continue;
    out[level] = list
      .filter((s) => typeof s?.name === "string" && s.name.trim() !== "")
      .map((s) => ({
        name: s.name!.trim(),
        price: Number(s.price) || 0,
        originalPrice: Number(s.originalPrice) || 0,
        enrolled: Number(s.enrolled) || 0,
        maxStudents: Number(s.maxStudents) || 0,
        sessions: parseSessions(s),
      }));
  }
  return out;
}

// ---------- Mappers ----------
function parseLevelPrices(raw: CourseRow["level_prices"]): Record<string, LevelPrice> {
  const out: Record<string, LevelPrice> = {};
  for (const [level, v] of Object.entries(raw ?? {})) {
    out[level] = {
      price: Number(v?.price) || 0,
      originalPrice: Number(v?.originalPrice) || 0,
      enrolled: Number(v?.enrolled) || 0,
      maxStudents: Number(v?.maxStudents) || 0,
    };
  }
  return out;
}

function rowToCourse(row: CourseRow): Course {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    shortDescription: row.short_description ?? "",
    longDescription: row.long_description ?? "",
    levels: (row.levels?.length ? row.levels : [row.level]) as Level[],
    level: row.level as Level,
    subject: row.subject,
    icon: row.icon ?? "BookOpen",
    imageQuery: row.image_query ?? "",
    category: row.category ?? "Sciences",
    topics: row.topics ?? [],
    whatYouWillLearn: row.what_you_will_learn ?? [],
    benefits: row.benefits ?? [],
    teacherIds: row.teacher_ids ?? [],
    price: Number(row.price),
    originalPrice: Number(row.original_price ?? row.price),
    currency: row.currency,
    status: row.status as Status,
    featured: row.featured,
    startDate: row.start_date,
    batchSize: row.batch_size,
    sortOrder: row.sort_order ?? 0,
    levelPrices: parseLevelPrices(row.level_prices),
    subLevels: parseSubLevels(row.sub_levels),
    levelSchedules: parseLevelSchedules(row.level_schedules),
    sectionHeadings: row.section_headings ?? {},
    updatedAt: row.updated_at,
  };
}

function courseToRow(c: Partial<Course>): Partial<CourseRow> {
  const row: Partial<CourseRow> = {};
  if (c.title !== undefined) row.title = c.title;
  if (c.slug !== undefined) row.slug = c.slug;
  if (c.shortDescription !== undefined) row.short_description = c.shortDescription;
  if (c.longDescription !== undefined) row.long_description = c.longDescription;
  if (c.levels !== undefined) row.levels = c.levels;
  if (c.level !== undefined) row.level = c.level;
  if (c.subject !== undefined) row.subject = c.subject;
  if (c.icon !== undefined) row.icon = c.icon;
  if (c.imageQuery !== undefined) row.image_query = c.imageQuery;
  if (c.category !== undefined) row.category = c.category;
  if (c.topics !== undefined) row.topics = c.topics;
  if (c.whatYouWillLearn !== undefined) row.what_you_will_learn = c.whatYouWillLearn;
  if (c.benefits !== undefined) row.benefits = c.benefits;
  if (c.teacherIds !== undefined) row.teacher_ids = c.teacherIds;
  if (c.price !== undefined) row.price = c.price;
  if (c.originalPrice !== undefined) row.original_price = c.originalPrice;
  if (c.currency !== undefined) row.currency = c.currency;
  if (c.status !== undefined) row.status = c.status;
  if (c.featured !== undefined) row.featured = c.featured;
  if (c.startDate !== undefined) row.start_date = c.startDate;
  if (c.batchSize !== undefined) row.batch_size = c.batchSize;
  if (c.sortOrder !== undefined) row.sort_order = c.sortOrder;
  if (c.levelPrices !== undefined) row.level_prices = c.levelPrices;
  if (c.subLevels !== undefined) row.sub_levels = c.subLevels;
  if (c.levelSchedules !== undefined) row.level_schedules = c.levelSchedules;
  if (c.sectionHeadings !== undefined) row.section_headings = c.sectionHeadings;
  return row;
}

// ---------- API ----------
export async function fetchCourses(): Promise<{ data: Course[]; error: string | null }> {
  // Use a fresh fetch to avoid stale cached results
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const headers = { apikey: anonKey, Authorization: "Bearer " + anonKey };
  try {
    // Falls back to title order if the sort_order migration hasn't been run yet.
    let res = await fetch(`${supabaseUrl}/rest/v1/courses?select=*&order=sort_order.asc,title.asc`, {
      headers,
      cache: "no-store",
    });
    if (res.status === 400) {
      res = await fetch(`${supabaseUrl}/rest/v1/courses?select=*&order=title`, {
        headers,
        cache: "no-store",
      });
    }
    if (!res.ok) return { data: [], error: `HTTP ${res.status}` };
    const rows = (await res.json()) as CourseRow[];
    return { data: rows.map(rowToCourse), error: null };
  } catch (e) {
    return { data: [], error: e instanceof Error ? e.message : "Unknown error" };
  }
}

export async function fetchCourseById(
  id: string,
): Promise<{ data: Course | null; error: string | null }> {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("id", id)
    .single();
  if (error) return { data: null, error: error.message };
  return { data: rowToCourse(data as CourseRow), error: null };
}

export async function fetchCourseBySlug(
  slug: string,
): Promise<{ data: Course | null; error: string | null }> {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .single();
  if (error) return { data: null, error: error.message };
  return { data: rowToCourse(data as CourseRow), error: null };
}

export async function createCourse(
  c: Omit<Course, "id" | "updatedAt" | "sortOrder" | "levelPrices" | "subLevels" | "levelSchedules" | "sectionHeadings"> & {
    levelPrices?: Course["levelPrices"];
    subLevels?: Course["subLevels"];
    levelSchedules?: Course["levelSchedules"];
    sectionHeadings?: Course["sectionHeadings"];
  },
): Promise<{ data: Course | null; error: string | null }> {
  const row = courseToRow(c);
  // New courses go to the end of the list.
  const { data: last, error: lastErr } = await supabase
    .from("courses")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  if (!lastErr) row.sort_order = ((last?.[0] as { sort_order?: number } | undefined)?.sort_order ?? -1) + 1;
  const { data, error } = await supabase
    .from("courses")
    .insert(row)
    .select("*")
    .single();
  if (error) return { data: null, error: error.message };
  return { data: rowToCourse(data as CourseRow), error: null };
}

export async function updateCourse(
  id: string,
  patch: Partial<Course>,
): Promise<{ data: Course | null; error: string | null }> {
  const row = courseToRow(patch);
  const { data, error } = await supabase
    .from("courses")
    .update(row)
    .eq("id", id)
    .select("*")
    .single();
  if (error) return { data: null, error: error.message };
  return { data: rowToCourse(data as CourseRow), error: null };
}

export async function reorderCourses(
  updates: { id: string; sortOrder: number }[],
): Promise<{ error: string | null }> {
  const results = await Promise.all(
    updates.map((u) =>
      supabase.from("courses").update({ sort_order: u.sortOrder }).eq("id", u.id),
    ),
  );
  const failed = results.find((r) => r.error);
  return { error: failed?.error ? failed.error.message : null };
}

export async function deleteCourse(
  id: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  return { error: error ? error.message : null };
}
