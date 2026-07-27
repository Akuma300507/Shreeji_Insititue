export const commerceBatches = [
  {
    id: "11th-commerce",
    name: "11th Commerce (GSEB)",
    tagline: "Foundation Batch",
    desc: "Strong fundamentals in Accounts, Economics, and OCM to set up a confident 12th board year.",
    subjects: ["Accounts", "Economics", "Organization of Commerce & Management", "Statistics", "English"],
    timing: "Mon–Sat, 7:00–9:00 AM",
    fees: "₹18,000 / year",
    seats: 10,
  },
  {
    id: "12th-commerce",
    name: "12th Commerce (GSEB)",
    tagline: "Board Exam Batch",
    desc: "Focused board-exam preparation with weekly tests, GSEB paper practice, and doubt-solving sessions.",
    subjects: ["Accounts", "Economics", "Organization of Commerce & Management", "Statistics", "English"],
    timing: "Mon–Sat, 7:00–9:00 AM",
    fees: "₹22,000 / year",
    seats: 6,
  },
];

export const commerceSubjectFaculty = [
  { name: "Bhavesh Trivedi", subject: "Accounts", tag: "15+ yrs teaching experience" },
  { name: "Falguni Joshi", subject: "Economics", tag: "GSEB paper-setter panel" },
  { name: "Mitesh Solanki", subject: "OCM & Statistics", tag: "10+ yrs teaching experience" },
];

// Illustrative results — replace with your institute's real data
export const boardResultStats = [
  { year: "2023", passPercent: 92 },
  { year: "2024", passPercent: 95 },
  { year: "2025", passPercent: 96 },
  { year: "2026", passPercent: 98 },
];

// Placeholder toppers — swap in your real topper names/marks/photos
export const toppers = [
  { name: "Student Name 1", percentage: "97.4%", batch: "12th Commerce, 2026" },
  { name: "Student Name 2", percentage: "96.8%", batch: "12th Commerce, 2026" },
  { name: "Student Name 3", percentage: "95.2%", batch: "12th Commerce, 2026" },
];

/* ------------------------------------------------------------------ */
/* Class / Batch helpers                                              */
/*                                                                     */
/* A "class" is 11th-commerce / 12th-commerce (see commerceBatches    */
/* above). A "batch" is the smaller group within a class — stored on  */
/* each student record as `section` (e.g. "A", "B", "C"). These       */
/* helpers are shared by the teacher portal (Students, Attendance,    */
/* Marks, Timetable, Files, Announcements) so every section uses the  */
/* same Class -> Batch selection pattern and the same sort order.     */
/* ------------------------------------------------------------------ */

export function getClassLabel(classId) {
  return commerceBatches.find((b) => b.id === classId)?.name || classId || "Unassigned";
}

// Unique batch/section values that actually exist among students in a class.
export function getSectionsForClass(students, classId) {
  const set = new Set(
    students.filter((s) => s.batch === classId && s.section).map((s) => s.section)
  );
  return Array.from(set).sort();
}

function classSortIndex(classId) {
  const idx = commerceBatches.findIndex((b) => b.id === classId);
  return idx === -1 ? commerceBatches.length : idx;
}

// Sorts students by class (11th before 12th), then batch/section (A, B, C...),
// then name — used by Student Management so the list reads class-wise, batch-wise.
export function sortStudentsByClassAndBatch(students) {
  return [...students].sort((a, b) => {
    const byClass = classSortIndex(a.batch) - classSortIndex(b.batch);
    if (byClass !== 0) return byClass;
    const sa = a.section || "";
    const sb = b.section || "";
    if (sa !== sb) return sa.localeCompare(sb);
    return (a.name || "").localeCompare(b.name || "");
  });
}

// Filters a student list down to a chosen class ("all" = every class) and
// batch/section ("all" = every batch within that class).
export function filterByClassBatch(students, classValue, batchValue) {
  return students.filter((s) => {
    const matchesClass = !classValue || classValue === "all" || s.batch === classValue;
    const matchesBatch = !batchValue || batchValue === "all" || s.section === batchValue;
    return matchesClass && matchesBatch;
  });
}

// Builds the storage key used for batch-scoped content (timetable entries,
// uploaded files, targeted announcements). A plain classId means "the whole
// class"; classId + section means "just that batch".
export function classBatchKey(classId, section) {
  if (!classId || classId === "all") return "";
  return section && section !== "all" ? `${classId}::${section}` : classId;
}
