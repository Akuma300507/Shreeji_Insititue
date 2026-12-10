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

import { getStudentInstitute, getInstituteForGroup, getAllGroups, getClassLabel } from "../data/commerce.js";
import { apiGet, apiPost, apiPut, apiDelete, getAuthToken, setAuthToken } from "./apiClient.js";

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
  admissions: "shreeji_admissions",
  admittedStudents: "shreeji_admitted_students",
  staffAttendance: "shreeji_staff_attendance",
  contactInquiries: "shreeji_contact_inquiries",
};

const bus = new EventTarget();
const emit = (key) => bus.dispatchEvent(new Event(key));

// In-memory store hydrated from MongoDB backend
const memoryStore = {};
let backendHydrated = false;

const isBrowserRuntime = () =>
  typeof window !== "undefined" && typeof document !== "undefined" && typeof fetch === "function";

const isBackendActive = () => isBrowserRuntime() && Boolean(getAuthToken());

export async function syncPortalFromBackend() {
  if (!isBackendActive()) return null;
  const payload = await apiGet("/sync");
  const collectionKeys = [
    "users",
    "students",
    "admissions",
    "admittedStudents",
    "attendance",
    "staffAttendance",
    "results",
    "fees",
    "timetable",
    "announcements",
    "files",
    "contactInquiries",
    "activityLog",
  ];
  collectionKeys.forEach((k) => {
    memoryStore[k] = Array.isArray(payload[k]) ? payload[k] : [];
  });
  backendHydrated = true;
  collectionKeys.forEach((k) => emit(k));
  return payload;
}

export function clearPortalMemoryCache() {
  backendHydrated = false;
  Object.keys(KEYS).forEach((k) => {
    if (k !== "session") {
      memoryStore[k] = [];
      emit(k);
    }
  });
}

function readAll(key) {
  if (backendHydrated || isBackendActive()) {
    return Array.isArray(memoryStore[key]) ? memoryStore[key] : [];
  }
  try {
    const raw = localStorage.getItem(KEYS[key]);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(key, data) {
  memoryStore[key] = data;
  if (!isBackendActive()) {
    try {
      localStorage.setItem(KEYS[key], JSON.stringify(data));
    } catch {
      // ignore storage limits
    }
  }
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

/** Helper to extract academic year from any record (student, admission, fee, result, attendance) */
export function getRecordAcademicYear(record) {
  if (!record) return "2026";
  if (record.academicYear) return String(record.academicYear);
  if (record.admissionDate && typeof record.admissionDate === "string") {
    const y = record.admissionDate.slice(0, 4);
    if (/^\d{4}$/.test(y)) return y;
  }
  if (record.registrationDate && typeof record.registrationDate === "string") {
    const y = record.registrationDate.slice(0, 4);
    if (/^\d{4}$/.test(y)) return y;
  }
  if (record.date && typeof record.date === "string") {
    const y = record.date.slice(0, 4);
    if (/^\d{4}$/.test(y)) return y;
  }
  if (record.testDate && typeof record.testDate === "string") {
    const y = record.testDate.slice(0, 4);
    if (/^\d{4}$/.test(y)) return y;
  }
  if (record.dueDate && typeof record.dueDate === "string") {
    const y = record.dueDate.slice(0, 4);
    if (/^\d{4}$/.test(y)) return y;
  }
  if (record.admittedAt) {
    const d = new Date(record.admittedAt);
    if (!isNaN(d.getTime())) return String(d.getFullYear());
  }
  if (record.createdAt) {
    const d = new Date(record.createdAt);
    if (!isNaN(d.getTime())) return String(d.getFullYear());
  }
  return "2026";
}

/** Filter an array of records by academic year ("2024", "2025", "2026", etc. or "all") */
export function filterByAcademicYear(records, year) {
  if (!Array.isArray(records)) return [];
  if (!year || year === "all" || year === "All" || year === "ALL") return records;
  return records.filter((rec) => getRecordAcademicYear(rec) === String(year));
}

/**
 * Automatically generates active academic session years for online registration forms.
 * - Dynamically generates current year and upcoming sessions (e.g. 2026, 2027, 2028).
 * - Automatically REMOVES past years that have already passed (e.g. 2024, 2025).
 * - Incorporates any custom future years created by staff.
 */
export function getActiveRegistrationYears(futureYearsAhead = 2) {
  const currentYear = new Date().getFullYear();
  const yearSet = new Set();

  // Current year + future consecutive years
  for (let i = 0; i <= futureYearsAhead; i++) {
    yearSet.add(currentYear + i);
  }

  // Any custom future years saved by staff
  try {
    const custom = localStorage.getItem("shreeji_available_years");
    if (custom) {
      const parsed = JSON.parse(custom);
      if (Array.isArray(parsed)) {
        parsed.forEach((y) => {
          const num = parseInt(String(y).slice(0, 4), 10);
          if (!isNaN(num) && num >= currentYear) {
            yearSet.add(num);
          }
        });
      }
    }
  } catch (e) {
    // ignore
  }

  const sortedYears = Array.from(yearSet).sort((a, b) => a - b);

  return sortedYears.map((yr) => {
    const yrStr = String(yr);
    const nextYrStr = String(yr + 1);
    let tag = "Upcoming";
    if (yr === currentYear) {
      tag = "Current Session";
    } else if (yr === currentYear + 1) {
      tag = "Upcoming Session";
    } else {
      tag = "Advance Registration";
    }

    return {
      value: yrStr,
      label: `${yrStr} – ${nextYrStr} Session (${tag})`,
      shortLabel: `${yrStr} Session`,
    };
  });
}

/* ---------------- CLEAN ADMIN INITIALIZATION (NO DEMO DATA) ---------------- */

export function seedIfEmpty() {
  try {
    if (!localStorage.getItem("shreeji_clean_p3_v1")) {
      Object.values(KEYS).forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {}
      });
      localStorage.setItem("shreeji_clean_p3_v1", "true");
    }
    // In offline/test environments without backend API, seed ONLY Admin ID P3
    if (typeof document === "undefined" && !localStorage.getItem(KEYS.users)) {
      writeAll("users", [
        {
          id: "admin-p3",
          adminId: "P3",
          email: "admin@shreejiinstitute.edu",
          password: "pragnesh@123",
          role: "admin",
          name: "Pragnesh",
          institute: "all",
          credentialsUpdatedByAdmin: true,
        },
      ]);
    }
  } catch {}
}

export function ensureCommerceStaffSeeded() {}
export function ensureSampleStudentsSeeded() {}
export function migrateLegacyTeacherRole() {}
export function ensureComputerInstituteDemoSeeded() {}
export function ensureAdminUserSeeded() {}
export function ensureEnhancedDataMigrated() {}

/* ---------------- AUTH ---------------- */

export function findUserByCredentials(email, password) {
  const cleanEmail = (email || "").trim().toLowerCase();
  const cleanPass = (password || "").trim();
  if (!cleanEmail || !cleanPass) return null;

  const users = readAll("users");

  const matchIdentifier = (u, ident) =>
    (u.email || "").trim().toLowerCase() === ident ||
    (u.studentId || "").trim().toLowerCase() === ident ||
    (u.rollNumber || "").trim().toLowerCase() === ident ||
    (u.staffId || "").trim().toLowerCase() === ident ||
    (u.adminId || "").trim().toLowerCase() === ident ||
    (u.id || "").trim().toLowerCase() === ident;

  // 1. Always check live stored users first so Admin updates to ID or Password take immediate effect
  const directMatch = users.find(
    (u) => matchIdentifier(u, cleanEmail) && (u.password || "").trim() === cleanPass
  );
  if (directMatch) return directMatch;

  // If identifier belongs to an existing user whose password didn't match, reject immediately
  if (users.some((u) => matchIdentifier(u, cleanEmail))) {
    return null;
  }

  // 2. Cross-reference students collection to allow login with Student ID or Roll Number
  const students = readAll("students");
  const studentMatch = students.find((s) => {
    const sId = (s.studentId || "").trim().toLowerCase();
    const sRoll = (s.rollNumber || "").trim().toLowerCase();
    const sEmail = (s.email || "").trim().toLowerCase();
    return (sId && sId === cleanEmail) || (sRoll && sRoll === cleanEmail) || (sEmail && sEmail === cleanEmail);
  });

  if (studentMatch) {
    const matchedUser = users.find(
      (u) =>
        (studentMatch.uid && u.id === studentMatch.uid) ||
        (studentMatch.email &&
          (u.email || "").trim().toLowerCase() === studentMatch.email.trim().toLowerCase())
    );
    if (matchedUser) {
      return (matchedUser.password || "").trim() === cleanPass ? matchedUser : null;
    }
  }

  return null;
}

/* ---------------- STAFF MANAGEMENT (Admin) ---------------- */

export function getAllStaffMembers() {
  const users = readAll("users");
  return users
    .filter((u) => u.role === "staff")
    .map((u, idx) => ({
      ...u,
      staffId: u.staffId || u.id || `STF-2026-${String(idx + 1).padStart(3, "0")}`,
      status: u.status || "active",
      designation: u.designation || (u.institute === "computer" ? "Computer Faculty" : "Commerce Faculty"),
      subject: u.subject || (u.institute === "computer" ? "Web & Programming" : "Accounts & Stats"),
      phone: u.phone || "+91 98765 43210",
    }));
}

export function watchAllStaffMembers(callback) {
  return watchCollection("users", (users) => {
    const staff = users
      .filter((u) => u.role === "staff")
      .map((u, idx) => ({
        ...u,
        staffId: u.staffId || u.id || `STF-2026-${String(idx + 1).padStart(3, "0")}`,
        status: u.status || "active",
        designation: u.designation || (u.institute === "computer" ? "Computer Faculty" : "Commerce Faculty"),
        subject: u.subject || (u.institute === "computer" ? "Web & Programming" : "Accounts & Stats"),
        phone: u.phone || "+91 98765 43210",
      }));
    callback(staff);
  });
}

export function generateNextStaffId(institute = "commerce") {
  const staff = getAllStaffMembers();
  const currentYear = new Date().getFullYear();
  let maxNum = 0;
  staff.forEach((s) => {
    const sid = s.staffId || s.id || "";
    const match = sid.match(/\d+$/);
    if (match) {
      const num = parseInt(match[0], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  const nextNum = maxNum + 1;
  return `STF-${currentYear}-${String(nextNum).padStart(3, "0")}`;
}

export function generateSecurePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let randomPart = "";
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Shreeji@${randomPart}`;
}

export async function addStaffMember(data) {
  if (isBackendActive()) {
    const { staff } = await apiPost("/staff", data);
    const withOneTimePass = {
      ...staff,
      password: staff.generatedPassword || data.password || "",
    };
    const users = readAll("users").filter((u) => u.id !== withOneTimePass.id);
    users.push(withOneTimePass);
    writeAll("users", users);
    await syncPortalFromBackend();
    return withOneTimePass;
  }

  const users = readAll("users");
  const cleanEmail = (data.email || "").trim().toLowerCase();
  const cleanId = (data.staffId || "").trim();

  // Validate duplicate email
  if (users.some((u) => (u.email || "").trim().toLowerCase() === cleanEmail)) {
    throw new Error(`A user with email "${cleanEmail}" already exists.`);
  }

  // Validate duplicate staff ID
  if (cleanId && users.some((u) => (u.staffId || u.id || "").trim().toLowerCase() === cleanId.toLowerCase())) {
    throw new Error(`A staff member with ID "${cleanId}" already exists.`);
  }

  const generatedId = cleanId || generateNextStaffId(data.institute);

  const newStaff = {
    id: generatedId,
    staffId: generatedId,
    name: (data.name || "").trim(),
    email: cleanEmail,
    password: (data.password || "").trim() || generateSecurePassword(),
    role: "staff",
    institute: data.institute || "commerce",
    phone: (data.phone || "").trim(),
    subject: (data.subject || "").trim(),
    designation: (data.designation || "").trim() || "Faculty",
    status: data.status || "active",
    createdAt: new Date().toISOString(),
  };

  users.push(newStaff);
  writeAll("users", users);

  logActivity({
    staffId: "admin",
    staffName: "Administrator",
    institute: newStaff.institute,
    message: `Added new staff member "${newStaff.name}" (${newStaff.staffId}) with email ${newStaff.email}`,
  });

  return newStaff;
}

export async function updateStaffMember(staffId, updates) {
  if (isBackendActive()) {
    const { staff } = await apiPut(`/staff/${encodeURIComponent(staffId)}`, updates);
    await syncPortalFromBackend();
    const activeSession = getSession();
    if (activeSession && activeSession.id === staff.id) {
      setSession({
        ...activeSession,
        name: staff.name,
        email: staff.email,
        staffId: staff.staffId,
      });
    }
    return {
      ...staff,
      ...(updates.password ? { password: updates.password } : {}),
    };
  }
  const users = readAll("users");
  const idx = users.findIndex(
    (u) => u.role === "staff" && (u.staffId === staffId || u.id === staffId)
  );
  if (idx === -1) {
    throw new Error("Staff member not found.");
  }

  const nextUpdates = { ...updates };

  // If staffId is changing, ensure no collisions across any user identifiers
  if (nextUpdates.staffId !== undefined) {
    const cleanStaffId = (nextUpdates.staffId || "").trim();
    if (!cleanStaffId) {
      throw new Error("Staff ID cannot be empty.");
    }
    const lowerId = cleanStaffId.toLowerCase();
    const idCollision = users.find(
      (u, i) =>
        i !== idx &&
        ((u.staffId || "").trim().toLowerCase() === lowerId ||
          (u.studentId || "").trim().toLowerCase() === lowerId ||
          (u.adminId || "").trim().toLowerCase() === lowerId ||
          (u.email || "").trim().toLowerCase() === lowerId ||
          (u.id || "").trim().toLowerCase() === lowerId)
    );
    if (idCollision) {
      throw new Error(`Staff ID "${cleanStaffId}" is already used by ${idCollision.name || idCollision.email}.`);
    }
    nextUpdates.staffId = cleanStaffId;
  }

  // If email is changing, ensure no collisions
  if (nextUpdates.email !== undefined) {
    const cleanEmail = (nextUpdates.email || "").trim().toLowerCase();
    const collision = users.find(
      (u, i) =>
        i !== idx &&
        ((u.email || "").trim().toLowerCase() === cleanEmail ||
          (u.staffId || "").trim().toLowerCase() === cleanEmail ||
          (u.studentId || "").trim().toLowerCase() === cleanEmail ||
          (u.adminId || "").trim().toLowerCase() === cleanEmail)
    );
    if (collision) {
      throw new Error(`Email "${cleanEmail}" is already used by another user.`);
    }
    nextUpdates.email = cleanEmail;
  }

  if (nextUpdates.password !== undefined) {
    const cleanPass = (nextUpdates.password || "").trim();
    if (!cleanPass) {
      delete nextUpdates.password;
    } else {
      nextUpdates.password = cleanPass;
    }
  }

  const touchedCredentials = Boolean(nextUpdates.staffId || nextUpdates.email || nextUpdates.password);

  users[idx] = {
    ...users[idx],
    ...nextUpdates,
    ...(touchedCredentials ? { credentialsUpdatedByAdmin: true } : {}),
    updatedAt: new Date().toISOString(),
  };

  writeAll("users", users);

  // Sync active session if updating currently logged-in staff
  const activeSession = getSession();
  if (activeSession && activeSession.id === users[idx].id) {
    setSession({
      ...activeSession,
      name: users[idx].name,
      email: users[idx].email,
      staffId: users[idx].staffId,
    });
  }

  logActivity({
    staffId: "admin",
    staffName: "Administrator",
    institute: users[idx].institute,
    message: `Updated profile & credentials for staff member "${users[idx].name}" (${users[idx].staffId || users[idx].id})`,
  });

  return users[idx];
}

export async function deleteStaffMember(staffId) {
  if (isBackendActive()) {
    await apiDelete(`/staff/${encodeURIComponent(staffId)}`);
    await syncPortalFromBackend();
    return true;
  }
  const users = readAll("users");
  const toDelete = users.find(
    (u) => u.role === "staff" && (u.staffId === staffId || u.id === staffId)
  );
  if (!toDelete) return false;

  const filtered = users.filter(
    (u) => !(u.role === "staff" && (u.staffId === staffId || u.id === staffId))
  );
  writeAll("users", filtered);

  logActivity({
    staffId: "admin",
    staffName: "Administrator",
    institute: toDelete.institute,
    message: `Deleted staff account "${toDelete.name}" (${toDelete.staffId || toDelete.id})`,
  });

  return true;
}

/* ---------------- STAFF ATTENDANCE ---------------- */

export function watchStaffAttendance(callback) {
  return watchCollection("staffAttendance", callback);
}

export function getAllStaffAttendance() {
  return readAll("staffAttendance");
}

export function getStaffAttendanceForDate(dateStr) {
  const all = readAll("staffAttendance");
  return all.filter((r) => r.date === dateStr);
}

export async function saveStaffAttendanceRecord(record) {
  if (isBackendActive()) {
    const { record: saved } = await apiPut("/staff-attendance", record);
    const all = readAll("staffAttendance").filter((r) => r.id !== saved.id);
    all.push(saved);
    writeAll("staffAttendance", all);
    return saved;
  }
  const all = readAll("staffAttendance");
  const idx = all.findIndex(
    (r) => r.date === record.date && (r.staffId === record.staffId || r.staffMemberId === record.staffMemberId)
  );
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...record, updatedAt: Date.now() };
  } else {
    all.push({ id: genId(), ...record, createdAt: Date.now() });
  }
  writeAll("staffAttendance", all);
  return Promise.resolve();
}

export async function saveBulkStaffAttendance(dateStr, recordsList) {
  if (isBackendActive()) {
    const { records } = await apiPut("/staff-attendance/bulk", { date: dateStr, records: recordsList });
    const filtered = readAll("staffAttendance").filter((r) => r.date !== dateStr);
    writeAll("staffAttendance", [...filtered, ...(records || [])]);
    return records || [];
  }
  const all = readAll("staffAttendance");
  const filtered = all.filter((r) => r.date !== dateStr);
  const toAdd = recordsList.map((rec) => ({
    id: rec.id || genId(),
    date: dateStr,
    staffId: rec.staffId,
    staffMemberId: rec.staffMemberId || rec.staffId,
    staffName: rec.staffName || "",
    institute: rec.institute || "commerce",
    status: rec.status || "present", // "present" | "absent" | "half_day" | "leave"
    inTime: rec.inTime || "09:00 AM",
    outTime: rec.outTime || "05:00 PM",
    remarks: rec.remarks || "",
    updatedAt: Date.now(),
  }));
  writeAll("staffAttendance", [...filtered, ...toAdd]);
  return Promise.resolve(toAdd);
}

export function getStaffAttendanceMonthlySummary(month, year) {
  const all = readAll("staffAttendance");
  const staff = getAllStaffMembers();

  const monthStr = String(month).padStart(2, "0");
  const yearStr = String(year);

  const monthRecords = all.filter((r) => {
    if (!r.date) return false;
    const [y, m] = r.date.split("-");
    return y === yearStr && m === monthStr;
  });

  const uniqueDates = new Set(monthRecords.map((r) => r.date));
  const workingDays = uniqueDates.size || 1;

  const staffSummary = staff.map((st) => {
    const sRecords = monthRecords.filter(
      (r) => r.staffId === st.id || r.staffMemberId === st.staffId
    );
    const present = sRecords.filter((r) => r.status === "present").length;
    const halfDay = sRecords.filter((r) => r.status === "half_day").length;
    const leave = sRecords.filter((r) => r.status === "leave").length;
    const absent = sRecords.filter((r) => r.status === "absent").length;

    const effectivePresent = present + halfDay * 0.5;
    const totalDaysRecorded = sRecords.length;
    const attendancePercentage =
      totalDaysRecorded > 0 ? Math.round((effectivePresent / totalDaysRecorded) * 100) : 0;

    return {
      staffId: st.staffId || st.id,
      id: st.id,
      name: st.name,
      institute: st.institute,
      designation: st.designation,
      subject: st.subject,
      phone: st.phone,
      workingDays: totalDaysRecorded,
      present,
      halfDay,
      leave,
      absent,
      effectivePresent,
      attendancePercentage,
    };
  });

  return {
    month,
    year,
    workingDays,
    totalRecords: monthRecords.length,
    staffSummary,
  };
}

export function ensureSampleStaffAttendanceSeeded() {
  // No demo data seeded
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
  emit("session");
}

export function clearSession() {
  localStorage.removeItem(KEYS.session);
  emit("session");
}

export function watchSession(callback) {
  const handler = () => callback(getSession());
  bus.addEventListener("session", handler);
  return () => bus.removeEventListener("session", handler);
}

/* ---------------- USERS (login accounts) ---------------- */

export function getAllUsers() {
  return Promise.resolve(readAll("users"));
}

// Creates a new login (or updates an existing one if `id` is passed) and
// returns the user id — use this id as a student/teacher record's `uid` field
// to link their profile data to their login.
export async function upsertUser({ id, email, password, role, name, institute, studentId, rollNumber, staffId, adminId }) {
  if (isBackendActive()) {
    const res = await apiPost("/users/upsert", {
      id,
      email,
      password,
      role,
      name,
      institute,
      studentId,
      rollNumber,
      staffId,
      adminId,
    });
    await syncPortalFromBackend();
    return res.id;
  }
  const users = readAll("users");
  if (id) {
    const idx = users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      const cleanEmail = email ? email.trim().toLowerCase() : users[idx].email;
      const touched = Boolean(email || password || studentId || rollNumber || staffId || adminId);
      users[idx] = {
        ...users[idx],
        email: cleanEmail,
        password: password || users[idx].password,
        role: role || users[idx].role,
        name: name || users[idx].name,
        institute: institute || users[idx].institute,
        ...(studentId !== undefined ? { studentId } : {}),
        ...(rollNumber !== undefined ? { rollNumber } : {}),
        ...(staffId !== undefined ? { staffId } : {}),
        ...(adminId !== undefined ? { adminId } : {}),
        ...(touched ? { credentialsUpdatedByAdmin: true } : {}),
      };
      writeAll("users", users);
      const active = getSession();
      if (active && active.id === id) {
        setSession({
          ...active,
          email: users[idx].email,
          name: users[idx].name,
          adminId: users[idx].adminId,
          staffId: users[idx].staffId,
          studentId: users[idx].studentId,
          rollNumber: users[idx].rollNumber,
        });
      }
      return Promise.resolve(id);
    }
  }
  const newId = genId();
  users.push({
    id: newId,
    email: email ? email.trim().toLowerCase() : "",
    password,
    role,
    name,
    institute,
    ...(studentId ? { studentId } : {}),
    ...(rollNumber ? { rollNumber } : {}),
    ...(staffId ? { staffId } : {}),
    ...(adminId ? { adminId } : {}),
  });
  writeAll("users", users);
  return Promise.resolve(newId);
}

export async function deleteUser(id) {
  if (isBackendActive()) {
    await apiDelete(`/users/${encodeURIComponent(id)}`);
    writeAll("users", readAll("users").filter((u) => u.id !== id));
    return;
  }
  writeAll("users", readAll("users").filter((u) => u.id !== id));
  return Promise.resolve();
}

/* ---------------- ADMIN CREDENTIAL MANAGEMENT (Admin, Staff & Students) ---------------- */

export function getAllAdminUsers() {
  const users = readAll("users");
  return users
    .filter((u) => u.role === "admin")
    .map((u, idx) => ({
      ...u,
      adminId: u.adminId || (idx === 0 ? "P3" : `ADM-${String(idx + 1).padStart(3, "0")}`),
    }));
}

export function watchAllAdminUsers(callback) {
  const send = () => callback(getAllAdminUsers());
  bus.addEventListener("users", send);
  send();
  return () => bus.removeEventListener("users", send);
}

export function getAllCredentialAccounts() {
  const users = readAll("users");
  const students = readAll("students");
  const admitted = readAll("admittedStudents");

  const admins = getAllAdminUsers();
  const staff = getAllStaffMembers();

  const studentAccounts = students.map((st, idx) => {
    const matchedUser =
      users.find(
        (u) =>
          u.role === "student" &&
          ((st.uid && u.id === st.uid) ||
            (st.id && u.id === st.id) ||
            (st.email && (u.email || "").trim().toLowerCase() === st.email.trim().toLowerCase()) ||
            (st.studentId && (u.studentId || "").trim().toLowerCase() === st.studentId.trim().toLowerCase()))
      ) || null;

    const matchedAdmitted =
      admitted.find(
        (a) =>
          (st.studentId && a.studentId === st.studentId) ||
          (st.email && (a.email || "").trim().toLowerCase() === st.email.trim().toLowerCase()) ||
          (st.rollNumber && a.rollNumber === st.rollNumber)
      ) || null;

    return {
      studentRecordId: st.id,
      userId: matchedUser?.id || null,
      hasLoginAccount: Boolean(matchedUser),
      role: "student",
      name: st.name || matchedUser?.name || "Student",
      studentId: matchedUser?.studentId || st.studentId || `STU-${String(idx + 1).padStart(3, "0")}`,
      rollNumber: st.rollNumber || matchedUser?.rollNumber || "—",
      email: matchedUser?.email || st.email || "",
      password: matchedUser?.password || matchedAdmitted?.generatedCredentials?.password || "",
      institute: st.institute || matchedUser?.institute || "commerce",
      classLabel: st.class || getClassLabel(st.batch) || "",
      academicYear: st.academicYear || "2026",
      credentialsUpdatedByAdmin: Boolean(matchedUser?.credentialsUpdatedByAdmin || st.credentialsUpdatedByAdmin),
      updatedAt: matchedUser?.updatedAt || st.updatedAt || null,
    };
  });

  // Also include any orphaned student user accounts without a matching student profile row
  users
    .filter((u) => u.role === "student")
    .forEach((u) => {
      const alreadyLinked = studentAccounts.some((sa) => sa.userId === u.id);
      if (!alreadyLinked) {
        studentAccounts.push({
          studentRecordId: null,
          userId: u.id,
          hasLoginAccount: true,
          role: "student",
          name: u.name || "Student",
          studentId: u.studentId || u.id,
          rollNumber: u.rollNumber || "—",
          email: u.email || "",
          password: u.password || "",
          institute: u.institute || "commerce",
          classLabel: "Portal Account",
          academicYear: "2026",
          credentialsUpdatedByAdmin: Boolean(u.credentialsUpdatedByAdmin),
          updatedAt: u.updatedAt || null,
        });
      }
    });

  return {
    admins,
    staff,
    students: studentAccounts,
  };
}

export function watchAllCredentialAccounts(callback) {
  const send = () => callback(getAllCredentialAccounts());
  bus.addEventListener("users", send);
  bus.addEventListener("students", send);
  bus.addEventListener("admittedStudents", send);
  send();
  return () => {
    bus.removeEventListener("users", send);
    bus.removeEventListener("students", send);
    bus.removeEventListener("admittedStudents", send);
  };
}

export async function updateUserCredentials({
  userId,
  studentRecordId,
  role = "student",
  loginId,
  email,
  rollNumber,
  password,
  name,
}) {
  if (isBackendActive()) {
    const res = await apiPost("/credentials/update", {
      userId,
      studentRecordId,
      role,
      loginId,
      email,
      rollNumber,
      password,
      name,
    });
    if (res.token) {
      setAuthToken(res.token);
    }
    const activeSession = getSession();
    if (activeSession && res.user && activeSession.id === res.user.id) {
      setSession({
        ...activeSession,
        name: res.user.name,
        email: res.user.email,
        adminId: res.user.adminId,
        staffId: res.user.staffId,
        studentId: res.user.studentId,
        rollNumber: res.user.rollNumber,
      });
    }
    await syncPortalFromBackend();
    return res.user;
  }
  const users = readAll("users");
  const students = readAll("students");
  const admitted = readAll("admittedStudents");

  const cleanRole = role || "student";
  const cleanLoginId = (loginId || "").trim();
  const cleanEmail = (email || "").trim().toLowerCase();
  const cleanRoll = (rollNumber || "").trim();
  const cleanName = (name || "").trim();
  const hasNewPassword = typeof password === "string" && password.trim().length > 0;
  const cleanPassword = hasNewPassword ? password.trim() : "";

  if (!cleanLoginId && !cleanEmail) {
    throw new Error("Either a Login ID or Email address is required.");
  }

  let userIdx = userId ? users.findIndex((u) => u.id === userId) : -1;
  let studentIdx = -1;

  if (cleanRole === "student") {
    studentIdx = students.findIndex(
      (s) =>
        (studentRecordId && s.id === studentRecordId) ||
        (userId && (s.uid === userId || s.id === userId))
    );
    if (userIdx === -1 && studentIdx !== -1) {
      const st = students[studentIdx];
      userIdx = users.findIndex(
        (u) =>
          u.role === "student" &&
          ((st.uid && u.id === st.uid) ||
            (st.email && (u.email || "").trim().toLowerCase() === st.email.trim().toLowerCase()) ||
            (st.studentId && (u.studentId || "").trim().toLowerCase() === st.studentId.trim().toLowerCase()))
      );
    }
  }

  if (userIdx === -1 && cleanRole !== "student") {
    throw new Error("Account not found.");
  }

  if (userIdx === -1 && !hasNewPassword) {
    throw new Error("Please enter a password to activate portal login for this student.");
  }

  const targetUserId = userIdx !== -1 ? users[userIdx].id : genId();

  // Enforce uniqueness across all other user login identifiers
  const identifiersToCheck = [cleanEmail, cleanLoginId.toLowerCase()].filter(Boolean);
  for (const ident of identifiersToCheck) {
    const collision = users.find(
      (u, idx) =>
        idx !== userIdx &&
        ((u.email || "").trim().toLowerCase() === ident ||
          (u.studentId || "").trim().toLowerCase() === ident ||
          (u.staffId || "").trim().toLowerCase() === ident ||
          (u.adminId || "").trim().toLowerCase() === ident ||
          (u.id || "").trim().toLowerCase() === ident)
    );
    if (collision) {
      throw new Error(
        `Login ID or Email "${ident === cleanEmail ? cleanEmail : cleanLoginId}" is already in use by ${collision.name || collision.email}.`
      );
    }
  }

  const existingUser = userIdx !== -1 ? users[userIdx] : null;
  const targetStudent = studentIdx !== -1 ? students[studentIdx] : null;

  const oldEmail = (existingUser?.email || targetStudent?.email || "").trim().toLowerCase();
  const oldStudentId = (existingUser?.studentId || targetStudent?.studentId || "").trim();
  const oldRollNumber = (targetStudent?.rollNumber || existingUser?.rollNumber || "").trim();

  const finalPassword = hasNewPassword ? cleanPassword : existingUser?.password || generateSecurePassword();
  const finalName = cleanName || existingUser?.name || targetStudent?.name || "Account User";
  const nowIso = new Date().toISOString();

  const updatedUser = {
    ...(existingUser || {}),
    id: targetUserId,
    role: cleanRole,
    name: finalName,
    email: cleanEmail || existingUser?.email || "",
    password: finalPassword,
    institute:
      existingUser?.institute ||
      targetStudent?.institute ||
      (cleanRole === "admin" ? "all" : "commerce"),
    credentialsUpdatedByAdmin: true,
    updatedAt: nowIso,
  };

  if (cleanRole === "admin") {
    updatedUser.adminId = cleanLoginId || existingUser?.adminId || "P3";
  } else if (cleanRole === "staff") {
    updatedUser.staffId = cleanLoginId || existingUser?.staffId || existingUser?.id;
  } else if (cleanRole === "student") {
    updatedUser.studentId = cleanLoginId || existingUser?.studentId || targetStudent?.studentId || "";
    const resolvedRoll = cleanRoll || existingUser?.rollNumber || targetStudent?.rollNumber;
    if (resolvedRoll && resolvedRoll !== "—") {
      updatedUser.rollNumber = resolvedRoll;
    }
  }

  if (userIdx !== -1) {
    users[userIdx] = updatedUser;
  } else {
    users.push(updatedUser);
  }
  writeAll("users", users);

  if (cleanRole === "student") {
    if (studentIdx !== -1) {
      const st = students[studentIdx];
      const finalRoll = cleanRoll && cleanRoll !== "—" ? cleanRoll : st.rollNumber || "";
      students[studentIdx] = {
        ...st,
        uid: targetUserId,
        name: finalName,
        email: updatedUser.email,
        studentId: updatedUser.studentId,
        rollNumber: finalRoll,
        courses: Array.isArray(st.courses)
          ? st.courses.map((c) => ({ ...c, rollNumber: finalRoll || c.rollNumber }))
          : st.courses,
        credentialsUpdatedByAdmin: true,
        updatedAt: Date.now(),
      };
      writeAll("students", students);
    }

    let admChanged = false;
    const nextAdmitted = admitted.map((adm) => {
      const matches =
        (oldStudentId && adm.studentId === oldStudentId) ||
        (oldEmail && (adm.email || "").trim().toLowerCase() === oldEmail) ||
        (oldRollNumber && adm.rollNumber === oldRollNumber && adm.fullName === finalName);
      if (!matches) return adm;
      admChanged = true;
      const finalRoll = cleanRoll && cleanRoll !== "—" ? cleanRoll : adm.rollNumber || "";
      return {
        ...adm,
        fullName: finalName,
        email: updatedUser.email,
        studentId: updatedUser.studentId,
        rollNumber: finalRoll,
        credentialsUpdatedByAdmin: true,
        generatedCredentials: {
          ...(adm.generatedCredentials || {}),
          studentId: updatedUser.studentId,
          rollNumber: finalRoll,
          email: updatedUser.email,
          password: finalPassword,
        },
      };
    });
    if (admChanged) writeAll("admittedStudents", nextAdmitted);
  }

  // Keep current active browser session synced if the modified account is currently logged in
  const activeSession = getSession();
  if (activeSession && activeSession.id === targetUserId) {
    setSession({
      ...activeSession,
      name: updatedUser.name,
      email: updatedUser.email,
      adminId: updatedUser.adminId,
      staffId: updatedUser.staffId,
      studentId: updatedUser.studentId,
      rollNumber: updatedUser.rollNumber,
    });
  }

  const roleLabel =
    cleanRole === "admin" ? "Admin" : cleanRole === "staff" ? "Staff" : "Student";
  logActivity({
    staffId: "admin",
    staffName: "Administrator",
    institute: updatedUser.institute || "all",
    message: `updated login ID & credentials for ${roleLabel} "${updatedUser.name}" (${cleanLoginId || updatedUser.email})`,
  });

  return updatedUser;
}

/* ---------------- STUDENTS ---------------- */

export function getAllStudents() {
  return Promise.resolve(readAll("students"));
}

export function watchAllStudents(callback) {
  return watchCollection("students", callback);
}

export function getStudentByUid(uid) {
  const users = readAll("users");
  const u = users.find((x) => x.id === uid);
  const students = readAll("students");
  const student =
    students.find(
      (s) =>
        s.uid === uid ||
        s.id === uid ||
        (u?.email && (s.email || "").toLowerCase() === u.email.toLowerCase()) ||
        (u?.studentId && s.studentId === u.studentId) ||
        (u?.rollNumber && s.rollNumber === u.rollNumber)
    ) || null;

  return Promise.resolve(student);
}

export async function addStudent(data) {
  if (isBackendActive()) {
    const { student } = await apiPost("/students", data);
    const students = readAll("students");
    students.push(student);
    writeAll("students", students);
    return student;
  }
  const students = readAll("students");
  students.push({ id: genId(), ...data, createdAt: Date.now() });
  writeAll("students", students);
  return Promise.resolve();
}

export async function updateStudent(studentId, data) {
  if (isBackendActive()) {
    const { student } = await apiPut(`/students/${encodeURIComponent(studentId)}`, data);
    const students = readAll("students").map((s) => (s.id === studentId ? student : s));
    writeAll("students", students);
    return student;
  }
  const students = readAll("students").map((s) =>
    s.id === studentId ? { ...s, ...data } : s
  );
  writeAll("students", students);
  return Promise.resolve();
}

export async function deleteStudent(studentId) {
  if (isBackendActive()) {
    await apiDelete(`/students/${encodeURIComponent(studentId)}`);
    writeAll("students", readAll("students").filter((s) => s.id !== studentId));
    return;
  }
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

export async function saveTimetableDay(batch, day, entries) {
  if (isBackendActive()) {
    const { timetable } = await apiPut("/timetable", { batch, day, entries });
    const all = readAll("timetable");
    const idx = all.findIndex((t) => t.batch === batch);
    if (idx === -1) all.push(timetable);
    else all[idx] = timetable;
    writeAll("timetable", all);
    return;
  }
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
        const enriched = (t.days?.[d] || []).map((entry) => ({
          ...entry,
          courseSlug: key,
          courseLabel: getClassLabel(key) || key,
        }));
        merged.days[d] = [...merged.days[d], ...enriched];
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
export async function addAnnouncement({ title, message, category, date, targetClass = "", targetBatch = "", institute }) {
  const inst = institute || (targetClass ? getInstituteForGroup(targetClass) : undefined);
  if (isBackendActive()) {
    const { announcement } = await apiPost("/announcements", {
      title,
      message,
      category,
      date,
      targetClass,
      targetBatch,
      institute: inst,
    });
    const all = readAll("announcements");
    all.push(announcement);
    writeAll("announcements", all);
    return;
  }
  const all = readAll("announcements");
  all.push({
    id: genId(),
    title,
    message,
    category,
    date,
    targetClass,
    targetBatch,
    institute: inst,
    createdAt: Date.now(),
  });
  writeAll("announcements", all);
  return Promise.resolve();
}

export async function updateAnnouncement(id, data) {
  if (isBackendActive()) {
    const { announcement } = await apiPut(`/announcements/${encodeURIComponent(id)}`, data);
    writeAll(
      "announcements",
      readAll("announcements").map((a) => (a.id === id ? announcement : a))
    );
    return;
  }
  writeAll(
    "announcements",
    readAll("announcements").map((a) => (a.id === id ? { ...a, ...data } : a))
  );
  return Promise.resolve();
}

export async function deleteAnnouncement(id) {
  if (isBackendActive()) {
    await apiDelete(`/announcements/${encodeURIComponent(id)}`);
    writeAll("announcements", readAll("announcements").filter((a) => a.id !== id));
    return;
  }
  writeAll("announcements", readAll("announcements").filter((a) => a.id !== id));
  return Promise.resolve();
}

// Whether a given announcement should be visible to a given student, based on
// the announcement's (optional) class/batch targeting and institute.
export function announcementAppliesToStudent(announcement, student) {
  if (!student) return false;
  const studentInst = getStudentInstitute(student);
  if (announcement.institute && announcement.institute !== studentInst) {
    return false;
  }
  if (!announcement.targetClass) return true; // untargeted within institute = visible to all students in that institute
  if (Array.isArray(student.courses) && student.courses.length > 0) {
    return student.courses.some((c) => {
      const matchCourse = c.courseSlug === announcement.targetClass;
      const matchBatch = !announcement.targetBatch || c.batch === announcement.targetBatch;
      return matchCourse && matchBatch;
    });
  }
  if (student.batch !== announcement.targetClass) return false;
  if (!announcement.targetBatch) return true;
  return announcement.targetBatch === student.section;
}

/* ---------------- ACTIVITY LOG (staff change history) ---------------- */

// Every mutating action a staff member takes (add/edit/delete a student,
// mark attendance, add marks, save a timetable, upload/delete a file,
// publish an announcement, add/edit/delete a fee record) gets logged here so
// there's a record of which staff member made which change and when.
export function isAdminActivityEntry(entry) {
  if (!entry) return false;
  if (entry.actorRole === "admin") return true;
  if (entry.actorRole === "staff" || entry.actorRole === "system") return false;
  const users = readAll("users");
  const staffIds = new Set();
  const adminIds = new Set(["admin", "admin-p3"]);
  const adminNames = new Set(["administrator"]);
  users.forEach((u) => {
    if (u.role === "staff") {
      if (u.id) staffIds.add(String(u.id).trim().toLowerCase());
      if (u.staffId) staffIds.add(String(u.staffId).trim().toLowerCase());
    } else if (u.role === "admin") {
      if (u.id) adminIds.add(String(u.id).trim().toLowerCase());
      if (u.adminId) adminIds.add(String(u.adminId).trim().toLowerCase());
      if (u.name) adminNames.add(String(u.name).trim().toLowerCase());
    }
  });
  const sid = String(entry.staffId || "").trim().toLowerCase();
  if (sid && staffIds.has(sid)) return false;
  if (sid && adminIds.has(sid)) return true;
  const sname = String(entry.staffName || "").trim().toLowerCase();
  if (sname && adminNames.has(sname)) return true;
  if (entry.institute === "all") return true;
  return false;
}

export function logActivity({ staffId, staffName, actorRole, institute, message }) {
  const session = getSession();
  const resolvedRole =
    actorRole ||
    (staffId === "system"
      ? "system"
      : staffId === "admin" || staffId === "admin-p3" || session?.role === "admin"
      ? "admin"
      : "staff");

  if (isBackendActive()) {
    apiPost("/activity-log", { staffId, staffName, actorRole: resolvedRole, institute, message })
      .then(({ entry }) => {
        const all = readAll("activityLog");
        all.push(entry);
        writeAll("activityLog", all);
      })
      .catch(() => {});
    return Promise.resolve();
  }
  const all = readAll("activityLog");
  all.push({
    id: genId(),
    staffId,
    staffName,
    actorRole: resolvedRole,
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

export async function deleteActivityLogEntry(id) {
  if (isBackendActive()) {
    await apiDelete(`/activity-log/${encodeURIComponent(id)}`);
    writeAll("activityLog", readAll("activityLog").filter((entry) => entry.id !== id));
    return;
  }
  const all = readAll("activityLog");
  writeAll("activityLog", all.filter((entry) => entry.id !== id));
  return Promise.resolve();
}

export async function clearActivityLog(institute) {
  const session = getSession();
  const isAdmin = session?.role === "admin";
  if (isBackendActive()) {
    const q = institute ? `?institute=${encodeURIComponent(institute)}` : "";
    await apiDelete(`/activity-log${q}`);
    if (isAdmin) {
      if (!institute || institute === "all") {
        writeAll("activityLog", []);
      } else {
        const remaining = readAll("activityLog").filter(
          (entry) => entry.institute && entry.institute !== institute
        );
        writeAll("activityLog", remaining);
      }
    } else {
      const remaining = readAll("activityLog").filter(
        (entry) => isAdminActivityEntry(entry) || (entry.institute && entry.institute !== institute)
      );
      writeAll("activityLog", remaining);
    }
    return;
  }
  if (isAdmin) {
    if (!institute || institute === "all") {
      writeAll("activityLog", []);
    } else {
      const all = readAll("activityLog");
      const remaining = all.filter((entry) => entry.institute && entry.institute !== institute);
      writeAll("activityLog", remaining);
    }
  } else {
    const all = readAll("activityLog");
    const remaining = all.filter(
      (entry) => isAdminActivityEntry(entry) || (entry.institute && entry.institute !== institute)
    );
    writeAll("activityLog", remaining);
  }
  return Promise.resolve();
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
    const students = readAll("students");
    const st = students.find(
      (s) =>
        s.id === studentId ||
        s.uid === studentId ||
        s.studentId === studentId ||
        s.rollNumber === studentId
    );
    const idSet = new Set([studentId]);
    if (st) {
      if (st.id) idSet.add(st.id);
      if (st.uid) idSet.add(st.uid);
      if (st.studentId) idSet.add(st.studentId);
      if (st.rollNumber) idSet.add(st.rollNumber);
    }
    callback(all.filter((f) => idSet.has(f.studentId)).sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)));
  });
}

export function watchAllFees(callback) {
  try {
    ensureEnhancedDataMigrated();
  } catch (e) {
    // ignore
  }
  return watchCollection("fees", (all) =>
    callback([...all].sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)))
  );
}

export function getFeeInstallments(fee) {
  if (Array.isArray(fee.installments) && fee.installments.length > 0) {
    return fee.installments;
  }
  const total = Number(fee.totalAmount) || 0;
  const paid = Number(fee.amountPaid) || 0;
  const half = Math.round(total / 2);
  const inst1Paid = Math.min(half, paid);
  const inst2Paid = Math.max(0, paid - half);
  return [
    {
      id: "inst-1",
      name: "1st Installment",
      amount: half,
      paidAmount: inst1Paid,
      dueDate: fee.dueDate || "",
      paidDate: inst1Paid >= half ? "2026-06-15" : "",
      status:
        inst1Paid >= half
          ? "Paid"
          : inst1Paid > 0
          ? "Partially Paid"
          : fee.dueDate && new Date(fee.dueDate) < new Date()
          ? "Overdue"
          : "Due",
    },
    {
      id: "inst-2",
      name: "2nd Installment",
      amount: total - half,
      paidAmount: inst2Paid,
      dueDate: fee.dueDate || "",
      paidDate: inst2Paid >= total - half ? "2026-09-15" : "",
      status:
        inst2Paid >= total - half
          ? "Paid"
          : inst2Paid > 0
          ? "Partially Paid"
          : "Due",
    },
  ];
}

export function getStudentCourses(student) {
  if (!student) return [];
  if (Array.isArray(student.courses) && student.courses.length > 0) {
    return student.courses;
  }
  if (student.batch) {
    return [
      {
        courseSlug: student.batch,
        courseName: student.class || student.batch,
        timing: student.section ? `Batch ${student.section}` : "Regular Timing",
        batch: student.section || "A",
        rollNumber: student.rollNumber || "—",
      },
    ];
  }
  return [];
}

export async function addFeeRecord({
  studentId,
  term,
  courseSlug,
  totalAmount,
  amountPaid,
  dueDate,
  notes = "",
  installments = [],
  paymentHistory = [],
  academicYear,
}) {
  if (isBackendActive()) {
    const { fee } = await apiPost("/fees", {
      studentId,
      term,
      courseSlug,
      totalAmount,
      amountPaid,
      dueDate,
      notes,
      installments,
      paymentHistory,
      academicYear,
    });
    const all = readAll("fees").filter((f) => f.id !== fee.id);
    all.push(fee);
    writeAll("fees", all);
    return fee;
  }
  const all = readAll("fees");
  const students = readAll("students");
  const st = students.find(
    (s) => s.id === studentId || s.uid === studentId || s.studentId === studentId || s.rollNumber === studentId
  );
  const normalizedStudentId = st?.id || studentId;
  const isCommerce =
    st?.institute === "commerce" ||
    (st?.class && st.class.toLowerCase().includes("commerce")) ||
    (st?.batch && st.batch.toLowerCase().includes("commerce"));

  const finalTerm = isCommerce ? "Annual Tuition Fees" : term || "Course Fee";
  const idSet = new Set([studentId, st?.id, st?.uid, st?.studentId, st?.rollNumber].filter(Boolean));

  // Guarantee there is no duplicate fee record for the same student (and course for computer)!
  const existingIdx = all.findIndex((f) => {
    if (!idSet.has(f.studentId)) return false;
    if (isCommerce) return true;
    const cleanSlug = String(courseSlug || "").toLowerCase();
    const cleanTerm = String(finalTerm || "").toLowerCase();
    if (cleanSlug && String(f.courseSlug || "").toLowerCase() === cleanSlug) return true;
    if (cleanTerm && String(f.term || "").toLowerCase() === cleanTerm) return true;
    return !cleanSlug && !f.courseSlug;
  });

  if (existingIdx !== -1) {
    all[existingIdx] = {
      ...all[existingIdx],
      studentId: normalizedStudentId,
      term: finalTerm,
      ...(courseSlug ? { courseSlug } : {}),
      ...(academicYear ? { academicYear } : {}),
      totalAmount: Number(totalAmount),
      amountPaid: Number(amountPaid || 0),
      dueDate: dueDate || all[existingIdx].dueDate,
      notes: notes || all[existingIdx].notes,
      installments: installments && installments.length > 0 ? installments : all[existingIdx].installments,
      paymentHistory:
        paymentHistory && paymentHistory.length > 0
          ? paymentHistory
          : all[existingIdx].paymentHistory,
    };
    writeAll("fees", all);
    return Promise.resolve(all[existingIdx]);
  }

  const newRecord = {
    id: genId(),
    studentId: normalizedStudentId,
    term: finalTerm,
    ...(courseSlug ? { courseSlug } : {}),
    ...(academicYear ? { academicYear } : {}),
    totalAmount: Number(totalAmount),
    amountPaid: Number(amountPaid || 0),
    dueDate,
    notes,
    installments: installments && installments.length > 0 ? installments : undefined,
    paymentHistory: Array.isArray(paymentHistory) ? paymentHistory : [],
    createdAt: Date.now(),
  };
  all.push(newRecord);
  writeAll("fees", all);
  return Promise.resolve(newRecord);
}

export async function updateFeeRecord(id, data) {
  const safeData = { ...(data || {}) };
  // Never allow reassigning an existing fee record to another student
  delete safeData.studentId;
  delete safeData.id;

  if (isBackendActive()) {
    const { fee } = await apiPut(`/fees/${encodeURIComponent(id)}`, safeData);
    const currentFees = readAll("fees");
    const nextFees = currentFees.some((f) => f.id === id)
      ? currentFees.map((f) => (f.id === id ? fee : f))
      : [...currentFees, fee];
    writeAll("fees", nextFees);
    return fee;
  }
  const students = readAll("students");
  const all = readAll("fees").map((f) => {
    if (f.id !== id) return f;
    const st = students.find(
      (s) =>
        s.id === f.studentId ||
        s.uid === f.studentId ||
        s.studentId === f.studentId ||
        s.rollNumber === f.studentId
    );
    const isCommerce =
      st?.institute === "commerce" ||
      (st?.class && st.class.toLowerCase().includes("commerce")) ||
      (st?.batch && st.batch.toLowerCase().includes("commerce")) ||
      (f.term && f.term.toLowerCase().includes("tuition"));

    const merged = { ...f, ...safeData };
    if (isCommerce) merged.term = "Annual Tuition Fees";
    if (safeData.totalAmount !== undefined) merged.totalAmount = Number(merged.totalAmount);
    if (safeData.amountPaid !== undefined) merged.amountPaid = Number(merged.amountPaid);
    if (safeData.installments !== undefined) merged.installments = safeData.installments;
    if (safeData.paymentHistory !== undefined) merged.paymentHistory = safeData.paymentHistory;
    return merged;
  });
  writeAll("fees", all);
  return Promise.resolve();
}

export async function deleteFeeRecord(id) {
  if (isBackendActive()) {
    await apiDelete(`/fees/${encodeURIComponent(id)}`);
    writeAll("fees", readAll("fees").filter((f) => f.id !== id));
    return;
  }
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
export async function addResult({ studentId, subject, marksObtained, totalMarks, testDate, testName = "" }) {
  if (isBackendActive()) {
    const { result } = await apiPost("/results", {
      studentId,
      subject,
      marksObtained,
      totalMarks,
      testDate,
      testName,
    });
    const all = readAll("results");
    all.push(result);
    writeAll("results", all);
    return result;
  }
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

export async function updateResult(id, data) {
  if (isBackendActive()) {
    const { result } = await apiPut(`/results/${encodeURIComponent(id)}`, data);
    writeAll(
      "results",
      readAll("results").map((r) => (r.id === id ? result : r))
    );
    return result;
  }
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

export async function deleteResult(id) {
  if (isBackendActive()) {
    await apiDelete(`/results/${encodeURIComponent(id)}`);
    writeAll("results", readAll("results").filter((r) => r.id !== id));
    return;
  }
  writeAll("results", readAll("results").filter((r) => r.id !== id));
  return Promise.resolve();
}

/** Clear all recorded test results from the results collection */
export async function clearAllResults() {
  if (isBackendActive()) {
    await apiDelete("/results");
    writeAll("results", []);
    return;
  }
  writeAll("results", []);
  localStorage.setItem("shreeji_results_cleared_clean_v1", "true");
  return Promise.resolve();
}

/** Ensure any legacy demo results are removed on first run */
export function ensureDemoResultsRemoved() {
  const cleared = localStorage.getItem("shreeji_results_cleared_clean_v1");
  if (!cleared) {
    writeAll("results", []);
    localStorage.setItem("shreeji_results_cleared_clean_v1", "true");
  }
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
        obtainedTotal: obtained,
        marksTotal: total,
        entries: g.entries.sort((a, b) => a.subject.localeCompare(b.subject)),
        overallPercentage: total > 0 ? Math.round((obtained / total) * 100) : 0,
      };
    })
    .sort((a, b) => new Date(b.testDate) - new Date(a.testDate));
}

/* ---------------- ATTENDANCE ---------------- */

export async function setAttendance(studentId, date, status, courseSlug) {
  if (isBackendActive()) {
    const { record } = await apiPut("/attendance", { studentId, date, status, courseSlug });
    const all = readAll("attendance").filter((a) => a.id !== record.id);
    all.push(record);
    writeAll("attendance", all);
    return record;
  }
  const all = readAll("attendance");
  const idx = all.findIndex((a) => {
    if (a.studentId !== studentId || a.date !== date) return false;
    if (courseSlug) {
      return a.courseSlug ? a.courseSlug === courseSlug : true;
    }
    return !a.courseSlug || a.courseSlug === "all";
  });
  if (idx === -1) {
    all.push({
      id: genId(),
      studentId,
      date,
      status,
      ...(courseSlug ? { courseSlug } : {}),
    });
  } else {
    all[idx] = {
      ...all[idx],
      status,
      ...(courseSlug ? { courseSlug } : {}),
    };
  }
  writeAll("attendance", all);
  return Promise.resolve();
}

export function watchAttendanceForStudent(studentId, callback, courseSlug) {
  return watchCollection("attendance", (all) => {
    const students = readAll("students");
    const st = students.find(
      (s) =>
        s.id === studentId ||
        s.uid === studentId ||
        s.studentId === studentId ||
        s.rollNumber === studentId
    );
    const idSet = new Set([studentId]);
    if (st) {
      if (st.id) idSet.add(st.id);
      if (st.uid) idSet.add(st.uid);
      if (st.studentId) idSet.add(st.studentId);
    }
    let filtered = all.filter((a) => idSet.has(a.studentId));
    if (courseSlug && courseSlug !== "all") {
      filtered = filtered.filter((a) => a.courseSlug === courseSlug || !a.courseSlug);
    }
    callback(filtered);
  });
}

export function watchAllAttendance(callback) {
  return watchCollection("attendance", callback);
}

export function getAllAttendance() {
  return Promise.resolve(readAll("attendance"));
}

export function getAttendanceForStudent(studentId, courseSlug) {
  const students = readAll("students");
  const st = students.find((s) => s.id === studentId || s.uid === studentId || s.studentId === studentId);
  const idSet = new Set([studentId]);
  if (st) {
    if (st.id) idSet.add(st.id);
    if (st.uid) idSet.add(st.uid);
    if (st.studentId) idSet.add(st.studentId);
  }
  let filtered = readAll("attendance").filter((a) => idSet.has(a.studentId));
  if (courseSlug && courseSlug !== "all") {
    filtered = filtered.filter((a) => a.courseSlug === courseSlug || !a.courseSlug);
  }
  return Promise.resolve(filtered);
}

export function summarizeAttendance(records, { month, year } = {}) {
  const filtered = records.filter((r) => {
    if (!month && !year) return true;
    const [y, m] = r.date.split("-");
    if (year && Number(y) !== year) return false;
    if (month && Number(m) !== month) return false;
    return true;
  });
  const present = filtered.filter((r) => r.status === "present" || r.status === "P").length;
  const absent = filtered.filter((r) => r.status === "absent" || r.status === "A").length;
  const total = present + absent;
  const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
  return { present, absent, total, percentage };
}

/* ---------------- FILES ---------------- */
// Stored as base64 data URLs directly in localStorage. Fine for a handful of
// small PDFs; not meant for large files or many uploads (localStorage is
// typically capped around 5-10MB per browser).

export function uploadFile(file, { batch = "general", institute, fileType = "notes" } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const [classId] = batch.split("::");
      const inst = institute || (batch !== "general" ? getInstituteForGroup(classId) : undefined);
      const filePayload = {
        id: genId(),
        title: file.name,
        url: reader.result, // base64 data URL
        batch,
        institute: inst,
        fileType: fileType || "notes",
        size: file.size,
        uploadedAt: Date.now(),
      };

      if (isBackendActive()) {
        try {
          const { file: savedFile } = await apiPost("/files", filePayload);
          const all = readAll("files");
          all.push(savedFile);
          writeAll("files", all);
          resolve(savedFile.url || reader.result);
        } catch (err) {
          reject(err);
        }
        return;
      }

      const all = readAll("files");
      all.push(filePayload);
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

export async function deleteFile(fileDoc) {
  if (isBackendActive()) {
    await apiDelete(`/files/${encodeURIComponent(fileDoc.id)}`);
    writeAll("files", readAll("files").filter((f) => f.id !== fileDoc.id));
    return;
  }
  writeAll("files", readAll("files").filter((f) => f.id !== fileDoc.id));
  return Promise.resolve();
}

/* ---------------- WEBSITE CONTACT INQUIRIES ---------------- */

export function watchContactInquiries(callback) {
  return watchCollection("contactInquiries", (all) => {
    callback([...all].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
  });
}

export function getAllContactInquiries() {
  return Promise.resolve(readAll("contactInquiries"));
}

export async function addContactInquiry(data) {
  if (isBrowserRuntime()) {
    const { inquiry } = await apiPost("/public/inquiries", data);
    if (backendHydrated) {
      const all = readAll("contactInquiries");
      all.unshift(inquiry);
      writeAll("contactInquiries", all);
    }
    return inquiry;
  }
  const all = readAll("contactInquiries");
  const inquiry = {
    id: genId(),
    name: (data.name || "").trim(),
    email: (data.email || "").trim(),
    phone: (data.phone || "").trim(),
    subject: (data.subject || "Course Inquiry").trim(),
    message: (data.message || "").trim(),
    status: "new", // "new" | "replied" | "closed"
    createdAt: Date.now(),
    dateStr: new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  all.unshift(inquiry);
  writeAll("contactInquiries", all);

  try {
    logActivity({
      staffId: "system",
      staffName: "Website Visitor",
      institute: "general",
      message: `submitted a website inquiry from "${inquiry.name}" regarding "${inquiry.subject}"`,
    });
  } catch (e) {
    // ignore
  }

  return Promise.resolve(inquiry);
}

export async function updateContactInquiryStatus(id, status) {
  if (isBackendActive()) {
    const { inquiry } = await apiPut(`/inquiries/${encodeURIComponent(id)}/status`, { status });
    writeAll(
      "contactInquiries",
      readAll("contactInquiries").map((i) => (i.id === id ? inquiry : i))
    );
    return;
  }
  const all = readAll("contactInquiries");
  const idx = all.findIndex((i) => i.id === id);
  if (idx !== -1) {
    all[idx] = { ...all[idx], status };
    writeAll("contactInquiries", all);
  }
  return Promise.resolve();
}

export async function deleteContactInquiry(id) {
  if (isBackendActive()) {
    await apiDelete(`/inquiries/${encodeURIComponent(id)}`);
    writeAll("contactInquiries", readAll("contactInquiries").filter((i) => i.id !== id));
    return;
  }
  const all = readAll("contactInquiries").filter((i) => i.id !== id);
  writeAll("contactInquiries", all);
  return Promise.resolve();
}

export function ensureSampleContactInquiriesSeeded() {
  // No demo data seeded
}

/* ---------------- ADMISSIONS & ONLINE REGISTRATIONS ---------------- */

export function watchAdmissions(callback) {
  return watchCollection("admissions", (all) => {
    callback([...all].sort((a, b) => b.createdAt - a.createdAt));
  });
}

export function getAllAdmissions() {
  return Promise.resolve(readAll("admissions"));
}

export async function addAdmissionRegistration(data) {
  if (isBrowserRuntime()) {
    const { registration } = await apiPost("/public/registrations", data);
    if (backendHydrated) {
      await syncPortalFromBackend();
    }
    return registration;
  }
  const all = readAll("admissions");
  const count = all.length + 1;
  const regDate = data.registrationDate || new Date().toISOString().slice(0, 10);
  const academicYear = String(
    data.academicYear ||
    (regDate && regDate.length >= 4 ? regDate.slice(0, 4) : "2026")
  );
  const institute = data.institute || "commerce";
  const isComp = institute === "computer";
  const prefix = isComp ? "APP-COMP" : "APP-COMM";
  const appNumber = `${prefix}-${academicYear}-${String(count).padStart(3, "0")}`;

  const regCourses = Array.isArray(data.courses) && data.courses.length > 0
    ? data.courses
    : (data.classOrCourse
        ? [{ courseSlug: data.classOrCourse, courseName: data.className || data.classOrCourse, timing: data.preferredTiming || "Regular" }]
        : []);

  const regClassName = regCourses.length > 1
    ? regCourses.map((c) => c.courseName).join(" & ")
    : (data.className || data.classOrCourse || (isComp ? "Web Development" : "12th Commerce (GSEB)"));

  const assignedBatch = data.classOrCourse || (isComp ? "web-development" : "12th-commerce");
  const timing = data.preferredTiming || "Morning";
  const assignedSection = timing.toLowerCase().includes("morn")
    ? "Morning"
    : timing.toLowerCase().includes("after")
    ? "Afternoon"
    : timing.toLowerCase().includes("even")
    ? "Evening"
    : "A";

  // 1. Auto-generate Student Roll Number
  const assignedRoll = (data.rollNumber || suggestNextRollNumber(assignedBatch)).trim();

  // 2. Generate Student Portal Login ID & Password
  const rawMobile = (data.mobile || "").replace(/\D/g, "");
  const mobileLast4 = rawMobile.length >= 4 ? rawMobile.slice(-4) : String(Math.floor(1000 + Math.random() * 9000));
  let cleanEmail = (data.email || "").trim().toLowerCase();
  if (!cleanEmail) {
    const namePart = (data.fullName || "student")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ".")
      .replace(/\.+/g, ".")
      .replace(/^\.|\.$/g, "");
    cleanEmail = `${namePart || "student"}.${Math.floor(100 + Math.random() * 900)}@shreeji.com`;
  }
  const cleanPassword = data.password ? data.password.trim() : `shreeji${mobileLast4}`;

  // 3. Create or Update Student User in `users`
  const users = readAll("users");
  let studentUid = null;
  const existingUserIdx = users.findIndex((u) => u.email === cleanEmail);
  if (existingUserIdx !== -1) {
    users[existingUserIdx] = {
      ...users[existingUserIdx],
      email: cleanEmail,
      password: cleanPassword,
      role: "student",
      name: data.fullName,
      institute,
    };
    studentUid = users[existingUserIdx].id;
  } else {
    studentUid = genId();
    users.push({
      id: studentUid,
      email: cleanEmail,
      password: cleanPassword,
      role: "student",
      name: data.fullName,
      institute,
    });
  }
  writeAll("users", users);

  // 4. Create Student Record in `students`
  const students = readAll("students");
  const studentRecordId = genId();

  const studentCourses = isComp
    ? (regCourses.length > 0
        ? regCourses.map((c) => ({
            courseSlug: c.courseSlug || assignedBatch,
            courseName: c.courseName || regClassName,
            timing: c.timing || timing,
            batch: assignedSection,
            rollNumber: assignedRoll,
            academicYear,
            fee: Number(c.fee) || 0,
          }))
        : [
            {
              courseSlug: assignedBatch,
              courseName: regClassName,
              timing: timing,
              batch: assignedSection,
              rollNumber: assignedRoll,
              academicYear,
              fee: Number(data.totalFee) || 25000,
            },
          ])
    : undefined;

  const newStudent = {
    id: studentRecordId,
    uid: studentUid,
    name: data.fullName || "New Student",
    rollNumber: assignedRoll,
    class: regClassName,
    batch: assignedBatch,
    section: assignedSection,
    academicYear,
    courses: studentCourses,
    parentName: data.parentName || "—",
    mobile: data.mobile || "—",
    email: cleanEmail,
    institute,
    photo: null,
    admittedAt: Date.now(),
  };
  students.push(newStudent);
  writeAll("students", students);

  // 5. Create Initial Fee Record in `fees`
  const feeTotal = Number(data.totalFee) || (isComp ? 25000 : 22000);
  const halfFee = Math.round(feeTotal / 2);
  const fees = readAll("fees");
  fees.push({
    id: genId(),
    studentId: studentRecordId,
    academicYear,
    term: isComp ? `Course Fee (${regClassName})` : `Annual Tuition Fees ${academicYear}`,
    courseSlug: assignedBatch,
    totalAmount: feeTotal,
    amountPaid: 0,
    dueDate: `${academicYear}-12-31`,
    notes: `Registered online via Application #${appNumber}. Roll No: ${assignedRoll}.`,
    installments: [
      {
        id: "inst-1",
        name: "1st Installment",
        amount: halfFee,
        paidAmount: 0,
        dueDate: `${academicYear}-11-30`,
        status: "Due",
      },
      {
        id: "inst-2",
        name: "2nd Installment",
        amount: feeTotal - halfFee,
        paidAmount: 0,
        dueDate: `${Number(academicYear) + 1}-01-31`,
        status: "Due",
      },
    ],
    createdAt: Date.now(),
  });
  writeAll("fees", fees);

  // 6. Save in `admittedStudents`
  const allAdmitted = readAll("admittedStudents");
  const admissionRecord = {
    id: genId(),
    studentId: assignedRoll,
    rollNumber: assignedRoll,
    academicYear,
    admissionDate: regDate,
    dob: data.dob || "",
    fullName: data.fullName || "",
    relationType: "Father",
    fatherOrHusbandName: data.parentName || "",
    parentName: data.parentName || "",
    programName: regClassName,
    programId: assignedBatch,
    courses: studentCourses,
    category: "General",
    gender: data.gender || "Male",
    address: data.area || "",
    pincode: "",
    contactNo: data.mobile || "",
    mobile: data.mobile || "",
    email: cleanEmail,
    qualifications: {
      ssc: { board: data.board || "", year: "", percentage: data.percentage || "" },
      hsc: { board: "", year: "", percentage: "" },
      degree: { board: "", year: "", percentage: "" },
    },
    trainingStartDate: regDate,
    courseTotalFees: feeTotal,
    paidFees: 0,
    totalFee: feeTotal,
    paidFee: 0,
    batchTiming: timing,
    photo: null,
    generatedCredentials: {
      email: cleanEmail,
      password: cleanPassword,
      rollNumber: assignedRoll,
    },
    createdAt: Date.now(),
  };
  allAdmitted.push(admissionRecord);
  writeAll("admittedStudents", allAdmitted);

  // 7. Save Application in `admissions`
  const newRegistration = {
    id: genId(),
    applicationNumber: appNumber,
    academicYear,
    fullName: data.fullName || "",
    gender: data.gender || "Other",
    dob: data.dob || "",
    mobile: data.mobile || "",
    email: cleanEmail,
    parentName: data.parentName || "",
    parentMobile: data.parentMobile || "",
    area: data.area || "",
    institute,
    classOrCourse: assignedBatch,
    className: regClassName,
    preferredTiming: timing,
    courses: regCourses,
    additionalCourses: data.additionalCourses || [],
    board: data.board || "",
    schoolName: data.schoolName || "",
    passedStandard: data.passedStandard || "",
    percentage: data.percentage || "",
    qualification: data.qualification || "",
    additionalDetails: data.additionalDetails || "",
    registrationDate: regDate,
    status: "admitted", // Automatically admitted
    admittedAt: Date.now(),
    admittedStudentId: studentRecordId,
    assignedRollNumber: assignedRoll,
    assignedSection,
    generatedCredentials: {
      email: cleanEmail,
      password: cleanPassword,
      rollNumber: assignedRoll,
    },
    createdAt: Date.now(),
  };

  all.push(newRegistration);
  writeAll("admissions", all);

  // 8. Log System Activity
  logActivity({
    staffName: "Online Portal System",
    institute,
    message: `New student registration completed for ${data.fullName} (App #${appNumber}). Student Portal Login and Roll No #${assignedRoll} generated automatically.`,
  });

  return Promise.resolve(newRegistration);
}

export async function updateAdmission(id, data) {
  if (isBackendActive()) {
    const { admission } = await apiPut(`/admissions/${encodeURIComponent(id)}`, data);
    writeAll(
      "admissions",
      readAll("admissions").map((a) => (a.id === id ? admission : a))
    );
    return admission;
  }
  const all = readAll("admissions");
  const idx = all.findIndex((a) => a.id === id);
  if (idx !== -1) {
    all[idx] = { ...all[idx], ...data };
    writeAll("admissions", all);
  }
  return Promise.resolve();
}

export async function deleteAdmission(id) {
  if (isBackendActive()) {
    await apiDelete(`/admissions/${encodeURIComponent(id)}`);
    writeAll("admissions", readAll("admissions").filter((a) => a.id !== id));
    return;
  }
  const all = readAll("admissions").filter((a) => a.id !== id);
  writeAll("admissions", all);
  return Promise.resolve();
}

export function suggestNextRollNumber(classOrCourseId, students) {
  const prefixMap = {
    "12th-commerce": "12C-",
    "11th-commerce": "11C-",
    "bcom": "BC-",
    "mcom": "MC-",
    "ca-foundation": "CA-",
    "cma-foundation": "CMA-",
    "web-development": "WD-",
    "python-programming": "PY-",
    "graphic-design": "GD-",
    "tally-prime": "TL-",
    "ccc": "CC-",
    "advance-excel": "EX-",
    "react-js": "RJ-",
    "java-programming": "JV-",
  };
  let prefix = prefixMap[classOrCourseId];
  if (!prefix && classOrCourseId) {
    const raw = String(classOrCourseId).toLowerCase();
    const matchNum = raw.match(/^(\d+)(?:th|st|nd|rd)?[-_]?([a-z0-9]+)?/);
    if (matchNum && matchNum[1]) {
      const num = matchNum[1];
      const restLetter = matchNum[2] ? matchNum[2][0].toUpperCase() : "C";
      prefix = `${num}${restLetter}-`;
    } else {
      const parts = raw.split(/[^a-z0-9]+/).filter(Boolean);
      if (parts.length >= 2) {
        prefix = `${parts.map((p) => p[0].toUpperCase()).slice(0, 3).join("")}-`;
      } else if (parts.length === 1 && parts[0].length >= 2) {
        prefix = `${parts[0].slice(0, 3).toUpperCase()}-`;
      }
    }
  }
  if (!prefix) prefix = "STU-";

  const studentPool = Array.isArray(students) && students.length > 0 ? students : readAll("students");
  const existing = (studentPool || [])
    .filter((s) => s.batch === classOrCourseId || (s.courses && s.courses.some((c) => c.courseSlug === classOrCourseId)))
    .map((s) => s.rollNumber || "")
    .filter((r) => r.startsWith(prefix));

  let maxNum = 0;
  existing.forEach((r) => {
    const num = parseInt(r.replace(prefix, ""), 10);
    if (!isNaN(num) && num > maxNum) maxNum = num;
  });
  return `${prefix}${String(maxNum + 1).padStart(3, "0")}`;
}

export async function finalizeAdmission({
  registrationId,
  rollNumber,
  batch,
  section,
  email,
  password,
  totalFee,
  staffId,
  staffName,
}) {
  if (isBackendActive()) {
    const result = await apiPost(`/admissions/${encodeURIComponent(registrationId)}/finalize`, {
      rollNumber,
      batch,
      section,
      email,
      password,
      totalFee,
      staffId,
      staffName,
    });
    await syncPortalFromBackend();
    return result;
  }
  const registrations = readAll("admissions");
  const reg = registrations.find((r) => r.id === registrationId);
  if (!reg) return Promise.reject(new Error("Registration not found."));

  const institute = reg.institute || "commerce";
  const isComp = institute === "computer";
  const cleanEmail = (email || reg.email || `student_${Date.now()}@shreeji.com`).trim().toLowerCase();
  const cleanPassword = (password || generateSecurePassword()).trim();

  const assignedBatch = batch || reg.classOrCourse || (isComp ? "web-development" : "12th-commerce");
  const assignedClassName = getClassLabel(assignedBatch) || reg.className || assignedBatch;
  const assignedSection = section || (isComp ? "Morning" : "A");
  const assignedRoll = rollNumber || reg.assignedRollNumber || reg.applicationNumber;

  // 1. Create or Update User Login
  const users = readAll("users");
  let studentUid = null;
  const existingUserIdx = users.findIndex((u) => u.email === cleanEmail);
  if (existingUserIdx !== -1) {
    users[existingUserIdx] = {
      ...users[existingUserIdx],
      email: cleanEmail,
      password: cleanPassword,
      role: "student",
      name: reg.fullName,
      institute,
    };
    studentUid = users[existingUserIdx].id;
  } else {
    studentUid = genId();
    users.push({
      id: studentUid,
      email: cleanEmail,
      password: cleanPassword,
      role: "student",
      name: reg.fullName,
      institute,
    });
  }
  writeAll("users", users);

  // 2. Create or Update Student Record in `students`
  const students = readAll("students");
  let studentRecordId = reg.admittedStudentId;
  const existingStudentIdx = students.findIndex(
    (s) => s.id === reg.admittedStudentId || (s.registrationId && s.registrationId === reg.id)
  );

  const studentData = {
    uid: studentUid,
    name: reg.fullName,
    rollNumber: assignedRoll,
    class: assignedClassName,
    batch: assignedBatch,
    section: assignedSection,
    courses: isComp
      ? [
          {
            courseSlug: assignedBatch,
            courseName: assignedClassName,
            timing: assignedSection ? `Batch ${assignedSection}` : reg.preferredTiming || "Regular",
            batch: assignedSection,
            rollNumber: assignedRoll,
          },
        ]
      : undefined,
    parentName: reg.parentName || "—",
    mobile: reg.mobile || "—",
    email: cleanEmail,
    institute,
    registrationId: reg.id,
    admittedAt: Date.now(),
  };

  if (existingStudentIdx !== -1) {
    studentRecordId = students[existingStudentIdx].id;
    students[existingStudentIdx] = {
      ...students[existingStudentIdx],
      ...studentData,
      id: studentRecordId,
    };
  } else {
    studentRecordId = genId();
    students.push({
      id: studentRecordId,
      ...studentData,
    });
  }
  writeAll("students", students);

  // 3. Create Initial Fee Record
  const feeAmount = Number(totalFee) || (institute === "commerce" ? 22000 : 25000);
  const half = Math.round(feeAmount / 2);
  const fees = readAll("fees");
  const existingFeeIdx = fees.findIndex((f) => f.studentId === studentRecordId);
  if (existingFeeIdx === -1) {
    fees.push({
      id: genId(),
      studentId: studentRecordId,
      term: institute === "commerce" ? "Annual Tuition Fees" : `Course Fee (${assignedClassName})`,
      totalAmount: feeAmount,
      amountPaid: 0,
      dueDate: "2026-11-30",
      notes: `Enrolled via Application #${reg.applicationNumber}. Payable in 2 installments.`,
      installments: [
        {
          id: "inst-1",
          name: "1st Installment",
          amount: half,
          paidAmount: 0,
          dueDate: "2026-11-15",
          status: "Due",
        },
        {
          id: "inst-2",
          name: "2nd Installment",
          amount: feeAmount - half,
          paidAmount: 0,
          dueDate: "2027-01-15",
          status: "Due",
        },
      ],
      createdAt: Date.now(),
    });
    writeAll("fees", fees);
  }

  // 4. Update Registration Status
  reg.status = "admitted";
  reg.admittedAt = Date.now();
  reg.admittedStudentId = studentRecordId;
  reg.assignedRollNumber = assignedRoll;
  reg.assignedSection = assignedSection;
  reg.className = assignedClassName;
  reg.classOrCourse = assignedBatch;
  reg.generatedCredentials = {
    email: cleanEmail,
    password: cleanPassword,
    rollNumber: assignedRoll,
  };
  writeAll("admissions", registrations);

  // 5. Log Activity
  logActivity({
    staffId,
    staffName,
    institute,
    message: `finalized offline admission for ${reg.fullName} (App #${reg.applicationNumber}) & generated student portal login (Roll #${assignedRoll})`,
  });

  return Promise.resolve({
    studentId: studentRecordId,
    studentUid,
    rollNumber: assignedRoll,
    email: cleanEmail,
    password: cleanPassword,
    className: assignedClassName,
    batch: assignedBatch,
    section: assignedSection,
    applicationNumber: reg.applicationNumber,
    name: reg.fullName,
    institute,
  });
}

export async function createAdmissionAndEnrollStudent(data) {
  if (isBackendActive()) {
    const result = await apiPost("/admissions/walk-in", data);
    await syncPortalFromBackend();
    return result;
  }
  const allAdmissions = readAll("admissions");
  const institute = data.institute || "commerce";
  const isComp = institute === "computer";

  // Generate unique application number
  const prefix = isComp ? "APP-COMP-2026-" : "APP-COMM-2026-";
  const existingNums = allAdmissions
    .filter((a) => (a.applicationNumber || "").startsWith(prefix))
    .map((a) => parseInt(a.applicationNumber.replace(prefix, ""), 10))
    .filter((n) => !isNaN(n));
  const nextAppNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : allAdmissions.length + 1;
  const applicationNumber = `${prefix}${String(nextAppNum).padStart(3, "0")}`;

  const assignedBatch = data.classOrCourse || (isComp ? "web-development" : "12th-commerce");
  const assignedClassName = data.className || getClassLabel(assignedBatch) || assignedBatch;
  const assignedSection = data.section || (isComp ? "Morning" : "A");
  const cleanEmail = (data.email || `student_${Date.now()}@shreeji.com`).trim().toLowerCase();
  const cleanPassword = (data.password || generateSecurePassword()).trim();
  const status = data.status || "admitted"; // "admitted" | "finalized" | "pending"
  const isEnrolling = status === "admitted" || status === "finalized";

  const admissionId = genId();
  let studentRecordId = null;
  let studentUid = null;
  const assignedRoll = data.rollNumber || applicationNumber;

  if (isEnrolling) {
    studentUid = genId();
    studentRecordId = genId();

    // 1. Create or update user login in `users`
    const users = readAll("users");
    const existingUserIdx = users.findIndex((u) => u.email === cleanEmail);
    if (existingUserIdx !== -1) {
      users[existingUserIdx] = {
        ...users[existingUserIdx],
        name: data.fullName,
        email: cleanEmail,
        password: cleanPassword,
        role: "student",
        institute,
      };
      studentUid = users[existingUserIdx].id;
    } else {
      users.push({
        id: studentUid,
        email: cleanEmail,
        password: cleanPassword,
        role: "student",
        name: data.fullName,
        institute,
      });
    }
    writeAll("users", users);

    // 2. Create student record in `students`
    const students = readAll("students");
    const newStudent = {
      id: studentRecordId,
      uid: studentUid,
      name: data.fullName,
      rollNumber: assignedRoll,
      class: assignedClassName,
      batch: assignedBatch,
      section: assignedSection,
      courses: isComp
        ? [
            {
              courseSlug: assignedBatch,
              courseName: assignedClassName,
              timing: assignedSection ? `Batch ${assignedSection}` : data.preferredTiming || "Regular",
              batch: assignedSection,
              rollNumber: assignedRoll,
            },
          ]
        : undefined,
      parentName: data.parentName || "—",
      mobile: data.mobile || "—",
      email: cleanEmail,
      institute,
      registrationId: admissionId,
      admittedAt: Date.now(),
    };
    students.push(newStudent);
    writeAll("students", students);

    // 3. Create initial fee record
    const feeAmount = Number(data.totalFee) || (isComp ? 25000 : 22000);
    const half = Math.round(feeAmount / 2);
    const fees = readAll("fees");
    fees.push({
      id: genId(),
      studentId: studentRecordId,
      term: institute === "commerce" ? "Annual Tuition Fees" : `Course Fee (${assignedClassName})`,
      totalAmount: feeAmount,
      amountPaid: 0,
      dueDate: "2026-11-30",
      notes: `Walk-in Admission #${applicationNumber}. Enrolled by ${data.staffName || "Staff"}.`,
      installments: [
        {
          id: "inst-1",
          name: "1st Installment",
          amount: half,
          paidAmount: 0,
          dueDate: "2026-11-15",
          status: "Due",
        },
        {
          id: "inst-2",
          name: "2nd Installment",
          amount: feeAmount - half,
          paidAmount: 0,
          dueDate: "2027-01-15",
          status: "Due",
        },
      ],
      createdAt: Date.now(),
    });
    writeAll("fees", fees);
  }

  // 4. Create Admission Record
  const newAdmission = {
    id: admissionId,
    applicationNumber,
    fullName: data.fullName,
    gender: data.gender || "Other",
    dob: data.dob || "",
    mobile: data.mobile,
    email: cleanEmail,
    parentName: data.parentName || "—",
    parentMobile: data.parentMobile || "",
    area: data.area || "Ahmedabad",
    institute,
    classOrCourse: assignedBatch,
    className: assignedClassName,
    preferredTiming: data.preferredTiming || (isComp ? `${assignedSection} Batch` : "Regular"),
    board: data.board || (isComp ? "Other" : "GSEB"),
    schoolName: data.schoolName || "",
    passedStandard: data.passedStandard || "",
    percentage: data.percentage || "",
    qualification: data.qualification || "",
    additionalDetails: data.additionalDetails || "Walk-in admission recorded by staff.",
    registrationDate: new Date().toISOString().slice(0, 10),
    status,
    admittedAt: isEnrolling ? Date.now() : null,
    admittedStudentId: studentRecordId,
    assignedRollNumber: assignedRoll,
    assignedSection: assignedSection,
    generatedCredentials: isEnrolling
      ? {
          email: cleanEmail,
          password: cleanPassword,
          rollNumber: assignedRoll,
        }
      : null,
    createdAt: Date.now(),
  };

  allAdmissions.push(newAdmission);
  writeAll("admissions", allAdmissions);

  // 5. Activity Log
  logActivity({
    staffId: data.staffId,
    staffName: data.staffName,
    institute,
    message: isEnrolling
      ? `added walk-in student "${data.fullName}" (Roll #${assignedRoll}) with portal login & admission #${applicationNumber}`
      : `recorded walk-in admission inquiry for "${data.fullName}" (App #${applicationNumber})`,
  });

  return Promise.resolve({
    admission: newAdmission,
    studentId: studentRecordId,
    studentUid,
    rollNumber: assignedRoll,
    email: cleanEmail,
    password: cleanPassword,
    applicationNumber,
    className: assignedClassName,
    batch: assignedBatch,
    section: assignedSection,
    name: data.fullName,
    institute,
  });
}

export function ensureSampleAdmissionsSeeded() {}

/* ---------------- ADMITTED STUDENTS & ADMISSIONS WORKFLOW ---------------- */

export function watchAdmittedStudents(callback) {
  return watchCollection("admittedStudents", (all) => {
    callback([...all].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
  });
}

export function getAllAdmittedStudents() {
  return Promise.resolve(readAll("admittedStudents"));
}

export function watchRegistrations(callback) {
  return watchCollection("admissions", (all) => {
    callback([...all].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
  });
}

export async function deleteRegistration(id) {
  if (isBackendActive()) {
    await apiDelete(`/admissions/${encodeURIComponent(id)}`);
    writeAll("admissions", readAll("admissions").filter((r) => r.id !== id));
    return;
  }
  const all = readAll("admissions");
  const filtered = all.filter((r) => r.id !== id);
  writeAll("admissions", filtered);
  return Promise.resolve();
}

export async function deleteAdmittedStudent(id) {
  if (isBackendActive()) {
    await apiDelete(`/admitted-students/${encodeURIComponent(id)}`);
    await syncPortalFromBackend();
    return;
  }
  const all = readAll("admittedStudents");
  const target = all.find((a) => a.id === id);
  const filtered = all.filter((a) => a.id !== id);
  writeAll("admittedStudents", filtered);

  if (target?.studentRecordId) {
    const students = readAll("students").filter((s) => s.id !== target.studentRecordId);
    writeAll("students", students);
  }
  return Promise.resolve();
}

export async function addAdmittedStudent(data) {
  if (isBackendActive()) {
    const { admittedStudent } = await apiPost("/admitted-students", data);
    await syncPortalFromBackend();
    return admittedStudent;
  }
  const allAdmitted = readAll("admittedStudents");
  const institute = data.institute || "commerce";
  const isComp = institute === "computer";
  const academicYear = String(
    data.academicYear ||
    (data.admissionDate && data.admissionDate.length >= 4 ? data.admissionDate.slice(0, 4) : "2026")
  );

  // Roll number (added by staff or auto-suggested)
  const rollNumber = (
    data.rollNumber ||
    data.studentId ||
    suggestNextRollNumber(data.programId || (isComp ? "web-development" : "12th-commerce"))
  ).trim();

  // Student Login ID is the Email ID (generated if not provided)
  let cleanEmail = (data.email || "").trim().toLowerCase();
  if (!cleanEmail) {
    const namePart = (data.fullName || "student")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ".")
      .replace(/\.+/g, ".")
      .replace(/^\.|\.$/g, "");
    cleanEmail = `${namePart || "student"}.${Math.floor(100 + Math.random() * 900)}@shreeji.com`;
  }

  const cleanPassword = (data.password || `shreeji${Math.floor(1000 + Math.random() * 9000)}`).trim();

  // 1. Create or update user login in `users`
  const users = readAll("users");
  let studentUid = null;
  const existingUserIdx = users.findIndex((u) => u.email === cleanEmail);
  if (existingUserIdx !== -1) {
    users[existingUserIdx] = {
      ...users[existingUserIdx],
      name: data.fullName,
      password: cleanPassword,
      role: "student",
      institute,
    };
    studentUid = users[existingUserIdx].id;
  } else {
    studentUid = genId();
    users.push({
      id: studentUid,
      email: cleanEmail,
      password: cleanPassword,
      role: "student",
      name: data.fullName,
      institute,
    });
  }
  writeAll("users", users);

  // 2. Create or update student record in `students`
  const students = readAll("students");
  const registrationsForLookup = readAll("admissions");
  const linkedReg = data.registrationId
    ? registrationsForLookup.find((r) => r.id === data.registrationId)
    : null;
  const existingStuIdx = students.findIndex(
    (s) =>
      (linkedReg?.admittedStudentId && s.id === linkedReg.admittedStudentId) ||
      (studentUid && s.uid === studentUid && (s.email || "").toLowerCase() === cleanEmail)
  );
  const studentRecordId = existingStuIdx !== -1 ? students[existingStuIdx].id : genId();
  const batchSlug = data.programId || (isComp ? "web-development" : "12th-commerce");
  const primaryTiming = data.batchTiming || (isComp ? "Morning (8:00 AM – 10:00 AM)" : "Regular");
  const sectionName = primaryTiming.includes("Morning") ? "Morning" : primaryTiming.includes("Evening") ? "Evening" : "A";

  const studentCourses = Array.isArray(data.courses) && data.courses.length > 0
    ? data.courses.map((c) => ({
        ...c,
        rollNumber: rollNumber,
        fee: Number(c.fee != null ? c.fee : c.courseTotalFees) || 0,
        paidFee: Number(c.paidFee != null ? c.paidFee : c.paidFees) || 0,
      }))
    : (isComp
        ? [
            {
              courseSlug: batchSlug,
              courseName: data.programName || "Web Development",
              timing: primaryTiming,
              batch: sectionName,
              rollNumber: rollNumber,
              academicYear,
              fee: Number(data.courseTotalFees) || 0,
              paidFee: Number(data.paidFees) || 0,
            },
          ]
        : undefined);

  const studentClassName = (studentCourses && studentCourses.length > 1)
    ? studentCourses.map((c) => c.courseName).join(" & ")
    : (data.programName || (isComp ? "Web Development" : "12th Commerce (GSEB)"));

  const newStudent = {
    id: studentRecordId,
    uid: studentUid,
    studentId: rollNumber,
    name: data.fullName,
    rollNumber: rollNumber,
    class: studentClassName,
    batch: batchSlug,
    section: sectionName,
    academicYear,
    courses: studentCourses,
    parentName: data.fatherOrHusbandName || data.parentName || "—",
    mobile: data.contactNo || data.mobile || "—",
    email: cleanEmail,
    institute,
    photo: data.photo || null,
    admittedAt: existingStuIdx !== -1 ? students[existingStuIdx].admittedAt || Date.now() : Date.now(),
  };
  if (existingStuIdx !== -1) {
    students[existingStuIdx] = { ...students[existingStuIdx], ...newStudent };
  } else {
    students.push(newStudent);
  }
  writeAll("students", students);

  // 3. Create or update fee records in `fees` (deduplicated)
  const fees = readAll("fees");
  let computedTotal = 0;
  let computedPaid = 0;
  const paymentDateStr = data.feesDate || data.admissionDate || new Date().toISOString().slice(0, 10);

  if (studentCourses && studentCourses.length > 0) {
    studentCourses.forEach((c, idx) => {
      const cFee = Number(c.fee) || 0;
      const cPaid = Number(c.paidFee) || 0;
      computedTotal += cFee;
      computedPaid += cPaid;

      const initialHistory = cPaid > 0
        ? [
            {
              id: genId(),
              date: paymentDateStr,
              amount: cPaid,
              mode: "Cash",
              remark: `Initial payment at admission (${c.courseName || "Course"})`,
              recordedBy: data.staffName || "Staff",
              recordedAt: Date.now(),
            },
          ]
        : [];

      const cInstallments = [];
      if (cPaid > 0) {
        cInstallments.push({
          id: `inst-${idx + 1}-1`,
          name: "1st Installment (At Admission)",
          amount: cPaid,
          paidAmount: cPaid,
          dueDate: paymentDateStr,
          paidDate: paymentDateStr,
          status: cPaid >= cFee ? "Paid" : "Partially Paid",
        });
      }
      if (cFee > cPaid) {
        cInstallments.push({
          id: `inst-${idx + 1}-2`,
          name: cPaid > 0 ? "2nd Installment" : "1st Installment",
          amount: cFee - cPaid,
          paidAmount: 0,
          dueDate: `${academicYear}-12-31`,
          paidDate: "",
          status: "Due",
        });
      }

      const existingFeeIdx = fees.findIndex(
        (ef) =>
          ef.studentId === studentRecordId &&
          (!isComp ||
            ef.courseSlug === c.courseSlug ||
            (ef.term || "").toLowerCase().includes((c.courseName || "").toLowerCase()))
      );

      if (existingFeeIdx !== -1) {
        fees[existingFeeIdx] = {
          ...fees[existingFeeIdx],
          academicYear,
          term: institute === "commerce" ? "Annual Tuition Fees" : `${c.courseName} Course Fee`,
          courseSlug: c.courseSlug,
          courseName: c.courseName,
          ...(cFee > 0 ? { totalAmount: cFee } : {}),
          ...(cPaid > 0 && Number(fees[existingFeeIdx].amountPaid || 0) === 0
            ? { amountPaid: cPaid, paymentHistory: initialHistory, installments: cInstallments }
            : {}),
        };
      } else {
        fees.push({
          id: genId(),
          studentId: studentRecordId,
          academicYear,
          term: institute === "commerce" ? "Annual Tuition Fees" : `${c.courseName} Course Fee`,
          courseSlug: c.courseSlug,
          courseName: c.courseName,
          totalAmount: cFee,
          amountPaid: cPaid,
          dueDate: `${academicYear}-12-31`,
          notes: `Enrolled in ${c.courseName}. Timing: ${c.timing || "Standard"}. Roll #${rollNumber}.`,
          paymentHistory: initialHistory,
          installments: cInstallments,
          createdAt: Date.now() + idx,
        });
      }
    });
  } else {
    const totalAmt = Number(data.courseTotalFees) || 0;
    const paidAmt = Number(data.paidFees) || 0;
    computedTotal = totalAmt;
    computedPaid = paidAmt;

    const initialHistory = paidAmt > 0
      ? [
          {
            id: genId(),
            date: paymentDateStr,
            amount: paidAmt,
            mode: "Cash",
            remark: "Initial payment at admission",
            recordedBy: data.staffName || "Staff",
            recordedAt: Date.now(),
          },
        ]
      : [];

    const feeInstallments = [
      {
        id: "inst-1",
        name: "1st Installment (At Admission)",
        amount: paidAmt,
        paidAmount: paidAmt,
        dueDate: paymentDateStr,
        paidDate: paymentDateStr,
        status: paidAmt >= totalAmt && totalAmt > 0 ? "Paid" : "Partially Paid",
      },
    ];
    if (totalAmt > paidAmt) {
      feeInstallments.push({
        id: "inst-2",
        name: paidAmt > 0 ? "2nd Installment" : "1st Installment",
        amount: totalAmt - paidAmt,
        paidAmount: 0,
        dueDate: `${academicYear}-12-31`,
        paidDate: "",
        status: "Due",
      });
    }

    const existingFeeIdx = fees.findIndex((ef) => ef.studentId === studentRecordId);
    if (existingFeeIdx !== -1) {
      fees[existingFeeIdx] = {
        ...fees[existingFeeIdx],
        academicYear,
        term: institute === "commerce" ? "Annual Tuition Fees" : `${studentClassName} Fee ${academicYear}`,
        ...(totalAmt > 0 ? { totalAmount: totalAmt } : {}),
        ...(paidAmt > 0 && Number(fees[existingFeeIdx].amountPaid || 0) === 0
          ? { amountPaid: paidAmt, paymentHistory: initialHistory, installments: feeInstallments }
          : {}),
      };
    } else {
      fees.push({
        id: genId(),
        studentId: studentRecordId,
        academicYear,
        term: institute === "commerce" ? "Annual Tuition Fees" : `${studentClassName} Fee ${academicYear}`,
        totalAmount: totalAmt,
        amountPaid: paidAmt,
        dueDate: `${academicYear}-12-31`,
        notes: `Admitted on ${paymentDateStr}. Batch: ${primaryTiming}. Initial payment: Rs. ${paidAmt}. Roll #${rollNumber}.`,
        paymentHistory: initialHistory,
        installments: feeInstallments,
        createdAt: Date.now(),
      });
    }
  }
  writeAll("fees", fees);

  // 4. Update registration if this came from an online inquiry
  if (data.registrationId) {
    const registrations = readAll("admissions");
    const regIdx = registrations.findIndex((r) => r.id === data.registrationId);
    if (regIdx !== -1) {
      registrations[regIdx].status = "ready";
      registrations[regIdx].admittedStudentId = studentRecordId;
      registrations[regIdx].assignedRollNumber = rollNumber;
      writeAll("admissions", registrations);
    }
  }

  // 5. Save or update admission record in `admittedStudents`
  const existingAdmIdx = allAdmitted.findIndex((a) => a.studentRecordId === studentRecordId);
  const admissionRecord = {
    id: existingAdmIdx !== -1 ? allAdmitted[existingAdmIdx].id : genId(),
    studentId: rollNumber,
    rollNumber: rollNumber,
    academicYear,
    admissionDate: data.admissionDate || new Date().toISOString().slice(0, 10),
    dob: data.dob || "",
    fullName: data.fullName,
    relationType: data.relationType || "Father",
    fatherOrHusbandName: data.fatherOrHusbandName || "",
    parentName: data.fatherOrHusbandName || "",
    programName: studentClassName,
    programId: batchSlug,
    courses: studentCourses,
    category: data.category || "General",
    gender: data.gender || "Male",
    address: data.address || "",
    pincode: data.pincode || "",
    contactNo: data.contactNo || "",
    mobile: data.contactNo || "",
    email: cleanEmail,
    qualifications: data.qualifications || {
      ssc: { board: "", year: "", percentage: "" },
      hsc: { board: "", year: "", percentage: "" },
      degree: { board: "", year: "", percentage: "" },
    },
    trainingStartDate: data.trainingStartDate || "",
    courseTotalFees: computedTotal,
    paidFees: computedPaid,
    totalFee: computedTotal,
    paidFee: computedPaid,
    batchTiming: primaryTiming,
    photo: data.photo || null,
    generatedCredentials: {
      loginId: cleanEmail,
      email: cleanEmail,
      password: cleanPassword,
      rollNumber: rollNumber,
    },
    institute,
    studentRecordId,
    studentUid,
    registrationId: data.registrationId || null,
    admittedByStaff: data.staffName || "Staff",
    createdAt: existingAdmIdx !== -1 ? allAdmitted[existingAdmIdx].createdAt || Date.now() : Date.now(),
  };

  if (existingAdmIdx !== -1) {
    allAdmitted[existingAdmIdx] = admissionRecord;
  } else {
    allAdmitted.push(admissionRecord);
  }
  writeAll("admittedStudents", allAdmitted);

  // 6. Log Activity
  logActivity({
    staffId: data.staffId,
    staffName: data.staffName,
    institute,
    message: `admitted student "${data.fullName}" (Roll #${rollNumber}) with login ID "${cleanEmail}"`,
  });

  return Promise.resolve(admissionRecord);
}

export function ensureSampleAdmittedStudentsSeeded() {}
