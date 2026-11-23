import { courses } from "./courses.js";

export const defaultCommerceTimings = [
  "Morning: 7:00 AM – 9:00 AM",
  "Afternoon: 12:00 PM – 2:00 PM",
  "Evening: 5:00 PM – 7:00 PM",
];

export const commerceBatches = [
  {
    id: "11th-commerce",
    name: "11th Commerce (GSEB)",
    tagline: "Foundation Batch",
    desc: "Strong fundamentals in Accounts, Economics, and OCM to set up a confident 12th board year.",
    subjects: ["Accounts", "Economics", "Organization of Commerce & Management", "Statistics", "English"],
    timing: "Morning: 7:00–9:00 AM | Afternoon: 12:00–2:00 PM | Evening: 5:00–7:00 PM",
    timings: defaultCommerceTimings,
  },
  {
    id: "12th-commerce",
    name: "12th Commerce (GSEB)",
    tagline: "Board Exam Batch",
    desc: "Focused board-exam preparation with weekly tests, GSEB paper practice, and doubt-solving sessions.",
    subjects: ["Accounts", "Economics", "Organization of Commerce & Management", "Statistics", "English"],
    timing: "Morning: 7:00–9:00 AM | Afternoon: 12:00–2:00 PM | Evening: 5:00–7:00 PM",
    timings: defaultCommerceTimings,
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

/* ------------------------------------------------------------------ */
/* Class / Batch / Institute helpers                                  */
/*                                                                     */
/* The portal has two institutes sharing the same underlying student  */
/* model. A "group" is whatever a student is enrolled in — a class    */
/* (11th/12th Commerce) at the Commerce Institute, or a course (Web    */
/* Development, Python, etc.) at the Computer Institute — and is       */
/* stored on the student record as `batch`. A "batch" within a group   */
/* is the smaller cohort — stored as `section` (e.g. "A", "Morning").  */
/* These helpers are shared by the teacher portal (Students,           */
/* Attendance, Marks, Timetable, Files, Announcements, Fees) so every   */
/* section uses the same Group -> Batch selection pattern and sort     */
/* order, for either institute.                                        */
/* ------------------------------------------------------------------ */

export const institutes = [
  {
    id: "commerce",
    name: "Commerce Classes",
    tagline: "11th & 12th Commerce (GSEB) Classes",
    icon: "📘",
  },
  {
    id: "computer",
    name: "Computer Classes",
    tagline: "Computer Courses & Certifications",
    icon: "💻",
  },
];

export function getInstituteLabel(id) {
  return institutes.find((i) => i.id === id)?.name || "Shreeji Institute";
}

export function getActiveCommerceBatches() {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem("shreeji_site_content");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.commerce?.batches && Array.isArray(parsed.commerce.batches) && parsed.commerce.batches.length > 0) {
          return parsed.commerce.batches;
        }
      }
    } catch {
      // fallback
    }
  }
  return commerceBatches;
}

export function getActiveComputerCourses() {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem("shreeji_site_content");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.courses?.list && Array.isArray(parsed.courses.list) && parsed.courses.list.length > 0) {
          return parsed.courses.list;
        }
      }
    } catch {
      // fallback
    }
  }
  return courses;
}

// Every selectable "group" a student can belong to, across both institutes —
// commerce classes plus computer courses — each tagged with its institute.
export function getAllGroups() {
  const commBatches = getActiveCommerceBatches();
  const compCourses = getActiveComputerCourses();
  const commerceGroups = commBatches.map((b) => ({ id: b.id, name: b.name, institute: "commerce" }));
  const courseGroups = compCourses.map((c) => ({ id: c.slug, name: c.name, institute: "computer" }));
  return [...commerceGroups, ...courseGroups];
}

// Only the groups belonging to one institute — used to populate the "Class"
// (commerce) or "Course" (computer) dropdown once an institute is known.
export function getGroupsForInstitute(instituteId) {
  return getAllGroups().filter((g) => g.institute === instituteId);
}

// Which institute a group id (class id or course slug) belongs to.
export function getInstituteForGroup(groupId) {
  return getAllGroups().find((g) => g.id === groupId)?.institute || null;
}

export function getClassLabel(classId) {
  return getAllGroups().find((g) => g.id === classId)?.name || classId || "Unassigned";
}

// Unique batch/section values that actually exist among students in a group.
export function getSectionsForClass(students, classId) {
  const set = new Set();
  (students || []).forEach((s) => {
    if (s.batch === classId && s.section) {
      set.add(s.section);
    }
    if (Array.isArray(s.courses)) {
      s.courses.forEach((c) => {
        if (c.courseSlug === classId && (c.batch || c.timing)) {
          set.add(c.batch || c.timing);
        }
      });
    }
  });

  if (set.size === 0 && classId) {
    const isComp = getInstituteForGroup(classId) === "computer";
    if (isComp) {
      return ["Morning", "Afternoon", "Evening"];
    } else {
      return ["A", "B", "C"];
    }
  }
  return Array.from(set).sort();
}

function classSortIndex(classId) {
  const idx = getAllGroups().findIndex((g) => g.id === classId);
  return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
}

// Sorts students by group (class/course), then batch/section (A, B, C...),
// then name — used by Student Management so the list reads group-wise, batch-wise.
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

// Filters a student list down to a chosen group ("all" = every group) and
// batch/section ("all" = every batch within that group).
export function filterByClassBatch(students, classValue, batchValue) {
  return (students || []).filter((s) => {
    const hasCourses = Array.isArray(s.courses) && s.courses.length > 0;

    const matchesClass =
      !classValue ||
      classValue === "all" ||
      s.batch === classValue ||
      (hasCourses && s.courses.some((c) => c.courseSlug === classValue));

    const matchesBatch =
      !batchValue ||
      batchValue === "all" ||
      s.section === batchValue ||
      (hasCourses &&
        s.courses.some((c) => {
          const matchCourse = !classValue || classValue === "all" || c.courseSlug === classValue;
          const matchSection =
            !batchValue ||
            batchValue === "all" ||
            c.batch === batchValue ||
            (c.timing && c.timing.toLowerCase().includes(batchValue.toLowerCase()));
          return matchCourse && matchSection;
        }));

    return matchesClass && matchesBatch;
  });
}

// Builds the storage key used for batch-scoped content (timetable entries,
// uploaded files, targeted announcements). A plain groupId means "the whole
// class/course"; groupId + section means "just that batch".
export function classBatchKey(classId, section) {
  if (!classId || classId === "all") return "";
  return section && section !== "all" ? `${classId}::${section}` : classId;
}

// Determines which institute a student belongs to: "commerce" or "computer".
export function getStudentInstitute(student) {
  if (!student) return "commerce";
  if (student.institute === "computer" || student.institute === "commerce") {
    return student.institute;
  }
  if (Array.isArray(student.courses) && student.courses.length > 0) {
    return "computer";
  }
  const groupInstitute = getInstituteForGroup(student.batch);
  if (groupInstitute) return groupInstitute;
  return "commerce";
}

// Filters a list of students to only those matching a given institute.
// If institute is undefined, null, or "all", returns all students unchanged.
export function filterStudentsByInstitute(students, institute) {
  if (!Array.isArray(students)) return [];
  if (!institute || institute === "all") return students;
  return students.filter((s) => getStudentInstitute(s) === institute);
}

// Determines if an announcement is relevant for an institute
export function announcementAppliesToInstitute(announcement, institute) {
  if (!institute || institute === "all") return true;
  if (!announcement?.targetClass) return true; // untargeted announcement applies to all
  const groupInstitute = getInstituteForGroup(announcement.targetClass);
  return !groupInstitute || groupInstitute === institute;
}

// Determines if a file is relevant for an institute
export function fileAppliesToInstitute(fileOrBatchKey, institute) {
  if (!institute || institute === "all") return true;
  const batchKey = typeof fileOrBatchKey === "string" ? fileOrBatchKey : fileOrBatchKey?.batch;
  const fileInst = typeof fileOrBatchKey === "object" ? fileOrBatchKey?.institute : null;
  if (fileInst && fileInst !== institute) return false;
  if (!batchKey || batchKey === "general") return true;
  const [classId] = batchKey.split("::");
  const groupInstitute = getInstituteForGroup(classId);
  return !groupInstitute || groupInstitute === institute;
}

