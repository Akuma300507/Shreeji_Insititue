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

/* ---------------- SEED DEMO DATA (first run only) ---------------- */

export function seedIfEmpty() {
  if (localStorage.getItem(KEYS.users)) {
    // Already seeded (possibly by an older version of this app, before the
    // Computer Institute / unified Staff Portal existed) — patch in whatever
    // is missing without touching any existing data.
    migrateLegacyTeacherRole();
    ensureCommerceStaffSeeded();
    ensureComputerInstituteDemoSeeded();
    ensureAdminUserSeeded();
    ensureSampleStudentsSeeded();
    ensureSampleAdmissionsSeeded();
    ensureSampleAdmittedStudentsSeeded();
    ensureEnhancedDataMigrated();
    ensureDemoResultsRemoved();
    ensureSampleStaffAttendanceSeeded();
    ensureSampleContactInquiriesSeeded();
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
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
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
      studentId: "STU-COMM-2026-001",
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

  writeAll("results", []);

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
      term: "Annual Tuition Fees",
      totalAmount: 22000,
      amountPaid: 15000,
      dueDate: "2026-09-01",
      notes: "GSEB 12th Commerce annual fee, payable in 2 installments.",
      installments: [
        {
          id: "inst-1",
          name: "1st Installment",
          amount: 11000,
          paidAmount: 11000,
          dueDate: "2026-06-15",
          paidDate: "2026-06-10",
          status: "Paid",
        },
        {
          id: "inst-2",
          name: "2nd Installment",
          amount: 11000,
          paidAmount: 4000,
          dueDate: "2026-09-01",
          paidDate: "2026-08-25",
          status: "Partially Paid",
        },
      ],
      createdAt: Date.now(),
    },
  ]);

  // Fresh install — add the Commerce staff, Computer Institute demo, sample students too.
  ensureCommerceStaffSeeded();
  ensureComputerInstituteDemoSeeded();
  ensureAdminUserSeeded();
  ensureSampleStudentsSeeded();
  ensureSampleAdmissionsSeeded();
  ensureSampleAdmittedStudentsSeeded();
  ensureEnhancedDataMigrated();
  ensureDemoResultsRemoved();
  ensureSampleStaffAttendanceSeeded();
}

// Ensures the Commerce Institute demo staff account always exists and has
// active staff credentials (staff@shreeji.com / staff123).
export function ensureCommerceStaffSeeded() {
  const users = readAll("users");
  const idx = users.findIndex(
    (u) =>
      u.id === "demo-staff-1" ||
      (u.email || "").trim().toLowerCase() === "staff@shreeji.com"
  );
  if (idx === -1) {
    users.push({
      id: "demo-staff-1",
      staffId: "STF-2026-001",
      email: "staff@shreeji.com",
      password: "staff123",
      role: "staff",
      name: "Mrs. Falguni Joshi",
      institute: "commerce",
      designation: "Senior Faculty",
      subject: "Accounts & Statistics",
      phone: "+91 98765 43210",
      status: "active",
      createdAt: new Date().toISOString(),
    });
    writeAll("users", users);
  } else {
    let changed = false;
    const isCustomized = Boolean(users[idx].credentialsUpdatedByAdmin);
    if (!isCustomized && !users[idx].staffId) {
      users[idx].staffId = "STF-2026-001";
      changed = true;
    }
    if (!users[idx].designation) {
      users[idx].designation = "Senior Faculty";
      changed = true;
    }
    if (!users[idx].subject) {
      users[idx].subject = "Accounts & Statistics";
      changed = true;
    }
    if (!users[idx].phone) {
      users[idx].phone = "+91 98765 43210";
      changed = true;
    }
    if (users[idx].role !== "staff") {
      users[idx].role = "staff";
      changed = true;
    }
    if (users[idx].institute !== "commerce") {
      users[idx].institute = "commerce";
      changed = true;
    }
    if (!isCustomized && !users[idx].password) {
      users[idx].password = "staff123";
      changed = true;
    }
    if (changed) {
      writeAll("users", users);
    }
  }
}

// Adds sample demo students across both Commerce Institute (11th & 12th GSEB)
// and Computer Institute (Web Dev, Python, Graphic Design, Tally, CCC) with
// full attendance, test results, and fee records.
export function ensureSampleStudentsSeeded() {
  const existingStudents = readAll("students");
  const existingUsers = readAll("users");
  const existingAttendance = readAll("attendance");
  const existingResults = readAll("results");
  const existingFees = readAll("fees");

  const sampleData = [
    // --- COMMERCE STUDENTS ---
    {
      name: "Diya Shah",
      rollNumber: "12C-002",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "A",
      parentName: "Mukesh Shah",
      mobile: "+91 98250 11223",
      email: "diya.shah@shreeji.com",
      institute: "commerce",
      fee: { total: 22000, paid: 22000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 92, total: 100 },
        { subject: "Economics", marks: 88, total: 100 },
        { subject: "Statistics", marks: 95, total: 100 },
        { subject: "OCM", marks: 89, total: 100 },
        { subject: "English", marks: 84, total: 100 },
      ],
    },
    {
      name: "Rohan Desai",
      rollNumber: "12C-003",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "A",
      parentName: "Paresh Desai",
      mobile: "+91 98980 33445",
      email: "rohan.desai@shreeji.com",
      institute: "commerce",
      fee: { total: 22000, paid: 15000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 76, total: 100 },
        { subject: "Economics", marks: 81, total: 100 },
        { subject: "Statistics", marks: 74, total: 100 },
        { subject: "OCM", marks: 85, total: 100 },
        { subject: "English", marks: 79, total: 100 },
      ],
    },
    {
      name: "Pooja Trivedi",
      rollNumber: "12C-011",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "B",
      parentName: "Hitesh Trivedi",
      mobile: "+91 97240 55667",
      email: "pooja.trivedi@shreeji.com",
      institute: "commerce",
      fee: { total: 22000, paid: 22000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 89, total: 100 },
        { subject: "Economics", marks: 91, total: 100 },
        { subject: "Statistics", marks: 87, total: 100 },
        { subject: "OCM", marks: 93, total: 100 },
        { subject: "English", marks: 90, total: 100 },
      ],
    },
    {
      name: "Meet Joshi",
      rollNumber: "12C-012",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "B",
      parentName: "Kamlesh Joshi",
      mobile: "+91 98790 77889",
      email: "meet.joshi@shreeji.com",
      institute: "commerce",
      fee: { total: 22000, paid: 11000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 68, total: 100 },
        { subject: "Economics", marks: 72, total: 100 },
        { subject: "Statistics", marks: 65, total: 100 },
        { subject: "OCM", marks: 78, total: 100 },
        { subject: "English", marks: 70, total: 100 },
      ],
    },
    {
      name: "Harsh Vora",
      rollNumber: "12C-013",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "B",
      parentName: "Nitin Vora",
      mobile: "+91 94260 99001",
      email: "harsh.vora@shreeji.com",
      institute: "commerce",
      fee: { total: 22000, paid: 15000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 84, total: 100 },
        { subject: "Economics", marks: 86, total: 100 },
        { subject: "Statistics", marks: 80, total: 100 },
        { subject: "OCM", marks: 88, total: 100 },
        { subject: "English", marks: 82, total: 100 },
      ],
    },
    {
      name: "Khushi Mehta",
      rollNumber: "11C-001",
      class: "11th Commerce",
      batch: "11th-commerce",
      section: "A",
      parentName: "Rajesh Mehta",
      mobile: "+91 98240 12389",
      email: "khushi.mehta@shreeji.com",
      institute: "commerce",
      fee: { total: 20000, paid: 20000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 91, total: 100 },
        { subject: "Economics", marks: 85, total: 100 },
        { subject: "Statistics", marks: 93, total: 100 },
        { subject: "OCM", marks: 90, total: 100 },
        { subject: "English", marks: 88, total: 100 },
      ],
    },
    {
      name: "Devansh Parikh",
      rollNumber: "11C-002",
      class: "11th Commerce",
      batch: "11th-commerce",
      section: "A",
      parentName: "Bhavesh Parikh",
      mobile: "+91 98985 45612",
      email: "devansh.parikh@shreeji.com",
      institute: "commerce",
      fee: { total: 20000, paid: 10000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 79, total: 100 },
        { subject: "Economics", marks: 82, total: 100 },
        { subject: "Statistics", marks: 75, total: 100 },
        { subject: "OCM", marks: 80, total: 100 },
        { subject: "English", marks: 78, total: 100 },
      ],
    },
    {
      name: "Ananya Sharma",
      rollNumber: "11C-011",
      class: "11th Commerce",
      batch: "11th-commerce",
      section: "B",
      parentName: "Sunil Sharma",
      mobile: "+91 97123 78945",
      email: "ananya.sharma@shreeji.com",
      institute: "commerce",
      fee: { total: 20000, paid: 20000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 88, total: 100 },
        { subject: "Economics", marks: 90, total: 100 },
        { subject: "Statistics", marks: 86, total: 100 },
        { subject: "OCM", marks: 92, total: 100 },
        { subject: "English", marks: 87, total: 100 },
      ],
    },
    {
      name: "Yash Gandhi",
      rollNumber: "11C-012",
      class: "11th Commerce",
      batch: "11th-commerce",
      section: "B",
      parentName: "Pankaj Gandhi",
      mobile: "+91 99090 65432",
      email: "yash.gandhi@shreeji.com",
      institute: "commerce",
      fee: { total: 20000, paid: 12000, term: "Annual Tuition Fees" },
      marks: [
        { subject: "Accounts", marks: 74, total: 100 },
        { subject: "Economics", marks: 78, total: 100 },
        { subject: "Statistics", marks: 72, total: 100 },
        { subject: "OCM", marks: 81, total: 100 },
        { subject: "English", marks: 75, total: 100 },
      ],
    },

    // --- COMPUTER STUDENTS ---
    {
      name: "Kevin Patel",
      rollNumber: "WD-102",
      class: "Web Development",
      batch: "web-development",
      section: "Morning",
      parentName: "Ashok Patel",
      mobile: "+91 98255 33441",
      email: "kevin.patel@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          timing: "Morning (8:00 AM – 10:00 AM)",
          batch: "Morning",
          rollNumber: "WD-102",
        },
      ],
      fee: { total: 25000, paid: 25000, term: "Web Development Professional Course" },
      marks: [
        { subject: "HTML & CSS", marks: 90, total: 100 },
        { subject: "JavaScript Fundamentals", marks: 85, total: 100 },
        { subject: "React JS", marks: 88, total: 100 },
      ],
    },
    {
      name: "Tanvi Bhatt",
      rollNumber: "WD-201",
      class: "Web Development",
      batch: "web-development",
      section: "Evening",
      parentName: "Hemant Bhatt",
      mobile: "+91 98981 55662",
      email: "tanvi.bhatt@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          timing: "Evening (5:00 PM – 7:00 PM)",
          batch: "Evening",
          rollNumber: "WD-201",
        },
      ],
      fee: { total: 25000, paid: 15000, term: "Web Development Professional Course" },
      marks: [
        { subject: "HTML & CSS", marks: 94, total: 100 },
        { subject: "JavaScript Fundamentals", marks: 91, total: 100 },
        { subject: "React JS", marks: 92, total: 100 },
      ],
    },
    {
      name: "Aryan Soni",
      rollNumber: "WD-202",
      class: "Web Development",
      batch: "web-development",
      section: "Evening",
      parentName: "Ketan Soni",
      mobile: "+91 97245 77883",
      email: "aryan.soni@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          timing: "Evening (5:00 PM – 7:00 PM)",
          batch: "Evening",
          rollNumber: "WD-202",
        },
      ],
      fee: { total: 25000, paid: 12500, term: "Web Development Professional Course" },
      marks: [
        { subject: "HTML & CSS", marks: 78, total: 100 },
        { subject: "JavaScript Fundamentals", marks: 74, total: 100 },
        { subject: "React JS", marks: 79, total: 100 },
      ],
    },
    {
      name: "Siddharth Dave",
      rollNumber: "PY-101",
      class: "Python Programming",
      batch: "python-programming",
      section: "Morning",
      parentName: "Chetan Dave",
      mobile: "+91 98795 99004",
      email: "siddharth.dave@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "python-programming",
          courseName: "Python Programming",
          timing: "Morning (10:00 AM – 12:00 PM)",
          batch: "Morning",
          rollNumber: "PY-101",
        },
      ],
      fee: { total: 20000, paid: 20000, term: "Python Programming Course Fee" },
      marks: [
        { subject: "Python Basics", marks: 91, total: 100 },
        { subject: "Data Structures", marks: 87, total: 100 },
        { subject: "OOP in Python", marks: 89, total: 100 },
      ],
    },
    {
      name: "Priya Panchal",
      rollNumber: "PY-201",
      class: "Python Programming",
      batch: "python-programming",
      section: "Evening",
      parentName: "Manish Panchal",
      mobile: "+91 94265 11225",
      email: "priya.panchal@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "python-programming",
          courseName: "Python Programming",
          timing: "Evening (5:00 PM – 7:00 PM)",
          batch: "Evening",
          rollNumber: "PY-201",
        },
      ],
      fee: { total: 20000, paid: 10000, term: "Python Programming Course Fee" },
      marks: [
        { subject: "Python Basics", marks: 85, total: 100 },
        { subject: "Data Structures", marks: 82, total: 100 },
        { subject: "OOP in Python", marks: 88, total: 100 },
      ],
    },
    {
      name: "Manan Shah",
      rollNumber: "GD-101",
      class: "Graphic Design",
      batch: "graphic-design",
      section: "Morning",
      parentName: "Jignesh Shah",
      mobile: "+91 98245 33446",
      email: "manan.shah@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "graphic-design",
          courseName: "Graphic Design",
          timing: "Morning (8:00 AM – 10:00 AM)",
          batch: "Morning",
          rollNumber: "GD-101",
        },
      ],
      fee: { total: 18000, paid: 18000, term: "Graphic Design Master Course" },
      marks: [
        { subject: "Adobe Photoshop", marks: 93, total: 100 },
        { subject: "Adobe Illustrator", marks: 89, total: 100 },
        { subject: "Layout & Typography", marks: 92, total: 100 },
      ],
    },
    {
      name: "Neha Prajapati",
      rollNumber: "GD-102",
      class: "Graphic Design",
      batch: "graphic-design",
      section: "Afternoon",
      parentName: "Dinesh Prajapati",
      mobile: "+91 98986 55667",
      email: "neha.prajapati@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "graphic-design",
          courseName: "Graphic Design",
          timing: "Afternoon (2:00 PM – 4:00 PM)",
          batch: "Afternoon",
          rollNumber: "GD-102",
        },
      ],
      fee: { total: 18000, paid: 10000, term: "Graphic Design Master Course" },
      marks: [
        { subject: "Adobe Photoshop", marks: 86, total: 100 },
        { subject: "Adobe Illustrator", marks: 84, total: 100 },
        { subject: "Layout & Typography", marks: 88, total: 100 },
      ],
    },
    {
      name: "Jay Rajput",
      rollNumber: "TL-101",
      class: "Tally Prime & GST",
      batch: "tally-prime",
      section: "Morning",
      parentName: "Virendra Rajput",
      mobile: "+91 97125 77888",
      email: "jay.rajput@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "tally-prime",
          courseName: "Tally Prime & GST",
          timing: "Morning (9:00 AM – 11:00 AM)",
          batch: "Morning",
          rollNumber: "TL-101",
        },
      ],
      fee: { total: 15000, paid: 15000, term: "Tally Prime with GST Certification" },
      marks: [
        { subject: "Financial Accounting", marks: 91, total: 100 },
        { subject: "GST & Taxation", marks: 94, total: 100 },
        { subject: "Inventory Management", marks: 89, total: 100 },
      ],
    },
    {
      name: "Shreya Modi",
      rollNumber: "CC-101",
      class: "CCC",
      batch: "ccc",
      section: "Morning",
      parentName: "Sandip Modi",
      mobile: "+91 99095 99009",
      email: "shreya.modi@shreeji.com",
      institute: "computer",
      courses: [
        {
          courseSlug: "ccc",
          courseName: "CCC",
          timing: "Morning (8:00 AM – 10:00 AM)",
          batch: "Morning",
          rollNumber: "CC-101",
        },
      ],
      fee: { total: 6000, paid: 6000, term: "Course on Computer Concepts (CCC)" },
      marks: [
        { subject: "Computer Fundamentals", marks: 95, total: 100 },
        { subject: "MS Office Suite", marks: 92, total: 100 },
        { subject: "Internet & Digital Services", marks: 96, total: 100 },
      ],
    },
  ];

  let usersUpdated = false;
  let studentsUpdated = false;
  let attendanceUpdated = false;
  let resultsUpdated = false;
  let feesUpdated = false;

  const today = new Date();

  sampleData.forEach((sData, sIndex) => {
    const studentUid = `demo-std-${sIndex + 3}`;
    // Check if student already exists by email, uid, or name
    const exists =
      existingStudents.some(
        (s) => s.email === sData.email || s.uid === studentUid || s.name === sData.name
      ) ||
      existingUsers.some((u) => u.id === studentUid || u.email === sData.email);
    if (!exists) {
      const recordId = genId();

      // Add user login
      existingUsers.push({
        id: studentUid,
        email: sData.email,
        password: "student123",
        role: "student",
        name: sData.name,
        institute: sData.institute,
      });
      usersUpdated = true;

      const studentYear = sData.academicYear || (sIndex % 3 === 0 ? "2025" : "2026");

      // Add student record
      existingStudents.push({
        id: recordId,
        uid: studentUid,
        name: sData.name,
        rollNumber: sData.rollNumber,
        academicYear: studentYear,
        class: sData.class,
        batch: sData.batch,
        section: sData.section,
        courses: sData.courses
          ? sData.courses.map((c) => ({ ...c, academicYear: studentYear }))
          : undefined,
        parentName: sData.parentName,
        mobile: sData.mobile,
        email: sData.email,
        institute: sData.institute,
      });
      studentsUpdated = true;

      // Generate 20 attendance records
      for (let i = 1; i <= 20; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), i);
        if (d > today) break;
        // Different absent pattern for each student so attendance % varies realistically
        const isAbsent = (i + sIndex) % 7 === 0;
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        existingAttendance.push({
          id: genId(),
          studentId: recordId,
          academicYear: studentYear,
          date: `${studentYear}-${mm}-${dd}`,
          status: isAbsent ? "absent" : "present",
        });
      }
      attendanceUpdated = true;

      // Add test results
      if (Array.isArray(sData.marks)) {
        sData.marks.forEach((m) => {
          existingResults.push({
            id: genId(),
            studentId: recordId,
            academicYear: studentYear,
            subject: m.subject,
            marksObtained: m.marks,
            totalMarks: m.total,
            testDate: `${studentYear}-10-10`,
            testName: "Unit Test 1",
            grade: gradeFor(m.marks, m.total),
          });
        });
        resultsUpdated = true;
      }

      // Add fee record with installments
      if (sData.fee) {
        const half = Math.round(sData.fee.total / 2);
        const p1 = Math.min(half, sData.fee.paid);
        const p2 = Math.max(0, sData.fee.paid - half);
        existingFees.push({
          id: genId(),
          studentId: recordId,
          academicYear: studentYear,
          term: sData.fee.term,
          totalAmount: sData.fee.total,
          amountPaid: sData.fee.paid,
          dueDate: `${studentYear}-11-15`,
          notes: "Payable in 2 installments.",
          installments: [
            {
              id: "inst-1",
              name: "1st Installment",
              amount: half,
              paidAmount: p1,
              dueDate: `${studentYear}-06-15`,
              paidDate: p1 >= half ? `${studentYear}-06-10` : "",
              status: p1 >= half ? "Paid" : "Due",
            },
            {
              id: "inst-2",
              name: "2nd Installment",
              amount: sData.fee.total - half,
              paidAmount: p2,
              dueDate: `${studentYear}-11-15`,
              paidDate: p2 >= sData.fee.total - half ? `${studentYear}-10-15` : "",
              status: p2 >= sData.fee.total - half ? "Paid" : p2 > 0 ? "Partially Paid" : "Due",
            },
          ],
          createdAt: Date.now(),
        });
        feesUpdated = true;
      }
    }
  });

  if (usersUpdated) writeAll("users", existingUsers);
  if (studentsUpdated) writeAll("students", existingStudents);
  if (attendanceUpdated) writeAll("attendance", existingAttendance);
  if (resultsUpdated) writeAll("results", existingResults);
  if (feesUpdated) writeAll("fees", existingFees);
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
  let updatedUsers = false;
  const compStaffIdx = users.findIndex(
    (u) => u.id === "demo-staff-2" || (u.email || "").trim().toLowerCase() === "staff@shreeji-computer.com"
  );
  if (compStaffIdx !== -1) {
    if (!users[compStaffIdx].credentialsUpdatedByAdmin && !users[compStaffIdx].staffId) {
      users[compStaffIdx].staffId = "STF-2026-002";
      updatedUsers = true;
    }
    if (!users[compStaffIdx].designation) {
      users[compStaffIdx].designation = "Lead Technical Trainer";
      updatedUsers = true;
    }
    if (!users[compStaffIdx].subject) {
      users[compStaffIdx].subject = "Web Development & Programming";
      updatedUsers = true;
    }
    if (!users[compStaffIdx].phone) {
      users[compStaffIdx].phone = "+91 91234 56789";
      updatedUsers = true;
    }
  } else {
    users.push({
      id: "demo-staff-2",
      staffId: "STF-2026-002",
      email: "staff@shreeji-computer.com",
      password: "staff123",
      role: "staff",
      name: "Mr. Devang Shah",
      institute: "computer",
      designation: "Lead Technical Trainer",
      subject: "Web Development & Programming",
      phone: "+91 91234 56789",
      status: "active",
      createdAt: new Date().toISOString(),
    });
    updatedUsers = true;
  }

  const compStudentIdx = users.findIndex(
    (u) =>
      u.id === "demo-student-2" ||
      u.id === "demo-std-2" ||
      (u.email || "").trim().toLowerCase() === "student@shreeji-computer.com"
  );
  if (compStudentIdx === -1) {
    users.push({
      id: "demo-student-2",
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      email: "student@shreeji-computer.com",
      password: "student123",
      role: "student",
      name: "Riya Mehta",
      institute: "computer",
    });
    updatedUsers = true;
  }
  if (updatedUsers) writeAll("users", users);

  const students = readAll("students");
  const riyaStudent = students.find(
    (s) =>
      s.id === "demo-student-2" ||
      s.uid === "demo-student-2" ||
      s.uid === "demo-std-2" ||
      s.email === "student@shreeji-computer.com" ||
      s.name === "Riya Mehta"
  );
  const computerStudentRecordId = riyaStudent?.id || "demo-student-2";

  if (!riyaStudent) {
    students.push({
      id: computerStudentRecordId,
      uid: "demo-student-2",
      studentId: "STU-COMP-2026-001",
      name: "Riya Mehta",
      rollNumber: "WD-2026-07",
      class: "Web Development & Python Programming",
      batch: "web-development",
      section: "Morning",
      parentName: "Sanjay Mehta",
      mobile: "+91 98111 22334",
      email: "student@shreeji-computer.com",
      institute: "computer",
      academicYear: "2026",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          timing: "Morning: 8:00 AM – 10:00 AM",
          batch: "Morning",
          rollNumber: "WD-2026-07",
          fee: 25000,
          paidFee: 25000,
        },
        {
          courseSlug: "python-programming",
          courseName: "Python Programming",
          timing: "Evening: 5:00 PM – 7:00 PM",
          batch: "Evening",
          rollNumber: "WD-2026-07",
          fee: 20000,
          paidFee: 10000,
        },
      ],
    });
    writeAll("students", students);
  }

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
    {
      id: genId(),
      studentId: computerStudentRecordId,
      term: "Python Programming Course Fee",
      totalAmount: 20000,
      amountPaid: 10000,
      dueDate: "2026-11-15",
      notes: "Evening Batch (5:00 PM – 7:00 PM). Payable in 2 installments.",
      installments: [
        {
          id: "inst-py-1",
          name: "1st Installment",
          amount: 10000,
          paidAmount: 10000,
          dueDate: "2026-06-20",
          paidDate: "2026-06-18",
          status: "Paid",
        },
        {
          id: "inst-py-2",
          name: "2nd Installment",
          amount: 10000,
          paidAmount: 0,
          dueDate: "2026-11-15",
          paidDate: "",
          status: "Due",
        },
      ],
      createdAt: Date.now(),
    },
  ]);
}

export function ensureAdminUserSeeded() {
  const users = readAll("users");
  const adminIdx = users.findIndex(
    (u) => u.role === "admin" || u.id === "demo-admin-1" || u.email === "admin@shreeji.com"
  );
  if (adminIdx !== -1) {
    if (!users[adminIdx].adminId) {
      users[adminIdx] = { ...users[adminIdx], adminId: "ADM-2026-001" };
      writeAll("users", users);
    }
    return;
  }

  writeAll("users", [
    ...users,
    {
      id: "demo-admin-1",
      adminId: "ADM-2026-001",
      email: "admin@shreeji.com",
      password: "admin123",
      role: "admin",
      name: "Institute Administrator",
      institute: "all",
    },
  ]);
}

export function ensureEnhancedDataMigrated() {
  // 1. Ensure students have explicit institute, student IDs, and multi-course computer student migration
  const students = readAll("students");
  let updatedStudents = false;
  let commCount = 1;
  let compCount = 1;

  let newStudents = students.map((s) => {
    let studentObj = { ...s };
    if (!studentObj.institute) {
      updatedStudents = true;
      studentObj.institute = getStudentInstitute(studentObj);
    }

    const isComp = studentObj.institute === "computer";

    const isCustomized = Boolean(studentObj.credentialsUpdatedByAdmin);

    // Set official Student IDs (unless already customized by Admin)
    if (!isCustomized) {
      if (
        studentObj.id === "demo-student-1" ||
        studentObj.uid === "demo-student-1" ||
        studentObj.uid === "demo-std-1" ||
        studentObj.email === "student@shreeji.com" ||
        studentObj.name === "Aarav Patel"
      ) {
        if (studentObj.studentId !== "STU-COMM-2026-001" || studentObj.rollNumber !== "12C-014") {
          studentObj.studentId = "STU-COMM-2026-001";
          studentObj.rollNumber = "12C-014";
          updatedStudents = true;
        }
      } else if (
        studentObj.id === "demo-student-2" ||
        studentObj.uid === "demo-student-2" ||
        studentObj.uid === "demo-std-2" ||
        studentObj.email === "student@shreeji-computer.com" ||
        studentObj.name === "Riya Mehta"
      ) {
        if (studentObj.studentId !== "STU-COMP-2026-001" || studentObj.rollNumber !== "WD-2026-07") {
          studentObj.studentId = "STU-COMP-2026-001";
          studentObj.rollNumber = "WD-2026-07";
          updatedStudents = true;
        }
      } else if (!studentObj.studentId) {
        const yr = studentObj.academicYear || "2026";
        const seq = isComp ? String(compCount++).padStart(3, "0") : String(commCount++).padStart(3, "0");
        studentObj.studentId = isComp ? `STU-COMP-${yr}-${seq}` : `STU-COMM-${yr}-${seq}`;
        updatedStudents = true;
      }
    }

    const isRiya =
      studentObj.email === "student@shreeji-computer.com" ||
      studentObj.name === "Riya Mehta" ||
      studentObj.name === "Riya Patel" ||
      studentObj.studentId === "STU-COMP-2026-001" ||
      studentObj.id === "demo-student-2" ||
      studentObj.uid === "demo-student-2" ||
      studentObj.id === "demo-std-2" ||
      studentObj.uid === "demo-std-2";

    if (isRiya && (!isCustomized || !Array.isArray(studentObj.courses) || studentObj.courses.length === 0)) {
      updatedStudents = true;
      const activeRoll = isCustomized ? (studentObj.rollNumber || "WD-2026-07") : "WD-2026-07";
      studentObj = {
        ...studentObj,
        name: studentObj.name || "Riya Mehta",
        email: isCustomized ? studentObj.email : "student@shreeji-computer.com",
        studentId: isCustomized ? studentObj.studentId : "STU-COMP-2026-001",
        rollNumber: activeRoll,
        class: "Web Development & Python Programming",
        batch: "web-development",
        section: "Morning",
        institute: "computer",
        courses: Array.isArray(studentObj.courses) && studentObj.courses.length > 0 && isCustomized
          ? studentObj.courses
          : [
              {
                courseSlug: "web-development",
                courseName: "Web Development",
                timing: "Morning: 8:00 AM – 10:00 AM",
                batch: "Morning",
                rollNumber: activeRoll,
                fee: 25000,
                paidFee: 25000,
              },
              {
                courseSlug: "python-programming",
                courseName: "Python Programming",
                timing: "Evening: 5:00 PM – 7:00 PM",
                batch: "Evening",
                rollNumber: activeRoll,
                fee: 20000,
                paidFee: 10000,
              },
            ],
      };
    }

    // Ensure all courses for any student share their single student roll number
    if (studentObj.courses && Array.isArray(studentObj.courses) && studentObj.rollNumber) {
      const needsRollSync = studentObj.courses.some((c) => c.rollNumber !== studentObj.rollNumber);
      if (needsRollSync) {
        studentObj.courses = studentObj.courses.map((c) => ({
          ...c,
          rollNumber: studentObj.rollNumber,
        }));
        updatedStudents = true;
      }
    }
    return studentObj;
  });

  // Deduplicate Riya Mehta records if multiple existed from earlier tests
  const riyaIndices = [];
  newStudents.forEach((s, idx) => {
    if (
      s.email === "student@shreeji-computer.com" ||
      s.name === "Riya Mehta" ||
      s.name === "Riya Patel" ||
      s.studentId === "STU-COMP-2026-001" ||
      s.id === "demo-student-2" ||
      s.uid === "demo-student-2" ||
      s.id === "demo-std-2" ||
      s.uid === "demo-std-2"
    ) {
      riyaIndices.push(idx);
    }
  });

  if (riyaIndices.length > 1) {
    const keepIdx = riyaIndices[0];
    newStudents = newStudents.filter((_, idx) => !riyaIndices.includes(idx) || idx === keepIdx);
    updatedStudents = true;
  }

  // Guarantee Aarav Patel is in students
  if (
    !newStudents.some(
      (s) =>
        s.id === "demo-student-1" ||
        s.uid === "demo-student-1" ||
        s.uid === "demo-std-1" ||
        s.email === "student@shreeji.com" ||
        s.name === "Aarav Patel"
    )
  ) {
    newStudents.push({
      id: "demo-student-1",
      uid: "demo-student-1",
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
      name: "Aarav Patel",
      class: "12th Commerce",
      batch: "12th-commerce",
      section: "B",
      parentName: "Rakesh Patel",
      mobile: "+91 98765 43210",
      email: "student@shreeji.com",
      institute: "commerce",
      academicYear: "2026",
    });
    updatedStudents = true;
  }

  // Guarantee Riya Mehta is in students
  if (
    !newStudents.some(
      (s) =>
        s.id === "demo-student-2" ||
        s.uid === "demo-student-2" ||
        s.uid === "demo-std-2" ||
        s.email === "student@shreeji-computer.com" ||
        s.name === "Riya Mehta"
    )
  ) {
    newStudents.push({
      id: "demo-student-2",
      uid: "demo-student-2",
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      name: "Riya Mehta",
      class: "Web Development & Python Programming",
      batch: "web-development",
      section: "Morning",
      parentName: "Sanjay Mehta",
      mobile: "+91 98111 22334",
      email: "student@shreeji-computer.com",
      institute: "computer",
      academicYear: "2026",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          timing: "Morning: 8:00 AM – 10:00 AM",
          batch: "Morning",
          rollNumber: "WD-2026-07",
          fee: 25000,
          paidFee: 25000,
        },
        {
          courseSlug: "python-programming",
          courseName: "Python Programming",
          timing: "Evening: 5:00 PM – 7:00 PM",
          batch: "Evening",
          rollNumber: "WD-2026-07",
          fee: 20000,
          paidFee: 10000,
        },
      ],
    });
    updatedStudents = true;
  }

  // Ensure Aman Verma (Multi-course: Web Development & Java Programming)
  const amanExists = newStudents.some(
    (s) => s.email === "aman.verma@shreeji-computer.com" || s.name === "Aman Verma"
  );
  if (!amanExists) {
    newStudents.push({
      id: "demo-student-aman",
      uid: "demo-student-aman",
      studentId: "STU-COMP-2026-002",
      name: "Aman Verma",
      rollNumber: "WD-2026-12",
      class: "Web Development & Java Programming",
      batch: "web-development",
      section: "Morning",
      parentName: "Rajesh Verma",
      mobile: "+91 98250 88991",
      email: "aman.verma@shreeji-computer.com",
      institute: "computer",
      academicYear: "2026",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          timing: "Morning: 8:00 AM – 10:00 AM",
          batch: "Morning",
          rollNumber: "WD-2026-12",
          fee: 25000,
          paidFee: 25000,
        },
        {
          courseSlug: "java-programming",
          courseName: "Java Programming",
          timing: "Afternoon: 2:00 PM – 4:00 PM",
          batch: "Afternoon",
          rollNumber: "WD-2026-12",
          fee: 22000,
          paidFee: 12000,
        },
      ],
    });
    updatedStudents = true;
  }

  if (updatedStudents) writeAll("students", newStudents);

  // 1b. Ensure users collection contains synchronized student accounts with studentId
  const users = readAll("users");
  let updatedUsers = false;

  // Guarantee Commerce Demo Student user
  let commUser = users.find(
    (u) =>
      u.id === "demo-std-1" ||
      u.id === "demo-student-1" ||
      u.email === "student@shreeji.com" ||
      u.studentId === "STU-COMM-2026-001"
  );
  if (!commUser) {
    users.push({
      id: "demo-std-1",
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
      email: "student@shreeji.com",
      password: "student123",
      role: "student",
      name: "Aarav Patel",
      institute: "commerce",
    });
    updatedUsers = true;
  } else if (!commUser.credentialsUpdatedByAdmin) {
    if (
      commUser.studentId !== "STU-COMM-2026-001" ||
      commUser.rollNumber !== "12C-014" ||
      commUser.role !== "student" ||
      commUser.institute !== "commerce" ||
      !commUser.password
    ) {
      commUser.studentId = "STU-COMM-2026-001";
      commUser.rollNumber = "12C-014";
      commUser.role = "student";
      commUser.institute = "commerce";
      if (!commUser.password) commUser.password = "student123";
      updatedUsers = true;
    }
  }

  // Guarantee Computer Demo Student user
  let compUser = users.find(
    (u) =>
      u.id === "demo-std-2" ||
      u.id === "demo-student-2" ||
      u.email === "student@shreeji-computer.com" ||
      u.studentId === "STU-COMP-2026-001"
  );
  if (!compUser) {
    users.push({
      id: "demo-std-2",
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      email: "student@shreeji-computer.com",
      password: "student123",
      role: "student",
      name: "Riya Mehta",
      institute: "computer",
    });
    updatedUsers = true;
  } else if (!compUser.credentialsUpdatedByAdmin) {
    if (
      compUser.studentId !== "STU-COMP-2026-001" ||
      compUser.rollNumber !== "WD-2026-07" ||
      compUser.role !== "student" ||
      compUser.institute !== "computer" ||
      !compUser.password
    ) {
      compUser.studentId = "STU-COMP-2026-001";
      compUser.rollNumber = "WD-2026-07";
      compUser.role = "student";
      compUser.institute = "computer";
      if (!compUser.password) compUser.password = "student123";
      updatedUsers = true;
    }
  }

  // Sync other students into users
  newStudents.forEach((st) => {
    let u = users.find((x) => x.id === st.uid || (x.email && x.email.toLowerCase() === st.email?.toLowerCase()));
    if (u && !u.credentialsUpdatedByAdmin) {
      if (!u.studentId || u.studentId !== st.studentId) {
        u.studentId = st.studentId;
        updatedUsers = true;
      }
      if (!u.rollNumber || u.rollNumber !== st.rollNumber) {
        u.rollNumber = st.rollNumber;
        updatedUsers = true;
      }
    }
  });

  if (updatedUsers) writeAll("users", users);

  // 1c. Ensure admittedStudents contains both demo students with fees and multi-courses
  const admittedList = readAll("admittedStudents");
  let updatedAdmitted = false;
  const riyaMultiCourses = [
    {
      courseSlug: "web-development",
      courseName: "Web Development",
      batchTiming: "Morning (8:00 AM – 10:00 AM)",
      batchSlug: "web-development",
      rollNumber: "WD-2026-07",
      fee: 25000,
      paidFee: 25000,
      courseTotalFees: 25000,
      paidFees: 25000,
      enrollmentDate: "2026-10-10",
      startDate: "2026-10-12",
    },
    {
      courseSlug: "python-programming",
      courseName: "Python Programming",
      batchTiming: "Evening (5:00 PM – 7:00 PM)",
      batchSlug: "python-programming",
      rollNumber: "WD-2026-07",
      fee: 20000,
      paidFee: 10000,
      courseTotalFees: 20000,
      paidFees: 10000,
      enrollmentDate: "2026-10-10",
      startDate: "2026-10-12",
    },
  ];

  const riyaAdmIdx = admittedList.findIndex(
    (a) =>
      a.email === "student@shreeji-computer.com" ||
      a.studentId === "STU-COMP-2026-001" ||
      a.fullName === "Riya Mehta"
  );

  if (riyaAdmIdx === -1) {
    admittedList.push({
      id: genId(),
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      academicYear: "2026",
      admissionDate: "2026-10-10",
      dob: "2005-03-22",
      fullName: "Riya Mehta",
      relationType: "Father",
      fatherOrHusbandName: "Sanjay Mehta",
      parentName: "Sanjay Mehta",
      programName: "Web Development & Python Programming",
      programId: "web-development",
      courses: riyaMultiCourses,
      category: "General",
      gender: "Female",
      address: "C-502, Orchid Harmony, Bodakdev, Ahmedabad",
      pincode: "380054",
      contactNo: "+91 98111 22334",
      mobile: "+91 98111 22334",
      email: "student@shreeji-computer.com",
      qualifications: {
        ssc: { board: "GSEB", year: "2021", percentage: "86.4" },
        hsc: { board: "GHSEB", year: "2023", percentage: "89.0" },
        degree: { board: "Gujarat University", year: "2026", percentage: "8.2 CGPA" },
      },
      trainingStartDate: "2026-10-12",
      courseTotalFees: 45000,
      paidFees: 35000,
      totalFee: 45000,
      paidFee: 35000,
      batchTiming: "Morning: 8:00 AM – 10:00 AM & Evening: 5:00 PM – 7:00 PM",
      photo: null,
      generatedCredentials: {
        studentId: "STU-COMP-2026-001",
        rollNumber: "WD-2026-07",
        email: "student@shreeji-computer.com",
        password: "student123",
      },
      institute: "computer",
      admittedByStaff: "Mr. Devang Shah",
      createdAt: Date.now() - 86400000 * 7,
    });
    updatedAdmitted = true;
  } else {
    const existingAdm = admittedList[riyaAdmIdx];
    if (!existingAdm.credentialsUpdatedByAdmin && (!Array.isArray(existingAdm.courses) || existingAdm.courses.length === 0)) {
      existingAdm.fullName = "Riya Mehta";
      existingAdm.rollNumber = "WD-2026-07";
      existingAdm.studentId = "STU-COMP-2026-001";
      existingAdm.programName = "Web Development & Python Programming";
      existingAdm.courses = riyaMultiCourses;
      existingAdm.courseTotalFees = 45000;
      existingAdm.paidFees = 35000;
      existingAdm.totalFee = 45000;
      existingAdm.paidFee = 35000;
      existingAdm.batchTiming = "Morning: 8:00 AM – 10:00 AM & Evening: 5:00 PM – 7:00 PM";
      updatedAdmitted = true;
    }
  }

  // Ensure Aman Verma (Web Development & Java Programming) in admittedStudents
  const amanMultiCourses = [
    {
      courseSlug: "web-development",
      courseName: "Web Development",
      batchTiming: "Morning (8:00 AM – 10:00 AM)",
      batchSlug: "web-development",
      rollNumber: "WD-2026-12",
      fee: 25000,
      paidFee: 25000,
      courseTotalFees: 25000,
      paidFees: 25000,
      enrollmentDate: "2026-10-10",
      startDate: "2026-10-12",
    },
    {
      courseSlug: "java-programming",
      courseName: "Java Programming",
      batchTiming: "Afternoon (2:00 PM – 4:00 PM)",
      batchSlug: "java-programming",
      rollNumber: "WD-2026-12",
      fee: 22000,
      paidFee: 12000,
      courseTotalFees: 22000,
      paidFees: 12000,
      enrollmentDate: "2026-10-10",
      startDate: "2026-10-12",
    },
  ];

  const amanAdmIdx = admittedList.findIndex(
    (a) =>
      a.email === "aman.verma@shreeji-computer.com" ||
      a.studentId === "STU-COMP-2026-002" ||
      a.fullName === "Aman Verma"
  );

  if (amanAdmIdx === -1) {
    admittedList.push({
      id: genId(),
      studentId: "STU-COMP-2026-002",
      rollNumber: "WD-2026-12",
      academicYear: "2026",
      admissionDate: "2026-10-12",
      dob: "2005-06-18",
      fullName: "Aman Verma",
      relationType: "Father",
      fatherOrHusbandName: "Rajesh Verma",
      parentName: "Rajesh Verma",
      programName: "Web Development & Java Programming",
      programId: "web-development",
      courses: amanMultiCourses,
      category: "General",
      gender: "Male",
      address: "A-301, Shanti Elegance, Prahlad Nagar, Ahmedabad",
      pincode: "380015",
      contactNo: "+91 98250 88991",
      mobile: "+91 98250 88991",
      email: "aman.verma@shreeji-computer.com",
      qualifications: {
        ssc: { board: "GSEB", year: "2021", percentage: "84.2" },
        hsc: { board: "GHSEB", year: "2023", percentage: "87.5" },
        degree: { board: "Gujarat University", year: "2026", percentage: "8.0 CGPA" },
      },
      trainingStartDate: "2026-10-15",
      courseTotalFees: 47000,
      paidFees: 37000,
      totalFee: 47000,
      paidFee: 37000,
      batchTiming: "Morning: 8:00 AM – 10:00 AM & Afternoon: 2:00 PM – 4:00 PM",
      photo: null,
      generatedCredentials: {
        studentId: "STU-COMP-2026-002",
        rollNumber: "WD-2026-12",
        email: "aman.verma@shreeji-computer.com",
        password: "student123",
      },
      institute: "computer",
      admittedByStaff: "Mr. Devang Shah",
      createdAt: Date.now() - 86400000 * 6,
    });
    updatedAdmitted = true;
  } else {
    const existingAman = admittedList[amanAdmIdx];
    if (!existingAman.credentialsUpdatedByAdmin && (!Array.isArray(existingAman.courses) || existingAman.courses.length === 0)) {
      existingAman.fullName = "Aman Verma";
      existingAman.rollNumber = "WD-2026-12";
      existingAman.studentId = "STU-COMP-2026-002";
      existingAman.programName = "Web Development & Java Programming";
      existingAman.courses = amanMultiCourses;
      existingAman.courseTotalFees = 47000;
      existingAman.paidFees = 37000;
      existingAman.totalFee = 47000;
      existingAman.paidFee = 37000;
      existingAman.batchTiming = "Morning: 8:00 AM – 10:00 AM & Afternoon: 2:00 PM – 4:00 PM";
      updatedAdmitted = true;
    }
  }

  // Ensure Aarav Patel has studentId in admittedStudents
  const aaravAdm = admittedList.find((a) => a.email === "student@shreeji.com" || a.fullName === "Aarav Patel");
  if (aaravAdm && !aaravAdm.credentialsUpdatedByAdmin && aaravAdm.studentId !== "STU-COMM-2026-001") {
    aaravAdm.studentId = "STU-COMM-2026-001";
    aaravAdm.rollNumber = "12C-014";
    updatedAdmitted = true;
  }
  if (updatedAdmitted) writeAll("admittedStudents", admittedList);

  // 2. Python timetable schedule for Riya's second course
  const timetable = readAll("timetable");
  if (!timetable.some((t) => t.batch === "python-programming")) {
    timetable.push({
      batch: "python-programming",
      days: {
        Monday: [{ time: "17:00", subject: "Python Basics & Syntax" }],
        Tuesday: [{ time: "17:00", subject: "Data Structures & Functions" }],
        Wednesday: [{ time: "17:00", subject: "File Handling & Modules" }],
        Thursday: [{ time: "17:00", subject: "Automation & Scripting" }],
        Friday: [{ time: "17:00", subject: "Project Lab" }],
        Saturday: [{ time: "17:00", subject: "Doubt Solving" }],
      },
    });
    writeAll("timetable", timetable);
  }

  // 3. Fee installments
  const fees = readAll("fees");
  let updatedFees = false;
  let newFees = fees.map((f) => {
    if (!f.installments || f.installments.length === 0) {
      updatedFees = true;
      if (f.totalAmount >= 20000) {
        const inst1 = Math.round(f.totalAmount / 3);
        const inst2 = Math.round(f.totalAmount / 3);
        const inst3 = f.totalAmount - inst1 - inst2;
        const paid1 = Math.min(inst1, f.amountPaid);
        const paid2 = Math.min(inst2, Math.max(0, f.amountPaid - inst1));
        const paid3 = Math.min(inst3, Math.max(0, f.amountPaid - inst1 - inst2));
        return {
          ...f,
          installments: [
            {
              id: "inst-1",
              name: "1st Installment",
              amount: inst1,
              paidAmount: paid1,
              dueDate: "2026-06-15",
              paidDate: paid1 >= inst1 ? "2026-06-10" : "",
              status: paid1 >= inst1 ? "Paid" : paid1 > 0 ? "Partially Paid" : "Due",
            },
            {
              id: "inst-2",
              name: "2nd Installment",
              amount: inst2,
              paidAmount: paid2,
              dueDate: "2026-09-15",
              paidDate: paid2 >= inst2 ? "2026-09-12" : "",
              status: paid2 >= inst2 ? "Paid" : paid2 > 0 ? "Partially Paid" : "Due",
            },
            {
              id: "inst-3",
              name: "3rd Installment",
              amount: inst3,
              paidAmount: paid3,
              dueDate: f.dueDate || "2026-11-30",
              paidDate: paid3 >= inst3 ? "2026-11-20" : "",
              status: paid3 >= inst3 ? "Paid" : paid3 > 0 ? "Partially Paid" : "Due",
            },
          ],
        };
      } else {
        const half = Math.round(f.totalAmount / 2);
        const paid1 = Math.min(half, f.amountPaid);
        const paid2 = Math.min(f.totalAmount - half, Math.max(0, f.amountPaid - half));
        return {
          ...f,
          installments: [
            {
              id: "inst-1",
              name: "1st Installment",
              amount: half,
              paidAmount: paid1,
              dueDate: "2026-06-15",
              paidDate: paid1 >= half ? "2026-06-10" : "",
              status: paid1 >= half ? "Paid" : paid1 > 0 ? "Partially Paid" : "Due",
            },
            {
              id: "inst-2",
              name: "2nd Installment",
              amount: f.totalAmount - half,
              paidAmount: paid2,
              dueDate: f.dueDate || "2026-10-30",
              paidDate: paid2 >= (f.totalAmount - half) ? "2026-10-15" : "",
              status: paid2 >= (f.totalAmount - half) ? "Paid" : paid2 > 0 ? "Partially Paid" : "Due",
            },
          ],
        };
      }
    }
    return f;
  });

  // 3b. ALL Commerce students: Exactly ONE fee record only, and it MUST be named "Annual Tuition Fees"
  const allCurrentStudents = newStudents || students;
  const commerceStudentsList = allCurrentStudents.filter(
    (s) =>
      s.institute === "commerce" ||
      getStudentInstitute(s) === "commerce" ||
      s.email === "student@shreeji.com" ||
      s.name === "Aarav Patel" ||
      (s.class && s.class.toLowerCase().includes("commerce")) ||
      (s.batch && s.batch.toLowerCase().includes("commerce"))
  );

  const commerceIdsAll = new Set();
  commerceStudentsList.forEach((cs) => {
    if (cs.id) commerceIdsAll.add(cs.id);
    if (cs.uid) commerceIdsAll.add(cs.uid);
    if (cs.studentId) commerceIdsAll.add(cs.studentId);
    if (cs.rollNumber) commerceIdsAll.add(cs.rollNumber);
    if (cs.email === "student@shreeji.com" || cs.name === "Aarav Patel") {
      commerceIdsAll.add("demo-student-1");
      commerceIdsAll.add("demo-std-1");
      commerceIdsAll.add("STU-COMM-2026-001");
      commerceIdsAll.add("12C-014");
    }
  });

  // For every commerce student, ensure they have exactly ONE fee record named "Annual Tuition Fees"
  commerceStudentsList.forEach((cs) => {
    const isAarav = cs.email === "student@shreeji.com" || cs.name === "Aarav Patel";
    const studentIdKeys = new Set(
      [
        cs.id,
        cs.uid,
        cs.studentId,
        cs.rollNumber,
        isAarav ? "demo-student-1" : null,
        isAarav ? "demo-std-1" : null,
        isAarav ? "STU-COMM-2026-001" : null,
        isAarav ? "12C-014" : null,
      ].filter(Boolean)
    );

    // Find all existing fees for this commerce student
    const matchedFees = newFees.filter((f) => studentIdKeys.has(f.studentId));

    if (matchedFees.length === 0) {
      // Create single "Annual Tuition Fees" record
      const totalAmt = isAarav ? 22000 : 22000;
      const paidAmt = isAarav ? 15000 : 15000;
      const half = Math.round(totalAmt / 2);
      newFees.push({
        id: genId(),
        studentId: cs.id,
        term: "Annual Tuition Fees",
        totalAmount: totalAmt,
        amountPaid: paidAmt,
        dueDate: "2026-09-01",
        notes: "GSEB Commerce Annual Tuition Fees, payable in installments.",
        installments: [
          {
            id: "inst-1",
            name: "1st Installment",
            amount: half,
            paidAmount: Math.min(half, paidAmt),
            dueDate: "2026-06-15",
            paidDate: "2026-06-10",
            status: paidAmt >= half ? "Paid" : "Partially Paid",
          },
          {
            id: "inst-2",
            name: "2nd Installment",
            amount: totalAmt - half,
            paidAmount: Math.max(0, paidAmt - half),
            dueDate: "2026-09-01",
            paidDate: paidAmt >= totalAmt ? "2026-08-25" : "",
            status: paidAmt >= totalAmt ? "Paid" : paidAmt > half ? "Partially Paid" : "Due",
          },
        ],
        createdAt: Date.now(),
      });
      updatedFees = true;
    } else {
      // Consolidate into the primary fee record, delete duplicates
      const primary = matchedFees[0];
      const keepId = primary.id;

      if (matchedFees.length > 1) {
        newFees = newFees.filter((f) => !(studentIdKeys.has(f.studentId) && f.id !== keepId));
        updatedFees = true;
      }

      // Enforce term name is strictly "Annual Tuition Fees"
      if (primary.term !== "Annual Tuition Fees") {
        primary.term = "Annual Tuition Fees";
        updatedFees = true;
      }

      // Ensure studentId is cs.id
      if (primary.studentId !== cs.id) {
        primary.studentId = cs.id;
        updatedFees = true;
      }

      if (isAarav) {
        if (primary.totalAmount !== 22000 || primary.amountPaid !== 15000) {
          primary.totalAmount = 22000;
          primary.amountPaid = 15000;
          updatedFees = true;
        }
        if (!primary.installments || primary.installments.length === 0) {
          primary.installments = [
            {
              id: "inst-1",
              name: "1st Installment",
              amount: 11000,
              paidAmount: 11000,
              dueDate: "2026-06-15",
              paidDate: "2026-06-10",
              status: "Paid",
            },
            {
              id: "inst-2",
              name: "2nd Installment",
              amount: 11000,
              paidAmount: 4000,
              dueDate: "2026-09-01",
              paidDate: "2026-08-25",
              status: "Partially Paid",
            },
          ];
          updatedFees = true;
        }
      }
    }
  });

  // Normalize any other commerce fee term across the collection
  newFees = newFees.map((f) => {
    if (commerceIdsAll.has(f.studentId)) {
      if (f.term !== "Annual Tuition Fees") {
        f.term = "Annual Tuition Fees";
        updatedFees = true;
      }
    }
    return f;
  });

  // 3c. Computer student Riya Mehta / Riya Patel: Keep exactly 2 courses fees status:
  // 1) Web Development Course Fee (Rs. 25,000, Paid: 25,000, Fully Paid)
  // 2) Python Programming Course Fee (Rs. 20,000, Paid: 10,000, Partially Paid)
  const computerStudent = (newStudents || students).find(
    (s) => s.email === "student@shreeji-computer.com" || s.name === "Riya Mehta" || s.name === "Riya Patel"
  );
  if (computerStudent) {
    const compIds = new Set(
      [
        computerStudent.id,
        computerStudent.uid,
        computerStudent.studentId,
        computerStudent.rollNumber,
        "demo-student-2",
        "demo-std-2",
        "STU-COMP-2026-001",
        "WD-2026-07",
        "demo-student-computer",
      ].filter(Boolean)
    );

    // Remove any extraneous/legacy fees for Riya that are neither Web nor Python
    const prevCompCount = newFees.length;
    newFees = newFees.filter((f) => {
      if (!compIds.has(f.studentId)) return true;
      const t = (f.term || "").toLowerCase();
      return t.includes("web") || t.includes("python");
    });

    // Deduplicate Web fees: keep only one
    const riyaWebFees = newFees.filter(
      (f) => compIds.has(f.studentId) && (f.term || "").toLowerCase().includes("web")
    );
    if (riyaWebFees.length > 1) {
      const keepId = riyaWebFees[0].id;
      newFees = newFees.filter(
        (f) => !(compIds.has(f.studentId) && (f.term || "").toLowerCase().includes("web") && f.id !== keepId)
      );
    }

    // Deduplicate Python fees: keep only one
    const riyaPyFees = newFees.filter(
      (f) => compIds.has(f.studentId) && (f.term || "").toLowerCase().includes("python")
    );
    if (riyaPyFees.length > 1) {
      const keepId = riyaPyFees[0].id;
      newFees = newFees.filter(
        (f) => !(compIds.has(f.studentId) && (f.term || "").toLowerCase().includes("python") && f.id !== keepId)
      );
    }

    if (newFees.length !== prevCompCount) {
      updatedFees = true;
    }

    // 1. Ensure Web Development Course Fee exists and has correct status
    let webFee = newFees.find(
      (f) => compIds.has(f.studentId) && (f.term || "").toLowerCase().includes("web")
    );
    if (!webFee) {
      newFees.push({
        id: genId(),
        studentId: computerStudent.id,
        term: "Web Development Course Fee",
        totalAmount: 25000,
        amountPaid: 25000,
        dueDate: "2026-06-01",
        notes: "Morning Batch (8:00 AM – 10:00 AM). Paid in full.",
        installments: [
          {
            id: "inst-wd-1",
            name: "1st Installment",
            amount: 12500,
            paidAmount: 12500,
            dueDate: "2026-06-01",
            paidDate: "2026-06-01",
            status: "Paid",
          },
          {
            id: "inst-wd-2",
            name: "2nd Installment",
            amount: 12500,
            paidAmount: 12500,
            dueDate: "2026-08-01",
            paidDate: "2026-07-28",
            status: "Paid",
          },
        ],
        createdAt: Date.now(),
      });
      updatedFees = true;
    } else {
      if (webFee.studentId !== computerStudent.id) {
        webFee.studentId = computerStudent.id;
        updatedFees = true;
      }
      if (webFee.term !== "Web Development Course Fee") {
        webFee.term = "Web Development Course Fee";
        updatedFees = true;
      }
      if (!webFee.installments || webFee.installments.length === 0) {
        webFee.installments = [
          {
            id: "inst-wd-1",
            name: "1st Installment",
            amount: 12500,
            paidAmount: 12500,
            dueDate: "2026-06-01",
            paidDate: "2026-06-01",
            status: "Paid",
          },
          {
            id: "inst-wd-2",
            name: "2nd Installment",
            amount: 12500,
            paidAmount: 12500,
            dueDate: "2026-08-01",
            paidDate: "2026-07-28",
            status: "Paid",
          },
        ];
        updatedFees = true;
      }
    }

    // 2. Ensure Python Programming Course Fee exists and has correct status
    let pythonFee = newFees.find(
      (f) => compIds.has(f.studentId) && (f.term || "").toLowerCase().includes("python")
    );
    if (!pythonFee) {
      newFees.push({
        id: genId(),
        studentId: computerStudent.id,
        term: "Python Programming Course Fee",
        totalAmount: 20000,
        amountPaid: 10000,
        dueDate: "2026-11-15",
        notes: "Evening Batch (5:00 PM – 7:00 PM). Payable in 2 installments.",
        installments: [
          {
            id: "inst-py-1",
            name: "1st Installment",
            amount: 10000,
            paidAmount: 10000,
            dueDate: "2026-06-20",
            paidDate: "2026-06-18",
            status: "Paid",
          },
          {
            id: "inst-py-2",
            name: "2nd Installment",
            amount: 10000,
            paidAmount: 0,
            dueDate: "2026-11-15",
            paidDate: "",
            status: "Due",
          },
        ],
        createdAt: Date.now(),
      });
      updatedFees = true;
    } else {
      if (pythonFee.studentId !== computerStudent.id) {
        pythonFee.studentId = computerStudent.id;
        updatedFees = true;
      }
      if (pythonFee.term !== "Python Programming Course Fee") {
        pythonFee.term = "Python Programming Course Fee";
        updatedFees = true;
      }
      if (!pythonFee.installments || pythonFee.installments.length === 0) {
        pythonFee.installments = [
          {
            id: "inst-py-1",
            name: "1st Installment",
            amount: 10000,
            paidAmount: 10000,
            dueDate: "2026-06-20",
            paidDate: "2026-06-18",
            status: "Paid",
          },
          {
            id: "inst-py-2",
            name: "2nd Installment",
            amount: 10000,
            paidAmount: 0,
            dueDate: "2026-11-15",
            paidDate: "",
            status: "Due",
          },
        ];
        updatedFees = true;
      }
    }
  }

  // 3d. Multi-course demo student Aman Verma (Web Development + Java Programming)
  const amanStudent = (newStudents || students).find(
    (s) => s.email === "aman.verma@shreeji-computer.com" || s.name === "Aman Verma"
  );
  if (amanStudent) {
    const amanIds = new Set([
      amanStudent.id,
      amanStudent.uid,
      amanStudent.studentId,
      amanStudent.rollNumber,
      "demo-student-aman",
      "STU-COMP-2026-002",
      "WD-2026-12",
    ].filter(Boolean));

    const amanWebFee = newFees.find(
      (f) => amanIds.has(f.studentId) && (f.term || "").toLowerCase().includes("web")
    );
    if (!amanWebFee) {
      newFees.push({
        id: genId(),
        studentId: amanStudent.id,
        term: "Web Development Course Fee",
        courseName: "Web Development",
        courseSlug: "web-development",
        totalAmount: 25000,
        amountPaid: 25000,
        dueDate: "2026-08-01",
        notes: "Enrolled course 1: Web Development.",
        installments: [
          {
            id: "inst-av-wd-1",
            name: "1st Installment",
            amount: 12500,
            paidAmount: 12500,
            dueDate: "2026-06-01",
            paidDate: "2026-06-01",
            status: "Paid",
          },
          {
            id: "inst-av-wd-2",
            name: "2nd Installment",
            amount: 12500,
            paidAmount: 12500,
            dueDate: "2026-08-01",
            paidDate: "2026-07-28",
            status: "Paid",
          },
        ],
        createdAt: Date.now(),
      });
      updatedFees = true;
    }

    const amanJavaFee = newFees.find(
      (f) => amanIds.has(f.studentId) && (f.term || "").toLowerCase().includes("java")
    );
    if (!amanJavaFee) {
      newFees.push({
        id: genId(),
        studentId: amanStudent.id,
        term: "Java Programming Course Fee",
        courseName: "Java Programming",
        courseSlug: "java-programming",
        totalAmount: 22000,
        amountPaid: 12000,
        dueDate: "2026-11-15",
        notes: "Enrolled course 2: Java Programming.",
        installments: [
          {
            id: "inst-av-jv-1",
            name: "1st Installment",
            amount: 11000,
            paidAmount: 11000,
            dueDate: "2026-06-20",
            paidDate: "2026-06-18",
            status: "Paid",
          },
          {
            id: "inst-av-jv-2",
            name: "2nd Installment",
            amount: 11000,
            paidAmount: 1000,
            dueDate: "2026-11-15",
            paidDate: "2026-10-10",
            status: "Partially Paid",
          },
        ],
        createdAt: Date.now(),
      });
      updatedFees = true;
    }
  }

  if (updatedFees) writeAll("fees", newFees);

  // 4. Ensure Computer demo student has attendance records for BOTH courses
  if (computerStudent) {
    const compIds = new Set(
      [
        computerStudent.id,
        computerStudent.uid,
        computerStudent.studentId,
        computerStudent.rollNumber,
        "demo-student-2",
        "demo-std-2",
        "STU-COMP-2026-001",
        "WD-2026-07",
      ].filter(Boolean)
    );

    const allAtt = readAll("attendance");
    const hasWebAtt = allAtt.some((a) => compIds.has(a.studentId) && a.courseSlug === "web-development");
    const hasPyAtt = allAtt.some((a) => compIds.has(a.studentId) && a.courseSlug === "python-programming");

    if (!hasWebAtt || !hasPyAtt) {
      const cleanAtt = allAtt.filter(
        (a) =>
          !compIds.has(a.studentId) ||
          a.courseSlug === "web-development" ||
          a.courseSlug === "python-programming"
      );
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth();

      // Seed Web Development Attendance (~90% Present)
      if (!hasWebAtt) {
        for (let i = 1; i <= 20; i++) {
          const d = new Date(currentYear, currentMonth, i);
          if (d > today) break;
          cleanAtt.push({
            id: genId(),
            studentId: computerStudent.id,
            courseSlug: "web-development",
            date: d.toISOString().slice(0, 10),
            status: i === 6 || i === 14 ? "absent" : "present",
          });
        }
      }

      // Seed Python Programming Attendance (~85% Present)
      if (!hasPyAtt) {
        for (let i = 1; i <= 20; i++) {
          const d = new Date(currentYear, currentMonth, i);
          if (d > today) break;
          cleanAtt.push({
            id: genId(),
            studentId: computerStudent.id,
            courseSlug: "python-programming",
            date: d.toISOString().slice(0, 10),
            status: i === 4 || i === 11 || i === 18 ? "absent" : "present",
          });
        }
      }
      writeAll("attendance", cleanAtt);
    }
  }

  // 5. Ensure sample Study Notes & Assignments exist for Computer courses
  const allFiles = readAll("files");
  let updatedFiles = false;
  const sampleComputerFiles = [
    {
      title: "Web Development Complete HTML & CSS Mastery Notes.pdf",
      batch: "web-development",
      institute: "computer",
      fileType: "notes",
      size: 2450000,
    },
    {
      title: "React JS Practical Assignment 1 - Component State & Props.pdf",
      batch: "web-development",
      institute: "computer",
      fileType: "assignment",
      size: 1120000,
    },
    {
      title: "Python Fundamentals & OOP Practical Guide.pdf",
      batch: "python-programming",
      institute: "computer",
      fileType: "notes",
      size: 3100000,
    },
    {
      title: "Python Data Structures & Scripting Assignment 1.pdf",
      batch: "python-programming",
      institute: "computer",
      fileType: "assignment",
      size: 980000,
    },
  ];

  sampleComputerFiles.forEach((sf) => {
    if (!allFiles.some((f) => f.title === sf.title)) {
      allFiles.push({
        id: genId(),
        title: sf.title,
        url: "#",
        batch: sf.batch,
        institute: sf.institute,
        fileType: sf.fileType,
        size: sf.size,
        uploadedAt: Date.now() - 86400000 * 2,
      });
      updatedFiles = true;
    }
  });
  if (updatedFiles) writeAll("files", allFiles);
}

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

  // 3. Fallback auto-seed ONLY if the demo account does not exist in users at all (fresh/unseeded store)
  if (
    (cleanEmail === "staff@shreeji.com" ||
      cleanEmail === "stf-2026-001" ||
      cleanEmail === "demo-staff-1") &&
    cleanPass === "staff123" &&
    !users.some((x) => x.id === "demo-staff-1" || (x.email || "").trim().toLowerCase() === "staff@shreeji.com")
  ) {
    const u = {
      id: "demo-staff-1",
      staffId: "STF-2026-001",
      email: "staff@shreeji.com",
      password: "staff123",
      role: "staff",
      name: "Mrs. Falguni Joshi",
      institute: "commerce",
      designation: "Senior Faculty",
      subject: "Accounts & Statistics",
      phone: "+91 98765 43210",
      status: "active",
    };
    users.push(u);
    writeAll("users", users);
    return u;
  }

  if (
    (cleanEmail === "staff@shreeji-computer.com" ||
      cleanEmail === "stf-2026-002" ||
      cleanEmail === "demo-staff-2") &&
    cleanPass === "staff123" &&
    !users.some(
      (x) => x.id === "demo-staff-2" || (x.email || "").trim().toLowerCase() === "staff@shreeji-computer.com"
    )
  ) {
    const u = {
      id: "demo-staff-2",
      staffId: "STF-2026-002",
      email: "staff@shreeji-computer.com",
      password: "staff123",
      role: "staff",
      name: "Mr. Devang Shah",
      institute: "computer",
      designation: "Lead Technical Trainer",
      subject: "Web Development & Programming",
      phone: "+91 91234 56789",
      status: "active",
    };
    users.push(u);
    writeAll("users", users);
    return u;
  }

  if (
    (cleanEmail === "student@shreeji.com" ||
      cleanEmail === "stu-comm-2026-001" ||
      cleanEmail === "12c-014" ||
      cleanEmail === "demo-std-1") &&
    cleanPass === "student123" &&
    !users.some(
      (x) =>
        x.id === "demo-std-1" ||
        x.id === "demo-student-1" ||
        (x.email || "").trim().toLowerCase() === "student@shreeji.com"
    )
  ) {
    const u = {
      id: "demo-std-1",
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
      email: "student@shreeji.com",
      password: "student123",
      role: "student",
      name: "Aarav Patel",
      institute: "commerce",
    };
    users.push(u);
    writeAll("users", users);
    return u;
  }

  if (
    (cleanEmail === "student@shreeji-computer.com" ||
      cleanEmail === "stu-comp-2026-001" ||
      cleanEmail === "wd-2026-07" ||
      cleanEmail === "demo-std-2") &&
    cleanPass === "student123" &&
    !users.some(
      (x) =>
        x.id === "demo-std-2" ||
        x.id === "demo-student-2" ||
        (x.email || "").trim().toLowerCase() === "student@shreeji-computer.com"
    )
  ) {
    const u = {
      id: "demo-std-2",
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      email: "student@shreeji-computer.com",
      password: "student123",
      role: "student",
      name: "Riya Mehta",
      institute: "computer",
    };
    users.push(u);
    writeAll("users", users);
    return u;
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
  const existing = readAll("staffAttendance");
  if (existing && existing.length > 0) return; // already seeded

  const staff = getAllStaffMembers();
  if (!staff || staff.length === 0) return;

  const records = [];
  const today = new Date();

  // Seed past 35 days of attendance for each staff member
  for (let d = 35; d >= 0; d--) {
    const curr = new Date(today);
    curr.setDate(curr.getDate() - d);

    // Skip Sundays
    if (curr.getDay() === 0) continue;

    const dateStr = curr.toISOString().slice(0, 10);
    const dayOfWeek = curr.getDay();

    staff.forEach((st, idx) => {
      let status = "present";
      let inTime = "08:45 AM";
      let outTime = "05:15 PM";
      let remarks = "On duty";

      if ((idx + d) % 19 === 0) {
        status = "leave";
        inTime = "—";
        outTime = "—";
        remarks = "Approved Casual Leave";
      } else if ((idx + d) % 11 === 0 && dayOfWeek === 6) {
        status = "half_day";
        inTime = "09:00 AM";
        outTime = "01:30 PM";
        remarks = "Half Day Saturday";
      } else if ((idx * 7 + d) % 29 === 0) {
        status = "absent";
        inTime = "—";
        outTime = "—";
        remarks = "Uninformed Absence";
      } else {
        const minOffset = (d * 3 + idx) % 15;
        inTime = `08:${String(45 + (minOffset % 15)).padStart(2, "0")} AM`;
        outTime = `05:${String(10 + (minOffset % 20)).padStart(2, "0")} PM`;
        remarks = "Regular attendance";
      }

      records.push({
        id: genId(),
        date: dateStr,
        staffId: st.id,
        staffMemberId: st.staffId || st.id,
        staffName: st.name,
        institute: st.institute,
        status,
        inTime,
        outTime,
        remarks,
        createdAt: curr.getTime(),
      });
    });
  }

  writeAll("staffAttendance", records);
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
      adminId: u.adminId || (idx === 0 ? "ADM-2026-001" : `ADM-2026-${String(idx + 1).padStart(3, "0")}`),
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

  const finalPassword = hasNewPassword ? cleanPassword : existingUser?.password || "student123";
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
    updatedUser.adminId = cleanLoginId || existingUser?.adminId || "ADM-2026-001";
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
  let student =
    students.find(
      (s) =>
        s.uid === uid ||
        s.id === uid ||
        (u?.email && (s.email || "").toLowerCase() === u.email.toLowerCase()) ||
        (u?.studentId && s.studentId === u.studentId) ||
        (u?.rollNumber && s.rollNumber === u.rollNumber)
    ) || null;

  // Immediate guarantee for Commerce Demo Student
  if (
    !student &&
    (uid === "demo-student-1" ||
      uid === "demo-std-1" ||
      u?.email === "student@shreeji.com" ||
      u?.studentId === "STU-COMM-2026-001")
  ) {
    student =
      students.find(
        (s) =>
          s.id === "demo-student-1" ||
          s.uid === "demo-student-1" ||
          s.uid === "demo-std-1" ||
          s.email === "student@shreeji.com" ||
          s.name === "Aarav Patel"
      ) || null;
  }

  // Immediate guarantee for Computer Demo Student
  if (
    !student &&
    (uid === "demo-student-2" ||
      uid === "demo-std-2" ||
      u?.email === "student@shreeji-computer.com" ||
      u?.studentId === "STU-COMP-2026-001")
  ) {
    const riyaSt = students.find(
      (s) =>
        s.id === "demo-student-2" ||
        s.uid === "demo-student-2" ||
        s.uid === "demo-std-2" ||
        s.email === "student@shreeji-computer.com" ||
        s.name === "Riya Mehta" ||
        s.name === "Riya Patel" ||
        s.studentId === "STU-COMP-2026-001"
    );
    if (riyaSt) student = riyaSt;
  }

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
export function logActivity({ staffId, staffName, institute, message }) {
  if (isBackendActive()) {
    apiPost("/activity-log", { staffId, staffName, institute, message })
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
  if (isBackendActive()) {
    const q = institute ? `?institute=${encodeURIComponent(institute)}` : "";
    await apiDelete(`/activity-log${q}`);
    if (!institute || institute === "all") {
      writeAll("activityLog", []);
    } else {
      const remaining = readAll("activityLog").filter(
        (entry) => entry.institute && entry.institute !== institute
      );
      writeAll("activityLog", remaining);
    }
    return;
  }
  if (!institute || institute === "all") {
    writeAll("activityLog", []);
  } else {
    const all = readAll("activityLog");
    const remaining = all.filter((entry) => entry.institute && entry.institute !== institute);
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
  try {
    ensureEnhancedDataMigrated();
  } catch (e) {
    // ignore
  }
  return watchCollection("fees", (all) => {
    // Resolve all possible ID aliases for the student across collections
    const students = readAll("students");
    const st = students.find((s) => s.id === studentId || s.uid === studentId || s.studentId === studentId);
    const idSet = new Set([studentId]);
    if (studentId === "demo-student-1" || studentId === "demo-std-1" || studentId === "STU-COMM-2026-001") {
      idSet.add("demo-student-1");
      idSet.add("demo-std-1");
      idSet.add("STU-COMM-2026-001");
      idSet.add("12C-014");
    }
    if (studentId === "demo-student-2" || studentId === "demo-std-2" || studentId === "STU-COMP-2026-001" || studentId === "demo-student-computer") {
      idSet.add("demo-student-2");
      idSet.add("demo-std-2");
      idSet.add("demo-student-computer");
      idSet.add("STU-COMP-2026-001");
      idSet.add("WD-2026-07");
    }
    if (st) {
      if (st.id) idSet.add(st.id);
      if (st.uid) idSet.add(st.uid);
      if (st.studentId) idSet.add(st.studentId);
      if (st.rollNumber) idSet.add(st.rollNumber);
      if (st.email === "student@shreeji.com" || st.name === "Aarav Patel") {
        idSet.add("demo-student-1");
        idSet.add("demo-std-1");
        idSet.add("STU-COMM-2026-001");
        idSet.add("12C-014");
      }
      if (st.email === "student@shreeji-computer.com" || st.name === "Riya Mehta" || st.name === "Riya Patel") {
        idSet.add("demo-student-2");
        idSet.add("demo-std-2");
        idSet.add("demo-student-computer");
        idSet.add("STU-COMP-2026-001");
        idSet.add("WD-2026-07");
      }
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

export async function addFeeRecord({ studentId, term, totalAmount, amountPaid, dueDate, notes = "", installments = [] }) {
  if (isBackendActive()) {
    const { fee } = await apiPost("/fees", {
      studentId,
      term,
      totalAmount,
      amountPaid,
      dueDate,
      notes,
      installments,
    });
    const all = readAll("fees").filter((f) => f.id !== fee.id);
    all.push(fee);
    writeAll("fees", all);
    return fee;
  }
  const all = readAll("fees");
  const students = readAll("students");
  const st = students.find((s) => s.id === studentId || s.uid === studentId || s.studentId === studentId);
  const isCommerce =
    st?.institute === "commerce" ||
    (st?.class && st.class.toLowerCase().includes("commerce")) ||
    (st?.batch && st.batch.toLowerCase().includes("commerce")) ||
    st?.email === "student@shreeji.com" ||
    st?.name === "Aarav Patel" ||
    studentId === "demo-student-1";

  const finalTerm = isCommerce ? "Annual Tuition Fees" : (term || "Course Fee");

  // For Commerce, guarantee there is only ONE fee record per student!
  if (isCommerce) {
    const existingIdx = all.findIndex((f) => f.studentId === studentId || (st && (f.studentId === st.id || f.studentId === st.uid || f.studentId === st.studentId)));
    if (existingIdx !== -1) {
      all[existingIdx] = {
        ...all[existingIdx],
        term: "Annual Tuition Fees",
        totalAmount: Number(totalAmount),
        amountPaid: Number(amountPaid || 0),
        dueDate: dueDate || all[existingIdx].dueDate,
        notes: notes || all[existingIdx].notes,
        installments: installments && installments.length > 0 ? installments : all[existingIdx].installments,
      };
      writeAll("fees", all);
      return Promise.resolve(all[existingIdx]);
    }
  }

  const newRecord = {
    id: genId(),
    studentId,
    term: finalTerm,
    totalAmount: Number(totalAmount),
    amountPaid: Number(amountPaid || 0),
    dueDate,
    notes,
    installments: installments && installments.length > 0 ? installments : undefined,
    createdAt: Date.now(),
  };
  all.push(newRecord);
  writeAll("fees", all);
  return Promise.resolve(newRecord);
}

export async function updateFeeRecord(id, data) {
  if (isBackendActive()) {
    const { fee } = await apiPut(`/fees/${encodeURIComponent(id)}`, data);
    writeAll(
      "fees",
      readAll("fees").map((f) => (f.id === id ? fee : f))
    );
    return fee;
  }
  const students = readAll("students");
  const all = readAll("fees").map((f) => {
    if (f.id !== id) return f;
    const st = students.find((s) => s.id === f.studentId || s.uid === f.studentId || s.studentId === f.studentId);
    const isCommerce =
      st?.institute === "commerce" ||
      (st?.class && st.class.toLowerCase().includes("commerce")) ||
      (st?.batch && st.batch.toLowerCase().includes("commerce")) ||
      st?.email === "student@shreeji.com" ||
      st?.name === "Aarav Patel" ||
      f.studentId === "demo-student-1" ||
      (f.term && f.term.toLowerCase().includes("tuition"));

    const merged = { ...f, ...data };
    if (isCommerce) merged.term = "Annual Tuition Fees";
    if (data.totalAmount !== undefined) merged.totalAmount = Number(merged.totalAmount);
    if (data.amountPaid !== undefined) merged.amountPaid = Number(merged.amountPaid);
    if (data.installments !== undefined) merged.installments = data.installments;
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
    const st = students.find((s) => s.id === studentId || s.uid === studentId || s.studentId === studentId);
    const idSet = new Set([studentId]);
    if (st) {
      if (st.id) idSet.add(st.id);
      if (st.uid) idSet.add(st.uid);
      if (st.studentId) idSet.add(st.studentId);
    }
    if (
      studentId === "demo-student-2" ||
      studentId === "demo-std-2" ||
      studentId === "STU-COMP-2026-001" ||
      st?.email === "student@shreeji-computer.com"
    ) {
      idSet.add("demo-student-2");
      idSet.add("demo-std-2");
      idSet.add("STU-COMP-2026-001");
      idSet.add("WD-2026-07");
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
  const existing = readAll("contactInquiries");
  if (existing.length > 0) return;

  const sample = [
    {
      id: genId(),
      name: "Parth Trivedi",
      email: "parth.trivedi@example.com",
      phone: "+91 98251 12345",
      subject: "Admission inquiry for 12th Commerce GSEB",
      message: "Hello, I wanted to know the fees structure and batch timings for 12th Commerce morning batch.",
      status: "new",
      createdAt: Date.now() - 3600000 * 5,
      dateStr: new Date(Date.now() - 3600000 * 5).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
    {
      id: genId(),
      name: "Sneha Patel",
      email: "sneha.p@example.com",
      phone: "+91 97240 67890",
      subject: "Web Development MERN Course details",
      message: "Do you offer weekend batches for working professionals in the full-stack web development course?",
      status: "new",
      createdAt: Date.now() - 86400000 * 2,
      dateStr: new Date(Date.now() - 86400000 * 2).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ];
  writeAll("contactInquiries", sample);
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
  const cleanPassword = (password || "student123").trim();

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
  const cleanPassword = (data.password || "student123").trim();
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

export function ensureSampleAdmissionsSeeded() {
  const existing = readAll("admissions");
  if (existing.length > 0) return;

  const sampleAdmissions = [
    {
      id: genId(),
      applicationNumber: "APP-COMM-2026-001",
      fullName: "Kavya Joshi",
      gender: "Female",
      dob: "2008-04-18",
      mobile: "+91 98251 44556",
      email: "kavya.joshi@gmail.com",
      parentName: "Kamal Joshi",
      parentMobile: "+91 98980 11223",
      area: "Paldi, Ahmedabad",
      institute: "commerce",
      classOrCourse: "12th-commerce",
      className: "12th Commerce (GSEB)",
      preferredTiming: "Morning (7:00 AM – 9:00 AM)",
      board: "GSEB",
      schoolName: "Navchetan High School",
      passedStandard: "11th",
      percentage: "86%",
      qualification: "11th Passed",
      additionalDetails: "Interested in GSEB board batch with test series focus on Accounts.",
      registrationDate: "2026-10-21",
      status: "pending",
      admittedAt: null,
      admittedStudentId: null,
      assignedRollNumber: "",
      assignedSection: "",
      createdAt: Date.now() - 86400000,
    },
    {
      id: genId(),
      applicationNumber: "APP-COMM-2026-002",
      fullName: "Bhavin Shah",
      gender: "Male",
      dob: "2009-02-11",
      mobile: "+91 97241 88990",
      email: "bhavin.shah@gmail.com",
      parentName: "Dharmesh Shah",
      parentMobile: "+91 98791 22334",
      area: "Naranpura, Ahmedabad",
      institute: "commerce",
      classOrCourse: "11th-commerce",
      className: "11th Commerce (GSEB)",
      preferredTiming: "Afternoon (12:00 PM – 2:00 PM)",
      board: "GSEB",
      schoolName: "St. Xavier's High School",
      passedStandard: "10th",
      percentage: "82%",
      qualification: "10th Passed",
      additionalDetails: "Offline counseling meeting completed on Oct 20. Ready for enrollment.",
      registrationDate: "2026-10-20",
      status: "finalized",
      admittedAt: null,
      admittedStudentId: null,
      assignedRollNumber: "11C-014",
      assignedSection: "A",
      createdAt: Date.now() - 86400000 * 2,
    },
    {
      id: genId(),
      applicationNumber: "APP-COMP-2026-001",
      fullName: "Amit Panchal",
      gender: "Male",
      dob: "2004-09-22",
      mobile: "+91 98791 55667",
      email: "amit.panchal@gmail.com",
      parentName: "Rameshbhai Panchal",
      parentMobile: "+91 94261 33445",
      area: "Maninagar, Ahmedabad",
      institute: "computer",
      classOrCourse: "web-development",
      className: "Web Development",
      preferredTiming: "Morning (8:00 AM – 10:00 AM)",
      board: "Other",
      schoolName: "Gujarat University",
      passedStandard: "UG",
      percentage: "76%",
      qualification: "UG (B.Com Final Year)",
      additionalDetails: "Interested in Full Stack Web Development and certificate program.",
      registrationDate: "2026-10-21",
      status: "pending",
      admittedAt: null,
      admittedStudentId: null,
      assignedRollNumber: "",
      assignedSection: "",
      createdAt: Date.now() - 86400000,
    },
    {
      id: genId(),
      applicationNumber: "APP-COMP-2026-002",
      fullName: "Roshni Varma",
      gender: "Female",
      dob: "2006-11-05",
      mobile: "+91 98241 77889",
      email: "roshni.varma@gmail.com",
      parentName: "Suresh Varma",
      parentMobile: "+91 99091 44556",
      area: "Vastrapur, Ahmedabad",
      institute: "computer",
      classOrCourse: "python-programming",
      className: "Python Programming",
      preferredTiming: "Evening (6:00 PM – 8:00 PM)",
      board: "GSEB",
      schoolName: "Kendriya Vidyalaya",
      passedStandard: "12th",
      percentage: "88%",
      qualification: "12th Science",
      additionalDetails: "Offline counseling meeting done. Enrolling for Evening batch.",
      registrationDate: "2026-10-19",
      status: "finalized",
      admittedAt: null,
      admittedStudentId: null,
      assignedRollNumber: "PY-202",
      assignedSection: "Evening",
      createdAt: Date.now() - 86400000 * 3,
    },
  ];

  writeAll("admissions", sampleAdmissions);
}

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

  // 2. Create student record in `students`
  const students = readAll("students");
  const studentRecordId = genId();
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
    admittedAt: Date.now(),
  };
  students.push(newStudent);
  writeAll("students", students);

  // 3. Create fee records in `fees`
  // Each course has its own distinct, unmerged total amount and paid amount!
  const fees = readAll("fees");
  let computedTotal = 0;
  let computedPaid = 0;

  if (studentCourses && studentCourses.length > 0) {
    studentCourses.forEach((c, idx) => {
      const cFee = Number(c.fee) || 0;
      const cPaid = Number(c.paidFee) || 0;
      computedTotal += cFee;
      computedPaid += cPaid;

      const cInstallments = [];
      if (cPaid > 0) {
        cInstallments.push({
          id: `inst-${idx + 1}-1`,
          name: "1st Installment (At Admission)",
          amount: cPaid,
          paidAmount: cPaid,
          dueDate: data.admissionDate || new Date().toISOString().slice(0, 10),
          paidDate: data.admissionDate || new Date().toISOString().slice(0, 10),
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
        installments: cInstallments,
        createdAt: Date.now() + idx,
      });
    });
  } else {
    const totalAmt = Number(data.courseTotalFees) || 0;
    const paidAmt = Number(data.paidFees) || 0;
    computedTotal = totalAmt;
    computedPaid = paidAmt;

    const feeInstallments = [
      {
        id: "inst-1",
        name: "1st Installment (At Admission)",
        amount: paidAmt,
        paidAmount: paidAmt,
        dueDate: data.admissionDate || new Date().toISOString().slice(0, 10),
        paidDate: data.admissionDate || new Date().toISOString().slice(0, 10),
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

    fees.push({
      id: genId(),
      studentId: studentRecordId,
      academicYear,
      term: institute === "commerce" ? "Annual Tuition Fees" : `${studentClassName} Fee ${academicYear}`,
      totalAmount: totalAmt,
      amountPaid: paidAmt,
      dueDate: `${academicYear}-12-31`,
      notes: `Admitted on ${data.admissionDate || new Date().toISOString().slice(0, 10)}. Batch: ${primaryTiming}. Initial payment: Rs. ${paidAmt}. Roll #${rollNumber}.`,
      installments: feeInstallments,
      createdAt: Date.now(),
    });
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

  // 5. Save admission record in `admittedStudents`
  const admissionRecord = {
    id: genId(),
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
    createdAt: Date.now(),
  };

  allAdmitted.push(admissionRecord);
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

export function ensureSampleAdmittedStudentsSeeded() {
  const existing = readAll("admittedStudents");
  if (existing.length > 0) return;

  const sample = [
    {
      id: genId(),
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
      academicYear: "2026",
      admissionDate: "2026-10-15",
      dob: "2008-07-14",
      fullName: "Aarav Patel",
      relationType: "Father",
      fatherOrHusbandName: "Rakesh Patel",
      parentName: "Rakesh Patel",
      programName: "12th Commerce (GSEB)",
      programId: "12th-commerce",
      category: "General",
      gender: "Male",
      address: "B-204, Nilkanth Palace, Satellite Road, Ahmedabad",
      pincode: "380015",
      contactNo: "+91 98765 12345",
      mobile: "+91 98765 12345",
      email: "student@shreeji.com",
      qualifications: {
        ssc: { board: "GSEB", year: "2024", percentage: "84.5" },
        hsc: { board: "GHSEB", year: "2026", percentage: "" },
        degree: { board: "", year: "", percentage: "" },
      },
      trainingStartDate: "2026-06-15",
      courseTotalFees: 22000,
      paidFees: 15000,
      totalFee: 22000,
      paidFee: 15000,
      batchTiming: "Morning (7:00 AM – 9:00 AM)",
      photo: null,
      generatedCredentials: {
        studentId: "STU-COMM-2026-001",
        rollNumber: "12C-014",
        email: "student@shreeji.com",
        password: "student123",
      },
      institute: "commerce",
      admittedByStaff: "Mrs. Falguni Joshi",
      createdAt: Date.now() - 86400000 * 5,
    },
    {
      id: genId(),
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      academicYear: "2026",
      admissionDate: "2026-10-10",
      dob: "2005-03-22",
      fullName: "Riya Mehta",
      relationType: "Father",
      fatherOrHusbandName: "Sanjay Mehta",
      parentName: "Sanjay Mehta",
      programName: "Web Development & Python Programming",
      programId: "web-development",
      courses: [
        {
          courseSlug: "web-development",
          courseName: "Web Development",
          batchTiming: "Morning (8:00 AM – 10:00 AM)",
          batchSlug: "web-development",
          rollNumber: "WD-2026-07",
          fee: 25000,
          paidFee: 25000,
          courseTotalFees: 25000,
          paidFees: 25000,
          enrollmentDate: "2026-10-10",
          startDate: "2026-10-12",
        },
        {
          courseSlug: "python-programming",
          courseName: "Python Programming",
          batchTiming: "Evening (5:00 PM – 7:00 PM)",
          batchSlug: "python-programming",
          rollNumber: "WD-2026-07",
          fee: 20000,
          paidFee: 10000,
          courseTotalFees: 20000,
          paidFees: 10000,
          enrollmentDate: "2026-10-10",
          startDate: "2026-10-12",
        },
      ],
      category: "General",
      gender: "Female",
      address: "C-502, Orchid Harmony, Bodakdev, Ahmedabad",
      pincode: "380054",
      contactNo: "+91 98111 22334",
      mobile: "+91 98111 22334",
      email: "student@shreeji-computer.com",
      qualifications: {
        ssc: { board: "GSEB", year: "2021", percentage: "86.4" },
        hsc: { board: "GHSEB", year: "2023", percentage: "89.0" },
        degree: { board: "Gujarat University", year: "2026", percentage: "8.2 CGPA" },
      },
      trainingStartDate: "2026-10-12",
      courseTotalFees: 45000,
      paidFees: 35000,
      totalFee: 45000,
      paidFee: 35000,
      batchTiming: "Morning: 8:00 AM – 10:00 AM & Evening: 5:00 PM – 7:00 PM",
      photo: null,
      generatedCredentials: {
        studentId: "STU-COMP-2026-001",
        rollNumber: "WD-2026-07",
        email: "student@shreeji-computer.com",
        password: "student123",
      },
      institute: "computer",
      admittedByStaff: "Mr. Devang Shah",
      createdAt: Date.now() - 86400000 * 7,
    },
    {
      id: genId(),
      studentId: "WD-102",
      rollNumber: "WD-102",
      academicYear: "2026",
      admissionDate: "2026-10-18",
      dob: "2004-11-20",
      fullName: "Kevin Patel",
      relationType: "Father",
      fatherOrHusbandName: "Ashok Patel",
      parentName: "Ashok Patel",
      programName: "Web Development",
      programId: "web-development",
      category: "OBC",
      gender: "Male",
      address: "14, Shivam Park, Vastrapur, Ahmedabad",
      pincode: "380054",
      contactNo: "+91 98255 33441",
      mobile: "+91 98255 33441",
      email: "kevin.patel@shreeji.com",
      qualifications: {
        ssc: { board: "GSEB", year: "2020", percentage: "78.2" },
        hsc: { board: "GHSEB", year: "2022", percentage: "81.0" },
        degree: { board: "Gujarat University", year: "2025", percentage: "75.4" },
      },
      trainingStartDate: "2026-10-20",
      courseTotalFees: 25000,
      paidFees: 25000,
      totalFee: 25000,
      paidFee: 25000,
      batchTiming: "Morning (8:00 AM – 10:00 AM)",
      photo: null,
      generatedCredentials: {
        studentId: "WD-102",
        rollNumber: "WD-102",
        email: "kevin.patel@shreeji.com",
        password: "student123",
      },
      institute: "computer",
      admittedByStaff: "Mr. Nilesh Shah",
      createdAt: Date.now() - 86400000 * 3,
    },
    {
      id: genId(),
      studentId: "12C-009",
      rollNumber: "12C-009",
      academicYear: "2025",
      admissionDate: "2025-06-20",
      dob: "2007-09-12",
      fullName: "Ria Shah",
      relationType: "Father",
      fatherOrHusbandName: "Mahesh Shah",
      parentName: "Mahesh Shah",
      programName: "12th Commerce (GSEB)",
      programId: "12th-commerce",
      category: "General",
      gender: "Female",
      address: "42, Shivalik Residency, Drive-In Road, Ahmedabad",
      pincode: "380052",
      contactNo: "+91 98240 55112",
      mobile: "+91 98240 55112",
      email: "ria.shah@shreeji.com",
      qualifications: {
        ssc: { board: "GSEB", year: "2023", percentage: "89.2" },
        hsc: { board: "GHSEB", year: "2025", percentage: "88.0" },
        degree: { board: "", year: "", percentage: "" },
      },
      trainingStartDate: "2025-07-01",
      courseTotalFees: 20000,
      paidFees: 20000,
      totalFee: 20000,
      paidFee: 20000,
      batchTiming: "Morning (7:00 AM – 9:00 AM)",
      photo: null,
      generatedCredentials: {
        studentId: "12C-009",
        rollNumber: "12C-009",
        email: "ria.shah@shreeji.com",
        password: "student123",
      },
      institute: "commerce",
      admittedByStaff: "Mrs. Falguni Joshi",
      createdAt: Date.now() - 86400000 * 365,
    },
  ];

  writeAll("admittedStudents", sample);
}

// Auto-execute seed & migration immediately on module load in browser environments
if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
  try {
    seedIfEmpty();
    ensureEnhancedDataMigrated();
  } catch (err) {
    console.warn("Auto-migration initialization notice:", err);
  }
}
