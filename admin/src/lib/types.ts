// ============================================================
// TAG Admin — Shared types
// These mirror the Supabase schema we'll create later.
// Keep them here so UI and data layer share one source of truth.
// ============================================================

export type Status = "draft" | "published" | "archived";

export type Level = "O Level" | "A Level" | "AS Level" | "A2 Level" | "IGCSE";

export interface LevelPrice {
  price: number;
  originalPrice: number;
  // Shown on the level / sub-level card as "Enrolled students"; 0 hides it.
  enrolled?: number;
  // Batch size; when enrolled reaches it the card shows "Batch full". 0 = no limit.
  maxStudents?: number;
}

// One timing row: the same time on one or more days ("Mon".."Sun").
// time is Pakistan time "HH:MM" (24h).
export interface ScheduleSession {
  days: string[];
  time: string;
  durationMins: number;
}

// Batch timing for one level: each day has its own time and duration.
export interface LevelSchedule {
  sessions: ScheduleSession[];
}

// Headings on the public course page; blank means "use the default".
export interface CourseSectionHeadings {
  eyebrow?: string;
  chooseLevel?: string;
  chooseSubLevel?: string;
  whatYouLearn?: string;
  courseStructure?: string;
}

// A sub-level without its own sessions uses its level's timing.
export interface SubLevel extends LevelPrice, LevelSchedule {
  name: string;
}

export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export interface Course {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  longDescription: string;
  levels: Level[];
  level: Level;
  subject: string;
  icon: string;
  imageQuery: string;
  category: string;
  topics: string[];
  whatYouWillLearn: string[];
  benefits: string[];
  teacherIds: string[];
  price: number;
  originalPrice: number;
  currency: string;
  status: Status;
  featured: boolean;
  startDate: string | null;
  batchSize: number;
  sortOrder: number;
  levelPrices: Record<string, LevelPrice>;
  subLevels: Record<string, SubLevel[]>;
  levelSchedules: Record<string, LevelSchedule>;
  sectionHeadings: CourseSectionHeadings;
  updatedAt: string;
}

export interface Teacher {
  id: string;
  name: string;
  slug: string;
  photo: string | null;
  role: string;
  description: string;
  qualifications: string[];
  subjects: string[];
  levels: Level[];
  yearsExperience: number;
  cambridgeCertified: boolean;
  imageQuery: string;
  experience: string;
  expertise: string[];
  badges: string[];
  stats: { num: string; label: string }[];
  featured: boolean;
  sortOrder: number;
  sectionHeadings: TeacherSectionHeadings;
  updatedAt: string;
}

// Headings on the public faculty profile page; blank means "use the default".
export interface TeacherSectionHeadings {
  experience?: string;
  qualifications?: string;
  expertise?: string;
  coursesTaught?: string;
}

export interface Page {
  id: string;
  title: string;
  slug: string;
  status: Status;
  sections: number;
  updatedAt: string;
}

export interface Registration {
  id: string;
  studentName: string;
  parentName: string;
  email: string;
  phone: string;
  location: string;
  parentPhone: string;
  courses: string[];
  createdAt: string;
  status: "new" | "contacted" | "enrolled";
}

export interface ExamTimer {
  id: string;
  title: string;
  board: string;
  level: Level;
  subject: string;
  examDate: string; // ISO
  active: boolean;
  featured: boolean;
}

export interface Resource {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  type: "Notes" | "Past Paper" | "Solved Paper" | "Video" | "Guide" | "Link";
  subject: string;
  level: Level;
  topic: string;
  date: string;
  readTime: string;
  icon: string;
  url: string | null;
  featured: boolean;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  studentName: string;
  course: string;
  result: string;
  quote: string;
  featured: boolean;
  videoUrl: string | null;
  poster: string | null;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  alt: string;
  sizeKb: number;
  width: number;
  height: number;
  updatedAt: string;
}

export interface DashboardStat {
  label: string;
  value: string | number;
  hint?: string;
  trend?: { dir: "up" | "down" | "flat"; text: string };
}
