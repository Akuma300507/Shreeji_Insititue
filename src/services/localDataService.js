// Local, no-backend data layer for the Student/Teacher Portal.
//
// Everything is stored in the browser's localStorage — no Firebase, no server,
// no setup required. This is meant for demos, previews, and single-device use.
//
// IMPORTANT LIMITATIONS (be upfront about these with anyone using this):
//   - Data lives only in this browser. It does NOT sync across devices, browsers,
//     or between a student's phone and a teacher's laptop.
//   - Clearing browser data / site storage wipes everything.
//   - There is no real security — anyone with browser dev tools can read/edit
//     localStorage. Do not use this for real student data or real passwords.
//   - Uploaded "files" are stored as base64 inside localStorage, which has a
//     small size limit (~5-10MB total per browser). Fine for a few small PDFs,
//     not for real file hosting.
//   - For a production system, swap this file's internals for a real backend
//     (Firebase, Supabase, a custom API, etc.) — every page in the app only
//     calls the functions exported here, so that's the one file to replace.

const KEYS = {
  users: "shreeji_users",
  students: "shreeji_students",
  timetable: "shreeji_timetable",
  announcements: "shreeji_announcements",
  results: "shreeji_results",
  attendance: "shreeji_attendance",
  files: "shreeji_files",
  fees: "shreeji_fees",
  activityLog: "shreeji_activity_log",
  session: "shreeji_session",
};

const bus = new EventTarget();
const emit = (key) => bus.dispatchEvent(new Event(key));

function readAll(key) {
  try {
    const raw = localStorage.getItem(KEYS[key]);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(key, data) {
  localStorage.setItem(KEYS[key], JSON.stringify(data));
  emit(key);
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Subscribe to changes in a collection. Calls back immediately with current
 * data, then again every time that collection is written to (in this tab). */
function watchCollection(key, callback) {
  const handler = () => callback(readAll(key));
  bus.addEventListener(key, handler);
  handler();
  return () => bus.removeEventListener(key, handler);
}

/* ---------------- SEED DEMO DATA (first run only) ---------------- */

export function seedIfEmpty() {
  if (localStorage.getItem(KEYS.users)) {
    // Already seeded (possibly by an older version of this app, before the
    // Computer Institute / unified Staff Portal existed) — patch in whatever
    // is missing without touching any existing data.
    migrateLegacyTeacherRole();
    ensureComputerInstituteDemoSeeded();
    return;
  }

  const staffId = "demo-staff-1";
  const studentId = "demo-student-1";
  const studentRecordId = genId();

  writeAll("users", [
    {
      id: staffId,
      email: "staff@shreeji.com",
      password: "staff123",
      role: "staff",
      name: "Mrs. Falguni Joshi",
      institute: "commerce",
    },
    {
      id: studentId,
      email: "student@shreeji.com",
      password: "student123",
      role: "student",
      name: "Aarav Patel",
      institute: "commerce",
    },
  ]);

  writeAll("students", [
    {
      id: studentRecordId,
      uid: studentId,
      name: "Aarav Patel",
      rollNumber: "12C-014",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "A",
      parentName: "Rakesh Patel",
      mobile: "+91 98765 12345",
      email: "student@shreeji.com",
      institute: "commerce",
    },
  ]);

  writeAll("timetable", [
    {
      batch: "12th-commerce",
      days: {
        Monday: [
          { time: "09:00", subject: "Accounts" },
          { time: "11:00", subject: "Economics" },
          { time: "14:00", subject: "Statistics" },
        ],
        Tuesday: [
          { time: "09:00", subject: "OCM" },
          { time: "11:00", subject: "Accounts" },
        ],
        Wednesday: [
          { time: "09:00", subject: "Economics" },
          { time: "11:00", subject: "Statistics" },
        ],
        Thursday: [{ time: "09:00", subject: "Accounts" }],
        Friday: [
          { time: "09:00", subject: "OCM" },
          { time: "11:00", subject: "Economics" },
        ],
        Saturday: [{ time: "09:00", subject: "Mock Test" }],
      },
    },
  ]);

  writeAll("announcements", [
    {
      id: genId(),
      title: "Diwali Vacation Notice",
      message: "The institute will remain closed from Oct 20 to Oct 28 for Diwali.",
      category: "Holiday",
      date: "2026-10-15",
      targetClass: "",
      targetBatch: "",
      createdAt: Date.now() - 86400000 * 2,
    },
    {
      id: genId(),
      title: "Unit Test 3 Schedule",
      message: "Unit Test 3 (Accounts & Economics) will be held on Aug 10, 9 AM.",
      category: "Test",
      date: "2026-08-05",
      targetClass: "12th-commerce",
      targetBatch: "",
      createdAt: Date.now() - 86400000,
    },
  ]);

  writeAll("results", [
    {
      id: genId(),
      studentId: studentRecordId,
      subject: "Accounts",
      marksObtained: 82,
      totalMarks: 100,
      testDate: "2026-06-10",
      testName: "Unit Test 1",
      grade: "A",
    },
    {
      id: genId(),
      studentId: studentRecordId,
      subject: "Economics",
      marksObtained: 74,
      totalMarks: 100,
      testDate: "2026-06-10",
      testName: "Unit Test 1",
      grade: "B+",
    },
    {
      id: genId(),
      studentId: studentRecordId,
      subject: "Statistics",
      marksObtained: 91,
      totalMarks: 100,
      testDate: "2026-07-02",
      testName: "Unit Test 2",
      grade: "A+",
    },
  ]);

  const today = new Date();
  const attendanceRecords = [];
  for (let i = 1; i <= 20; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), i);
    if (d > today) break;
    attendanceRecords.push({
      id: genId(),
      studentId: studentRecordId,
      date: d.toISOString().slice(0, 10),
      status: i % 6 === 0 ? "absent" : "present",
    });
  }
  writeAll("attendance", attendanceRecords);
  writeAll("files", []);

  writeAll("fees", [
    {
      id: genId(),
      studentId: studentRecordId,
      term: "Annual Tuition Fee 2026",
      totalAmount: 22000,
      amountPaid: 15000,
      dueDate: "2026-09-01",
      notes: "GSEB 12th Commerce annual fee, payable in 2 installments.",
      createdAt: Date.now(),
    },
  ]);

  // Fresh install — add the Computer Institute demo account/data too.
  ensureComputerInstituteDemoSeeded();
}

// Converts any leftover `role: "teacher"` accounts (from an older version of
// this app, before the unified Staff Portal existed) to `role: "staff"` so
// browsers with existing data don't get stuck on a role that no longer maps
// to any route. Safe to call every time the app loads — a no-op once done.
export function migrateLegacyTeacherRole() {
  const users = readAll("users");
  if (!users.some((u) => u.role === "teacher")) return; // nothing to migrate
  writeAll(
    "users",
    users.map((u) => (u.role === "teacher" ? { ...u, role: "staff" } : u))
  );
}

// Adds the Computer Institute demo staff + student (and their sample
// timetable/results/attendance/fees/announcement) if they don't already
// exist. Safe to call every time the app loads — it only ever *appends*,
// never overwrites or duplicates existing data. This is what lets browsers
// that already had (older, Commerce-only) seed data pick up the Computer
// Institute demo accounts without needing to clear localStorage.
export function ensureComputerInstituteDemoSeeded() {
  const users = readAll("users");
  if (users.some((u) => u.email === "staff@shreeji-computer.com")) return; // already present

  const computerStaffId = "demo-staff-2";
  const computerStudentId = "demo-student-2";
  const computerStudentRecordId = genId();

  writeAll("users", [
    ...users,
    {
      id: computerStaffId,
      email: "staff@shreeji-computer.com",
      password: "staff123",
      role: "staff",
      name: "Mr. Devang Shah",
      institute: "computer",
    },
    {
      id: computerStudentId,
      email: "student@shreeji-computer.com",
      password: "student123",
      role: "student",
      name: "Riya Mehta",
      institute: "computer",
    },
  ]);

  writeAll("students", [
    ...readAll("students"),
    {
      id: computerStudentRecordId,
      uid: computerStudentId,
      name: "Riya Mehta",
      rollNumber: "WD-2026-07",
      class: "Web Development",
      batch: "web-development",
      section: "Morning",
      parentName: "Sanjay Mehta",
      mobile: "+91 98111 22334",
      email: "student@shreeji-computer.com",
      institute: "computer",
    },
  ]);

  writeAll("timetable", [
    ...readAll("timetable"),
    {
      batch: "web-development",
      days: {
        Monday: [{ time: "08:00", subject: "HTML & CSS" }],
        Tuesday: [{ time: "08:00", subject: "JavaScript Fundamentals" }],
        Wednesday: [{ time: "08:00", subject: "React JS" }],
        Thursday: [{ time: "08:00", subject: "Node.js & APIs" }],
        Friday: [{ time: "08:00", subject: "Project Lab" }],
        Saturday: [{ time: "08:00", subject: "Doubt Solving" }],
      },
    },
  ]);

  writeAll("announcements", [
    ...readAll("announcements"),
    {
      id: genId(),
      title: "React Module Assessment",
      message: "The React JS module assessment for Web Development is on Aug 12.",
      category: "Test",
      date: "2026-08-06",
      targetClass: "web-development",
      targetBatch: "",
      createdAt: Date.now() - 43200000,
    },
  ]);

  writeAll("results", [
    ...readAll("results"),
    {
      id: genId(),
      studentId: computerStudentRecordId,
      subject: "HTML & CSS",
      marksObtained: 88,
      totalMarks: 100,
      testDate: "2026-06-15",
      testName: "Module Test 1",
      grade: "A",
    },
    {
      id: genId(),
      studentId: computerStudentRecordId,
      subject: "JavaScript Fundamentals",
      marksObtained: 79,
      totalMarks: 100,
      testDate: "2026-07-05",
      testName: "Module Test 2",
      grade: "B+",
    },
  ]);

  const today = new Date();
  const attendanceRecords = [...readAll("attendance")];
  for (let i = 1; i <= 20; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), i);
    if (d > today) break;
    attendanceRecords.push({
      id: genId(),
      studentId: computerStudentRecordId,
      date: d.toISOString().slice(0, 10),
      status: i % 7 === 0 ? "absent" : "present",
    });
  }
  writeAll("attendance", attendanceRecords);

  writeAll("fees", [
    ...readAll("fees"),
    {
      id: genId(),
      studentId: computerStudentRecordId,
      term: "Web Development Course Fee",
      totalAmount: 25000,
      amountPaid: 25000,
      dueDate: "2026-06-01",
      notes: "Full course fee paid at enrollment.",
      createdAt: Date.now(),
    },
  ]);
}

/* ---------------- AUTH ---------------- */

export function findUserByCredentials(email, password) {
  const users = readAll("users");
  return (
    users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    ) || null
  );
}

export function getSession() {
  try {
    const raw = localStorage.getItem(KEYS.session);
    if (!raw) return null;
    const session = JSON.parse(raw);
    // A session cached before the Staff Portal rename can still say
    // role: "teacher" — that role no longer maps to any route, which caused
    // a redirect loop (blank page) on "Go to Dashboard". Heal it here too,
    // not just in the underlying users list.
    if (session && session.role === "teacher") {
      session.role = "staff";
      setSession(session);
    }
    return session;
  } catch {
    return null;
  }
}

export function setSession(user) {
  localStorage.setItem(KEYS.session, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(KEYS.session);
}

/* ---------------- USERS (login accounts) ---------------- */

export function getAllUsers() {
  return Promise.resolve(readAll("users"));
}

// Creates a new login (or updates an existing one if `id` is passed) and
// returns the user id — use this id as a student/teacher record's `uid` field
// to link their profile data to their login.
export function upsertUser({ id, email, password, role, name, institute }) {
  const users = readAll("users");
  if (id) {
    const idx = users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      users[idx] = {
        ...users[idx],
        email: email || users[idx].email,
        password: password || users[idx].password,
        role: role || users[idx].role,
        name: name || users[idx].name,
        institute: institute || users[idx].institute,
      };
      writeAll("users", users);
      return Promise.resolve(id);
    }
  }
  const newId = genId();
  users.push({ id: newId, email, password, role, name, institute });
  writeAll("users", users);
  return Promise.resolve(newId);
}

export function deleteUser(id) {
  writeAll("users", readAll("users").filter((u) => u.id !== id));
  return Promise.resolve();
}

/* ---------------- STUDENTS ---------------- */

export function getAllStudents() {
  return Promise.resolve(readAll("students"));
}

export function watchAllStudents(callback) {
  return watchCollection("students", callback);
}

export function getStudentByUid(uid) {
  const student = readAll("students").find((s) => s.uid === uid) || null;
  return Promise.resolve(student);
}

export function addStudent(data) {
  const students = readAll("students");
  students.push({ id: genId(), ...data, createdAt: Date.now() });
  writeAll("students", students);
  return Promise.resolve();
}

export function updateStudent(studentId, data) {
  const students = readAll("students").map((s) =>
    s.id === studentId ? { ...s, ...data } : s
  );
  writeAll("students", students);
  return Promise.resolve();
}

export function deleteStudent(studentId) {
  writeAll("students", readAll("students").filter((s) => s.id !== studentId));
  return Promise.resolve();
}

/* ---------------- TIMETABLE ---------------- */

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function emptyTimetable(batch) {
  return { batch, days: Object.fromEntries(WEEKDAYS.map((d) => [d, []])) };
}

export function getTimetable(batch) {
  const all = readAll("timetable");
  return Promise.resolve(all.find((t) => t.batch === batch) || emptyTimetable(batch));
}

export function watchTimetable(batch, callback) {
  return watchCollection("timetable", (all) => {
    callback(all.find((t) => t.batch === batch) || emptyTimetable(batch));
  });
}

export function saveTimetableDay(batch, day, entries) {
  const all = readAll("timetable");
  const idx = all.findIndex((t) => t.batch === batch);
  if (idx === -1) {
    const fresh = emptyTimetable(batch);
    fresh.days[day] = entries;
    all.push(fresh);
  } else {
    all[idx] = { ...all[idx], days: { ...all[idx].days, [day]: entries } };
  }
  writeAll("timetable", all);
  return Promise.resolve();
}

// Merges timetable entries across several storage keys (e.g. the whole-class
// key "12th-commerce" and a batch-specific key "12th-commerce::A") into one
// combined weekly view. Used by the student portal so a student sees both
// their class-wide schedule and anything scheduled just for their batch.
export function watchTimetableForKeys(keys, callback) {
  const cleanKeys = Array.from(new Set((keys || []).filter(Boolean)));
  return watchCollection("timetable", (all) => {
    const merged = { days: Object.fromEntries(WEEKDAYS.map((d) => [d, []])) };
    cleanKeys.forEach((key) => {
      const t = all.find((t) => t.batch === key);
      if (!t) return;
      WEEKDAYS.forEach((d) => {
        merged.days[d] = [...merged.days[d], ...(t.days?.[d] || [])];
      });
    });
    callback(merged);
  });
}

/* ---------------- ANNOUNCEMENTS ---------------- */

export function watchAnnouncements(callback) {
  return watchCollection("announcements", (all) => {
    callback([...all].sort((a, b) => b.createdAt - a.createdAt));
  });
}

// targetClass / targetBatch are optional — leave them blank ("") to publish
// to every student. Set targetClass only to target a whole class (e.g. all of
// 12th Commerce); set both to target one specific batch within that class.
export function addAnnouncement({ title, message, category, date, targetClass = "", targetBatch = "" }) {
  const all = readAll("announcements");
  all.push({
    id: genId(),
    title,
    message,
    category,
    date,
    targetClass,
    targetBatch,
    createdAt: Date.now(),
  });
  writeAll("announcements", all);
  return Promise.resolve();
}

export function updateAnnouncement(id, data) {
  writeAll(
    "announcements",
    readAll("announcements").map((a) => (a.id === id ? { ...a, ...data } : a))
  );
  return Promise.resolve();
}

export function deleteAnnouncement(id) {
  writeAll("announcements", readAll("announcements").filter((a) => a.id !== id));
  return Promise.resolve();
}

// Whether a given announcement should be visible to a given student, based on
// the announcement's (optional) class/batch targeting.
export function announcementAppliesToStudent(announcement, student) {
  if (!announcement.targetClass) return true; // untargeted = visible to everyone
  if (!student) return false;
  if (announcement.targetClass !== student.batch) return false;
  if (!announcement.targetBatch) return true; // targeted to the whole class
  return announcement.targetBatch === student.section;
}

/* ---------------- ACTIVITY LOG (staff change history) ---------------- */

// Every mutating action a staff member takes (add/edit/delete a student,
// mark attendance, add marks, save a timetable, upload/delete a file,
// publish an announcement, add/edit/delete a fee record) gets logged here so
// there's a record of which staff member made which change and when.
export function logActivity({ staffId, staffName, institute, message }) {
  const all = readAll("activityLog");
  all.push({
    id: genId(),
    staffId,
    staffName,
    institute,
    message,
    createdAt: Date.now(),
  });
  writeAll("activityLog", all);
  return Promise.resolve();
}

export function watchActivityLog(callback) {
  return watchCollection("activityLog", (all) =>
    callback([...all].sort((a, b) => b.createdAt - a.createdAt))
  );
}

/* ---------------- FEES ---------------- */

// A fee "record" is one billable line (e.g. a term or the full course fee).
// status is derived, not stored, so it's always up to date against today.
export function feeStatus(fee) {
  const due = Number(fee.totalAmount) - Number(fee.amountPaid || 0);
  if (due <= 0) return "Paid";
  if (Number(fee.amountPaid || 0) > 0) return "Partially Paid";
  if (fee.dueDate && new Date(fee.dueDate) < new Date()) return "Overdue";
  return "Due";
}

export function watchFeesForStudent(studentId, callback) {
  return watchCollection("fees", (all) => {
    callback(all.filter((f) => f.studentId === studentId).sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)));
  });
}

export function watchAllFees(callback) {
  return watchCollection("fees", (all) =>
    callback([...all].sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)))
  );
}

export function addFeeRecord({ studentId, term, totalAmount, amountPaid, dueDate, notes = "" }) {
  const all = readAll("fees");
  all.push({
    id: genId(),
    studentId,
    term,
    totalAmount: Number(totalAmount),
    amountPaid: Number(amountPaid || 0),
    dueDate,
    notes,
    createdAt: Date.now(),
  });
  writeAll("fees", all);
  return Promise.resolve();
}

export function updateFeeRecord(id, data) {
  const all = readAll("fees").map((f) => {
    if (f.id !== id) return f;
    const merged = { ...f, ...data };
    if (data.totalAmount !== undefined) merged.totalAmount = Number(merged.totalAmount);
    if (data.amountPaid !== undefined) merged.amountPaid = Number(merged.amountPaid);
    return merged;
  });
  writeAll("fees", all);
  return Promise.resolve();
}

export function deleteFeeRecord(id) {
  writeAll("fees", readAll("fees").filter((f) => f.id !== id));
  return Promise.resolve();
}

/* ---------------- RESULTS / MARKS ---------------- */

export function gradeFor(marksObtained, totalMarks) {
  const pct = (marksObtained / totalMarks) * 100;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 35) return "D";
  return "F";
}

export function watchResultsForStudent(studentId, callback) {
  return watchCollection("results", (all) => {
    callback(
      all
        .filter((r) => r.studentId === studentId)
        .sort((a, b) => new Date(b.testDate) - new Date(a.testDate))
    );
  });
}

export function getAllResults() {
  return Promise.resolve(readAll("results"));
}

// `testName` groups multiple subject scores under one test (e.g. all of
// "Unit Test 1"'s subject-wise marks share the same testName) so students can
// browse their marks test-by-test, not just subject-by-subject.
export function addResult({ studentId, subject, marksObtained, totalMarks, testDate, testName = "" }) {
  const all = readAll("results");
  all.push({
    id: genId(),
    studentId,
    subject,
    marksObtained: Number(marksObtained),
    totalMarks: Number(totalMarks),
    testDate,
    testName: testName.trim(),
    grade: gradeFor(Number(marksObtained), Number(totalMarks)),
  });
  writeAll("results", all);
  return Promise.resolve();
}

export function updateResult(id, data) {
  const all = readAll("results").map((r) => {
    if (r.id !== id) return r;
    const merged = { ...r, ...data };
    if (data.marksObtained !== undefined || data.totalMarks !== undefined) {
      merged.grade = gradeFor(Number(merged.marksObtained), Number(merged.totalMarks));
    }
    return merged;
  });
  writeAll("results", all);
  return Promise.resolve();
}

export function deleteResult(id) {
  writeAll("results", readAll("results").filter((r) => r.id !== id));
  return Promise.resolve();
}

// Unique test names already used (for teacher autocomplete when adding marks,
// so subject-wise entries for the same test line up under one label).
export function getAllTestNames() {
  const names = readAll("results")
    .map((r) => r.testName)
    .filter(Boolean);
  return Promise.resolve(Array.from(new Set(names)));
}

// Groups a student's results by test (testName, falling back to the test
// date for older/unlabeled records) so they can be browsed test-by-test —
// "Test 1", "Test 2", etc. — instead of one flat subject list. Each group's
// `overallPercentage` is the combined percentage across every subject in
// that test (total marks obtained / total marks possible).
export function groupResultsByTest(results) {
  const groups = new Map();
  for (const r of results) {
    const key = r.testName || `Untitled Test — ${r.testDate}`;
    if (!groups.has(key)) {
      groups.set(key, { testName: key, testDate: r.testDate, entries: [] });
    }
    const g = groups.get(key);
    g.entries.push(r);
    // Use the latest date among entries so a test spanning a couple of days
    // still sorts sensibly.
    if (new Date(r.testDate) > new Date(g.testDate)) g.testDate = r.testDate;
  }
  return Array.from(groups.values())
    .map((g) => {
      const obtained = g.entries.reduce((sum, r) => sum + r.marksObtained, 0);
      const total = g.entries.reduce((sum, r) => sum + r.totalMarks, 0);
      return {
        ...g,
        entries: g.entries.sort((a, b) => a.subject.localeCompare(b.subject)),
        overallPercentage: total > 0 ? Math.round((obtained / total) * 100) : 0,
      };
    })
    .sort((a, b) => new Date(b.testDate) - new Date(a.testDate));
}

/* ---------------- ATTENDANCE ---------------- */

export function setAttendance(studentId, date, status) {
  const all = readAll("attendance");
  const idx = all.findIndex((a) => a.studentId === studentId && a.date === date);
  if (idx === -1) {
    all.push({ id: genId(), studentId, date, status });
  } else {
    all[idx] = { ...all[idx], status };
  }
  writeAll("attendance", all);
  return Promise.resolve();
}

export function watchAttendanceForStudent(studentId, callback) {
  return watchCollection("attendance", (all) => {
    callback(all.filter((a) => a.studentId === studentId));
  });
}

export function getAttendanceForStudent(studentId) {
  return Promise.resolve(readAll("attendance").filter((a) => a.studentId === studentId));
}

export function summarizeAttendance(records, { month, year } = {}) {
  const filtered = records.filter((r) => {
    if (!month && !year) return true;
    const [y, m] = r.date.split("-");
    if (year && Number(y) !== year) return false;
    if (month && Number(m) !== month) return false;
    return true;
  });
  const present = filtered.filter((r) => r.status === "present").length;
  const absent = filtered.filter((r) => r.status === "absent").length;
  const total = present + absent;
  const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
  return { present, absent, total, percentage };
}

/* ---------------- FILES ---------------- */
// Stored as base64 data URLs directly in localStorage. Fine for a handful of
// small PDFs; not meant for large files or many uploads (localStorage is
// typically capped around 5-10MB per browser).

export function uploadFile(file, { batch = "general" } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const all = readAll("files");
      all.push({
        id: genId(),
        title: file.name,
        url: reader.result, // base64 data URL
        batch,
        uploadedAt: Date.now(),
      });
      writeAll("files", all);
      resolve(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function watchFiles(callback) {
  return watchCollection("files", (all) => {
    callback([...all].sort((a, b) => b.uploadedAt - a.uploadedAt));
  });
}

export function deleteFile(fileDoc) {
  writeAll("files", readAll("files").filter((f) => f.id !== fileDoc.id));
  return Promise.resolve();
}
