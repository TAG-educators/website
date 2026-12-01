"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, BookOpen, Star, ArrowRight, GripVertical, ChevronUp, ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { fetchCourses, reorderCourses } from "@/lib/courses";
import type { Course } from "@/lib/types";

// [lowest, highest] discounted price across a course's levels, or null when they all cost the same.
function priceRange(c: Course): [number, number] | null {
  const prices = c.levels.map((l) => c.levelPrices[l]?.price || c.price).filter((p) => p > 0);
  if (prices.length < 2) return null;
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  return lo === hi ? null : [lo, hi];
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [level, setLevel] = useState("all");
  const [saving, setSaving] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  useEffect(() => {
    fetchCourses().then(({ data, error }) => {
      if (error) setError(error);
      else setCourses(data);
      setLoading(false);
    });
  }, []);

  const levels = Array.from(new Set(courses.map((c) => c.level)));

  const filtered = courses.filter((c) => {
    const matchesQuery =
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.subject.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "all" || c.status === status;
    const matchesLevel = level === "all" || c.level === level;
    return matchesQuery && matchesStatus && matchesLevel;
  });

  // Reordering only makes sense on the full list, otherwise positions are ambiguous.
  const canReorder = !query && status === "all" && level === "all";

  async function applyOrder(next: Course[]) {
    const prev = courses;
    const previousOrder = new Map(prev.map((c) => [c.id, c.sortOrder]));
    const renumbered = next.map((c, i) => ({ ...c, sortOrder: i }));
    const changed = renumbered
      .filter((c) => previousOrder.get(c.id) !== c.sortOrder)
      .map((c) => ({ id: c.id, sortOrder: c.sortOrder }));
    if (changed.length === 0) return;

    setCourses(renumbered);
    setOrderError(null);
    setSaving(true);
    const { error } = await reorderCourses(changed);
    setSaving(false);
    if (error) {
      setCourses(prev);
      setOrderError(
        error.includes("sort_order")
          ? "Couldn't save the order. Run admin/supabase/add-course-sort-order.sql in Supabase first."
          : `Couldn't save the order: ${error}`,
      );
    }
  }

  function moveCourse(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= courses.length) return;
    const next = [...courses];
    [next[index], next[target]] = [next[target], next[index]];
    void applyOrder(next);
  }

  function dropOn(targetId: string) {
    const from = courses.findIndex((c) => c.id === dragId);
    const to = courses.findIndex((c) => c.id === targetId);
    setDragId(null);
    setOverId(null);
    if (from < 0 || to < 0 || from === to) return;
    const next = [...courses];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    void applyOrder(next);
  }

  return (
    <>
      <PageHeader
        title="Courses"
        description="Manage your course catalog and pricing."
        action={
          <Link href="/admin/courses/new">
            <Button variant="primary" size="md">
              <Plus size={15} /> New Course
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border">
          <SearchInput value={query} onChange={setQuery} placeholder="Search courses…" />
          <FilterDropdown
            value={status}
            onChange={setStatus}
            label="Filter by status"
            options={[
              { label: "All statuses", value: "all" },
              { label: "Published", value: "published" },
              { label: "Draft", value: "draft" },
              { label: "Archived", value: "archived" },
            ]}
          />
          <FilterDropdown
            value={level}
            onChange={setLevel}
            label="Filter by level"
            options={[
              { label: "All levels", value: "all" },
              ...levels.map((l) => ({ label: l, value: l })),
            ]}
          />
          <div className="ml-auto text-[12px] text-ink-faint">
            {loading ? "Loading…" : `${filtered.length} of ${courses.length}`}
          </div>
        </div>

        {!loading && !error && courses.length > 1 && (
          <div className="px-4 py-2 border-b border-border text-[12px] text-ink-faint">
            {orderError ? (
              <span className="text-red-600">{orderError}</span>
            ) : saving ? (
              "Saving order…"
            ) : canReorder ? (
              "Drag rows or use the arrows to set the order courses appear on the website."
            ) : (
              "Clear the search and filters to change the course order."
            )}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-[13px] text-ink-faint">Loading courses…</div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-[13px] text-red-600 mb-2">Failed to load courses.</p>
            <p className="text-[12px] text-ink-faint">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No courses found"
            description={query || status !== "all" || level !== "all" ? "Try adjusting your search or filters." : "Create your first course to get started."}
            action={
              !query && status === "all" && level === "all" ? (
                <Link href="/admin/courses/new">
                  <Button variant="primary" size="md">
                    <Plus size={15} /> New Course
                  </Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5 w-24">Order</th>
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5">Title</th>
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5">Level</th>
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5">Subject</th>
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5 w-24">Price</th>
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5 w-24">Featured</th>
                  <th className="text-left font-medium text-ink-muted text-[12px] uppercase tracking-wide px-4 py-2.5 w-28">Status</th>
                  <th className="w-12 px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c: Course) => (
                  <tr
                    key={c.id}
                    draggable={canReorder && !saving}
                    onDragStart={() => setDragId(c.id)}
                    onDragOver={(e) => {
                      if (!dragId) return;
                      e.preventDefault();
                      setOverId(c.id);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      dropOn(c.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                    }}
                    className={`border-b border-border-subtle last:border-0 hover:bg-bg-muted transition-colors ${
                      dragId === c.id ? "opacity-40" : ""
                    } ${overId === c.id && dragId !== c.id ? "bg-bg-muted" : ""}`}
                  >
                    <td className="px-4 py-3">
                      {canReorder ? (
                        <div className="flex items-center gap-1 text-ink-faint">
                          <GripVertical size={15} className="cursor-grab shrink-0" aria-hidden="true" />
                          <button
                            type="button"
                            aria-label={`Move ${c.title} up`}
                            disabled={saving || courses.findIndex((x) => x.id === c.id) === 0}
                            onClick={() => moveCourse(courses.findIndex((x) => x.id === c.id), -1)}
                            className="p-0.5 rounded hover:text-accent disabled:opacity-30 disabled:hover:text-ink-faint"
                          >
                            <ChevronUp size={15} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${c.title} down`}
                            disabled={saving || courses.findIndex((x) => x.id === c.id) === courses.length - 1}
                            onClick={() => moveCourse(courses.findIndex((x) => x.id === c.id), 1)}
                            className="p-0.5 rounded hover:text-accent disabled:opacity-30 disabled:hover:text-ink-faint"
                          >
                            <ChevronDown size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/courses/${c.id}`} className="flex items-center gap-2.5">
                        <BookOpen size={15} className="text-ink-faint shrink-0" />
                        <span className="font-medium text-ink hover:text-accent">{c.title}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{c.level}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{c.subject}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {priceRange(c) ? (
                        <span className="font-medium text-ink">
                          PKR {priceRange(c)![0]} – {priceRange(c)![1]}
                        </span>
                      ) : c.originalPrice > 0 && c.originalPrice !== c.price ? (
                        <span>
                          <span className="line-through text-ink-faint">PKR {c.originalPrice}</span>
                          {" → "}
                          <span className="font-medium text-ink">PKR {c.price}</span>
                        </span>
                      ) : (
                        <span>PKR {c.price}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {c.featured ? <Star size={15} className="text-warning fill-warning" /> : <span className="text-ink-faint">—</span>}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/courses/${c.id}`} className="text-ink-faint hover:text-accent">
                        <ArrowRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
