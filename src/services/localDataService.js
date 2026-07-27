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
  if (localStorage.getItem(KEYS.users)) return; // already seeded

  const teacherId = "demo-teacher-1";
  const studentId = "demo-student-1";
  const studentRecordId = genId();

  writeAll("users", [
    {
      id: teacherId,
      email: "teacher@shreeji.com",
      password: "teacher123",
      role: "teacher",
      name: "Mrs. Falguni Joshi",
    },
    {
      id: studentId,
      email: "student@shreeji.com",
      password: "student123",
      role: "student",
      name: "Aarav Patel",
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
      createdAt: Date.now() - 86400000 * 2,
    },
    {
      id: genId(),
      title: "Unit Test 3 Schedule",
      message: "Unit Test 3 (Accounts & Economics) will be held on Aug 10, 9 AM.",
      category: "Test",
      date: "2026-08-05",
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
      grade: "A",
    },
    {
      id: genId(),
      studentId: studentRecordId,
      subject: "Economics",
      marksObtained: 74,
      totalMarks: 100,
      testDate: "2026-06-12",
      grade: "B+",
    },
    {
      id: genId(),
      studentId: studentRecordId,
      subject: "Statistics",
      marksObtained: 91,
      totalMarks: 100,
      testDate: "2026-07-02",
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
    return raw ? JSON.parse(raw) : null;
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
export function upsertUser({ id, email, password, role, name }) {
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
      };
      writeAll("users", users);
      return Promise.resolve(id);
    }
  }
  const newId = genId();
  users.push({ id: newId, email, password, role, name });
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

export function addResult({ studentId, subject, marksObtained, totalMarks, testDate }) {
  const all = readAll("results");
  all.push({
    id: genId(),
    studentId,
    subject,
    marksObtained: Number(marksObtained),
    totalMarks: Number(totalMarks),
    testDate,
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
