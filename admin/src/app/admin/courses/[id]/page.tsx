"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Trash2, Star, X, Plus } from "lucide-react";
import { fetchCourseById, createCourse, updateCourse, deleteCourse } from "@/lib/courses";
import { fetchTeachers } from "@/lib/teachers";
import type { Course, CourseSectionHeadings, Level, ScheduleSession, Status, SubLevel, Teacher } from "@/lib/types";
import { SessionsEditor } from "@/components/admin/SessionsEditor";
import { EditableHeadingField } from "@/components/ui/EditableHeadingField";
import { PageHeader } from "@/components/admin/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Field } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";

const LEVELS: Level[] = ["O Level", "A Level", "AS Level", "A2 Level", "IGCSE"];
const STATUSES: Status[] = ["draft", "published", "archived"];

function blankCourse(): Course {
  return {
    id: "",
    title: "",
    slug: "",
    shortDescription: "",
    longDescription: "",
    levels: ["O Level"],
    level: "O Level",
    subject: "",
    icon: "BookOpen",
    imageQuery: "",
    category: "Sciences",
    topics: [],
    whatYouWillLearn: [],
    benefits: [],
    teacherIds: [],
    price: 0,
    originalPrice: 0,
    currency: "PKR",
    status: "published",
    featured: false,
    startDate: null,
    batchSize: 12,
    sortOrder: 0,
    levelPrices: {},
    subLevels: {},
    levelSchedules: {},
    sectionHeadings: {},
    updatedAt: new Date().toISOString(),
  };
}

const HIDDEN_WHEN_EMPTY = "Click the pencil to rename this heading on the website. Hidden on the website when left empty.";

// Courses saved before per-level pricing only have one price; use it as each level's starting value.
function withLevelPriceDefaults(c: Course): Course {
  const levelPrices = { ...c.levelPrices };
  for (const l of c.levels) {
    if (!levelPrices[l]) levelPrices[l] = { price: c.price, originalPrice: c.originalPrice };
  }
  return { ...c, levelPrices };
}

function saveErrorMessage(error: string): string {
  if (error.includes("level_prices"))
    return "Couldn't save per-level prices. Run admin/supabase/add-course-level-prices.sql in Supabase first, then save again.";
  if (error.includes("section_headings"))
    return "Couldn't save the headings. Run admin/supabase/add-course-section-headings.sql in Supabase first, then save again.";
  if (error.includes("level_schedules"))
    return "Couldn't save batch timings. Run admin/supabase/add-course-level-schedules.sql in Supabase first, then save again.";
  if (error.includes("sub_levels"))
    return "Couldn't save sub-levels. Run admin/supabase/add-course-sub-levels.sql in Supabase first, then save again.";
  return error;
}

export default function CourseEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const isNew = id === "new";

  const [course, setCourse] = useState<Course>(blankCourse());
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load course + teachers list (for the teacher picker)
  useEffect(() => {
    const loadTeachers = fetchTeachers().then(({ data }) => setTeachers(data));

    if (isNew) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchCourseById(id).then(({ data, error }) => {
      if (error || !data) {
        setNotFound(true);
      } else {
        setCourse(withLevelPriceDefaults(data));
      }
      setLoading(false);
    });

    loadTeachers;
  }, [id, isNew]);

  function update<K extends keyof Course>(key: K, value: Course[K]) {
    setCourse((c) => ({ ...c, [key]: value }));
  }

  function updateLevelPrice(level: string, field: "price" | "originalPrice" | "enrolled" | "maxStudents", value: number) {
    setCourse((c) => ({
      ...c,
      levelPrices: {
        ...c.levelPrices,
        [level]: { ...(c.levelPrices[level] ?? { price: 0, originalPrice: 0 }), [field]: value },
      },
    }));
  }

  function setHeading(key: keyof CourseSectionHeadings, value: string) {
    setCourse((c) => ({ ...c, sectionHeadings: { ...c.sectionHeadings, [key]: value } }));
  }

  function setLevelSessions(level: string, sessions: ScheduleSession[]) {
    setCourse((c) => ({ ...c, levelSchedules: { ...c.levelSchedules, [level]: { sessions } } }));
  }

  function setSubLevels(level: string, list: SubLevel[]) {
    setCourse((c) => ({ ...c, subLevels: { ...c.subLevels, [level]: list } }));
  }

  function updateSubLevel(level: string, index: number, patch: Partial<SubLevel>) {
    const list = course.subLevels[level] ?? [];
    setSubLevels(level, list.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function toggleTeacher(teacherId: string) {
    setCourse((c) => ({
      ...c,
      teacherIds: c.teacherIds.includes(teacherId)
        ? c.teacherIds.filter((t) => t !== teacherId)
        : [...c.teacherIds, teacherId],
    }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);

    // Only keep prices for levels the course still has.
    const levelPrices = Object.fromEntries(
      course.levels.map((l) => [l, course.levelPrices[l] ?? { price: 0, originalPrice: 0 }]),
    );
    // A class day counts only once it has both a day and a time.
    const completeSessions = (list: ScheduleSession[] | undefined) => (list ?? []).filter((s) => s.days.length > 0 && s.time);
    // Drop unnamed sub-levels and levels the course no longer has.
    const subLevels = Object.fromEntries(
      course.levels
        .map((l) => [
          l,
          (course.subLevels[l] ?? [])
            .map((s) => ({ ...s, name: s.name.trim(), sessions: completeSessions(s.sessions) }))
            .filter((s) => s.name),
        ] as const)
        .filter(([, list]) => list.length > 0),
    );
    // Keep timing only for current levels that have at least one complete day.
    const levelSchedules = Object.fromEntries(
      course.levels
        .map((l) => [l, { sessions: completeSessions(course.levelSchedules[l]?.sessions) }] as const)
        .filter(([, s]) => s.sessions.length > 0),
    );
    // The single price fields mirror the first priced level, for lists and older pages.
    const defaultPrice = course.levels.map((l) => levelPrices[l]).find((p) => p.price > 0);

    const payload = {
      title: course.title,
      slug: course.slug,
      shortDescription: course.shortDescription,
      longDescription: course.longDescription,
      levels: course.levels,
      level: course.level,
      subject: course.subject,
      icon: course.icon,
      imageQuery: course.imageQuery,
      category: course.category,
      topics: course.topics,
      whatYouWillLearn: course.whatYouWillLearn,
      benefits: course.benefits,
      teacherIds: course.teacherIds,
      price: defaultPrice?.price ?? 0,
      originalPrice: defaultPrice?.originalPrice ?? 0,
      levelPrices,
      subLevels,
      levelSchedules,
      sectionHeadings: course.sectionHeadings,
      currency: course.currency,
      status: course.status,
      featured: course.featured,
      startDate: course.startDate,
      batchSize: course.batchSize,
    };

    if (isNew) {
      const { data, error } = await createCourse(payload);
      if (error) {
        setError(saveErrorMessage(error));
        setSaving(false);
        return;
      }
      if (data) router.replace(`/admin/courses/${data.id}`);
    } else {
      const { error } = await updateCourse(id, payload);
      if (error) {
        setError(saveErrorMessage(error));
        setSaving(false);
        return;
      }
      setSaved(true);
      setSaving(false);
      setTimeout(() => setSaved(false), 1800);
    }
  }

  async function handleDelete() {
    if (isNew) return;
    if (!confirm(`Delete ${course.title}? This cannot be undone.`)) return;
    setDeleting(true);
    const { error } = await deleteCourse(id);
    if (error) {
      setError(error);
      setDeleting(false);
      return;
    }
    router.replace("/admin/courses");
  }

  if (loading) {
    return (
      <div className="px-6 py-10 text-center text-[13px] text-ink-faint">Loading course…</div>
    );
  }

  if (notFound) {
    return (
      <div className="px-6 py-10 text-center">
        <p className="text-ink-muted">Course not found.</p>
        <Link href="/admin/courses" className="mt-3 inline-block text-accent hover:underline">
          ← Back to Courses
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/admin/courses"
        className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted hover:text-ink mb-4"
      >
        <ArrowLeft size={14} /> Courses
      </Link>

      <PageHeader
        title={isNew ? "New Course" : course.title || "Untitled Course"}
        description={isNew ? "Create a new course in the catalog." : `Editing · ${course.slug}`}
        action={
          <>
            <Button
              variant="ghost"
              size="sm"
              className="text-danger"
              onClick={handleDelete}
              disabled={deleting || isNew}
            >
              <Trash2 size={14} /> {deleting ? "Deleting…" : "Delete"}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={saving}
            >
              <Save size={14} /> {saving ? "Saving…" : saved ? "Saved ✓" : "Save"}
            </Button>
          </>
        }
      />

      {error && (
        <div className="mb-4 text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-[8px] px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid gap-4">
        <Card>
          <CardHeader title="Course Details" />
          <div className="p-4 grid sm:grid-cols-2 gap-4">
            <Field label="Title">
              <Input value={course.title} onChange={(e) => update("title", e.target.value)} placeholder="Physics O Level" />
            </Field>
            <Field label="Slug">
              <Input value={course.slug} onChange={(e) => update("slug", e.target.value)} placeholder="physics-o-level" />
            </Field>
            <Field label="Subject">
              <Input value={course.subject} onChange={(e) => update("subject", e.target.value)} placeholder="Physics" />
            </Field>
            <Field label="Category">
              <Input value={course.category} onChange={(e) => update("category", e.target.value)} placeholder="Sciences" />
            </Field>
            <Field label="Icon name">
              <Input value={course.icon} onChange={(e) => update("icon", e.target.value)} placeholder="Atom" />
            </Field>
            <Field label="Level">
              <Select value={course.level} onChange={(e) => update("level", e.target.value as Level)}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Batch Size">
              <Input
                type="number"
                value={course.batchSize}
                onChange={(e) => update("batchSize", Number(e.target.value))}
                placeholder="12"
              />
            </Field>
            <Field label="Start Date">
              <Input
                type="date"
                value={course.startDate ?? ""}
                onChange={(e) => update("startDate", e.target.value || null)}
              />
            </Field>
            <Field label="Status">
              <Select value={course.status} onChange={(e) => update("status", e.target.value as Status)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s} className="capitalize">{s}</option>
                ))}
              </Select>
            </Field>
            <EditableHeadingField
              heading={course.sectionHeadings.chooseLevel}
              fallback="Choose your level"
              suffix="(levels)"
              onChange={(v) => setHeading("chooseLevel", v)}
              hint="Click + to add a level. The pencil renames the heading above the level cards on the website."
            >
              <div className="flex flex-wrap items-center gap-1.5 rounded-[6px] border border-border bg-white p-2 min-h-[38px]">
                {course.levels.map((lvl) => (
                  <span
                    key={lvl}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] bg-accent-soft text-accent-ink border border-accent-border"
                  >
                    {lvl}
                    <button
                      type="button"
                      onClick={() => update("levels", course.levels.filter((l) => l !== lvl))}
                      className="hover:text-danger"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value && !course.levels.includes(e.target.value as Level)) {
                      update("levels", [...course.levels, e.target.value as Level]);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:text-accent-hover bg-transparent border-none outline-none cursor-pointer"
                >
                  <option value="">+ Add level</option>
                  {LEVELS.filter((l) => !course.levels.includes(l)).map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
            </EditableHeadingField>
          </div>
        </Card>

        <Card>
          <CardHeader title="Pricing & Timing by Level" />
          <div className="p-4">
            <div className="mb-4">
              <EditableHeadingField
                heading={course.sectionHeadings.chooseSubLevel}
                fallback="Choose your subjects"
                onChange={(v) => setHeading("chooseSubLevel", v)}
                hint="Heading above the sub-level cards on the website. Shown only when the chosen level has sub-levels."
              />
            </div>
            {course.levels.length === 0 ? (
              <p className="text-[13px] text-ink-faint">Add a level above to set its price.</p>
            ) : (
              <div className="grid gap-3">
                {course.levels.map((lvl) => {
                  const lp = course.levelPrices[lvl];
                  const subs = course.subLevels[lvl] ?? [];
                  return (
                    <div key={lvl} className="rounded-[8px] border border-border p-3 grid gap-3">
                    <div className="grid sm:grid-cols-[140px_1fr_1fr_115px_115px] gap-3 items-end">
                      <div className="text-[13px] font-medium text-ink sm:pb-2">{lvl}</div>
                      <Field label="Original Price (PKR)" hint="Strike-through value.">
                        <Input
                          type="number"
                          min="0"
                          value={!lp || lp.originalPrice === 0 ? "" : lp.originalPrice}
                          onChange={(e) => updateLevelPrice(lvl, "originalPrice", e.target.value === "" ? 0 : Number(e.target.value))}
                          placeholder="35000"
                        />
                      </Field>
                      <Field label="Discounted Price (PKR)" hint="Price students pay.">
                        <Input
                          type="number"
                          min="0"
                          value={!lp || lp.price === 0 ? "" : lp.price}
                          onChange={(e) => updateLevelPrice(lvl, "price", e.target.value === "" ? 0 : Number(e.target.value))}
                          placeholder="21000"
                        />
                      </Field>
                      <Field label="Enrolled Students" hint="Empty hides it.">
                        <Input
                          type="number"
                          min="0"
                          value={!lp?.enrolled ? "" : lp.enrolled}
                          onChange={(e) => updateLevelPrice(lvl, "enrolled", e.target.value === "" ? 0 : Number(e.target.value))}
                          placeholder="25"
                        />
                      </Field>
                      <Field label="Max Students" hint="Empty = no limit.">
                        <Input
                          type="number"
                          min="0"
                          value={!lp?.maxStudents ? "" : lp.maxStudents}
                          onChange={(e) => updateLevelPrice(lvl, "maxStudents", e.target.value === "" ? 0 : Number(e.target.value))}
                          placeholder="30"
                        />
                      </Field>
                    </div>

                    {/* Batch timing shown on the level card */}
                    <div className="grid sm:grid-cols-[140px_1fr] gap-3">
                      <div className="text-[12px] text-ink-faint sm:pt-2">
                        Batch timing
                        <span className="block text-[11px]">Days · time (Pakistan) · mins</span>
                      </div>
                      <SessionsEditor
                        sessions={course.levelSchedules[lvl]?.sessions ?? []}
                        onChange={(sessions) => setLevelSessions(lvl, sessions)}
                        addLabel={`Add timing to ${lvl}`}
                        emptyText="No days set: the website shows its default timing for this level."
                      />
                    </div>

                    {/* Sub-levels (optional): students pick these after choosing the level */}
                    <div className="sm:pl-[152px] grid gap-2">
                      {subs.length > 0 && (
                        <div className="hidden sm:grid grid-cols-[1fr_1fr_1fr_80px_80px_28px] gap-2 text-[11px] font-medium text-ink-faint uppercase tracking-wide">
                          <span>Sub-level</span>
                          <span>Original (PKR)</span>
                          <span>Discounted (PKR)</span>
                          <span>Enrolled</span>
                          <span>Max</span>
                          <span />
                        </div>
                      )}
                      {subs.map((s, i) => (
                        <div key={i} className="grid gap-2 rounded-[6px] bg-bg-muted p-2">
                        <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1fr_80px_80px_28px] gap-2 items-center">
                          <Input
                            className="col-span-2 sm:col-span-1"
                            value={s.name}
                            onChange={(e) => updateSubLevel(lvl, i, { name: e.target.value })}
                            placeholder="Math P1"
                            aria-label={`${lvl} sub-level name`}
                          />
                          <Input
                            type="number"
                            min="0"
                            value={s.originalPrice === 0 ? "" : s.originalPrice}
                            onChange={(e) => updateSubLevel(lvl, i, { originalPrice: e.target.value === "" ? 0 : Number(e.target.value) })}
                            placeholder="Original"
                            aria-label={`${s.name || "Sub-level"} original price`}
                          />
                          <div className="col-span-2 flex items-center gap-2 sm:contents">
                            <Input
                              type="number"
                              min="0"
                              value={s.price === 0 ? "" : s.price}
                              onChange={(e) => updateSubLevel(lvl, i, { price: e.target.value === "" ? 0 : Number(e.target.value) })}
                              placeholder="Discounted"
                              aria-label={`${s.name || "Sub-level"} discounted price`}
                            />
                            <Input
                              type="number"
                              min="0"
                              value={!s.enrolled ? "" : s.enrolled}
                              onChange={(e) => updateSubLevel(lvl, i, { enrolled: e.target.value === "" ? 0 : Number(e.target.value) })}
                              placeholder="Enrolled"
                              aria-label={`${s.name || "Sub-level"} enrolled students`}
                            />
                            <Input
                              type="number"
                              min="0"
                              value={!s.maxStudents ? "" : s.maxStudents}
                              onChange={(e) => updateSubLevel(lvl, i, { maxStudents: e.target.value === "" ? 0 : Number(e.target.value) })}
                              placeholder="Max"
                              aria-label={`${s.name || "Sub-level"} maximum students`}
                            />
                            <button
                              type="button"
                              onClick={() => setSubLevels(lvl, subs.filter((_, j) => j !== i))}
                              aria-label={`Remove ${s.name || "sub-level"}`}
                              className="p-1 text-ink-faint hover:text-danger"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        {/* Optional own timing; no days = use the level's timing */}
                        <SessionsEditor
                          sessions={s.sessions}
                          onChange={(sessions) => updateSubLevel(lvl, i, { sessions })}
                          addLabel={`Add timing to ${s.name || "this sub-level"}`}
                          emptyText={`Uses ${lvl}'s timing.`}
                        />
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setSubLevels(lvl, [...subs, { name: "", price: 0, originalPrice: 0, sessions: [] }])}
                        className="justify-self-start inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:text-accent-hover"
                      >
                        <Plus size={13} /> Add sub-level to {lvl}
                      </button>
                    </div>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="mt-3 text-[12px] text-ink-faint">
              Each level is priced on its own. A level left empty uses the first level&apos;s price on the website.
              Sub-levels are optional: when a level has them, students must pick at least one. A sub-level without a
              price is charged at 40% of its level&apos;s price. Batch timing: in each row, click one or more days
              that share a time (Pakistan time) and duration; add another row for days with a different time.
              Visitors see it in their own timezone. A level with no timing keeps the default, and a sub-level with
              no timing uses its level&apos;s.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Public Course Content" />
          <div className="p-4 grid gap-4">
            <EditableHeadingField
              heading={course.sectionHeadings.eyebrow}
              fallback="Course Detail"
              onChange={(v) => setHeading("eyebrow", v)}
              hint="Small label shown above the course name at the top of the course page."
            />
            <Field label="Short description">
              <Textarea value={course.shortDescription} onChange={(e) => update("shortDescription", e.target.value)} />
            </Field>
            <Field label="Long description">
              <Textarea value={course.longDescription} onChange={(e) => update("longDescription", e.target.value)} className="min-h-[140px]" />
            </Field>
            <EditableHeadingField
              heading={course.sectionHeadings.whatYouLearn}
              fallback="What You'll Learn"
              suffix="(topics, comma-separated)"
              onChange={(v) => setHeading("whatYouLearn", v)}
              hint={HIDDEN_WHEN_EMPTY}
            >
              <Input value={course.topics.join(", ")} onChange={(e) => update("topics", e.target.value.split(",").map((v) => v.trim()).filter(Boolean))} />
            </EditableHeadingField>
            <Field label="What students will learn (comma-separated)">
              <Input value={course.whatYouWillLearn.join(", ")} onChange={(e) => update("whatYouWillLearn", e.target.value.split(",").map((v) => v.trim()).filter(Boolean))} />
            </Field>
            <EditableHeadingField
              heading={course.sectionHeadings.courseStructure}
              fallback="Course Structure"
              suffix="(benefits, comma-separated)"
              onChange={(v) => setHeading("courseStructure", v)}
              hint={HIDDEN_WHEN_EMPTY}
            >
              <Input value={course.benefits.join(", ")} onChange={(e) => update("benefits", e.target.value.split(",").map((v) => v.trim()).filter(Boolean))} />
            </EditableHeadingField>
          </div>
        </Card>

        <Card>
          <CardHeader title="Assigned Teachers" />
          <div className="p-4">
            {teachers.length === 0 ? (
              <p className="text-[13px] text-ink-faint">No teachers available. Add faculty first.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                {teachers.map((t) => {
                  const checked = course.teacherIds.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-[6px] border cursor-pointer transition-colors ${
                        checked
                          ? "border-accent bg-accent-soft"
                          : "border-border hover:bg-bg-muted"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTeacher(t.id)}
                        className="accent-accent"
                      />
                      <div className="w-6 h-6 rounded-full bg-bg-muted flex items-center justify-center text-[10px] font-semibold text-ink-soft shrink-0">
                        {t.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                      </div>
                      <span className="text-[13px] text-ink truncate">{t.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
            <p className="mt-3 text-[12px] text-ink-faint">
              Select which faculty members teach this course. Multiple teachers can be assigned.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Visibility" />
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star size={14} className="text-ink-faint" />
              <span className="text-sm text-ink-soft">Featured course</span>
            </div>
            <Toggle
              checked={course.featured}
              onChange={(v) => update("featured", v)}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
