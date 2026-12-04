// Set up browser-like localStorage mock before importing offline test store
const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => {
    store[k] = String(v);
  },
  removeItem: (k) => {
    delete store[k];
  },
  clear: () => {
    Object.keys(store).forEach((k) => delete store[k]);
  },
};

const {
  seedIfEmpty,
  findUserByCredentials,
  getAllUsers,
  getAllStudents,
  getAllAdmissions,
  getAllContactInquiries,
  addStudent,
  getStudentByUid,
  setAttendance,
  watchAttendanceForStudent,
  addFeeRecord,
  watchFeesForStudent,
  saveTimetableDay,
  watchTimetableForKeys,
  watchFiles,
} = await import("./src/services/localDataService.js");

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

async function testAll() {
  // Inject simulated legacy demo localStorage entries to verify clean purge
  localStorage.setItem("shreeji_students", JSON.stringify([{ id: "demo-student-1", name: "Demo" }]));
  localStorage.setItem("shreeji_users", JSON.stringify([{ id: "demo-admin-1", adminId: "ADM-2026-001" }]));

  seedIfEmpty();

  // 1. Verify zero demo data remains and ONLY Admin P3 exists
  const users = await getAllUsers();
  const students = await getAllStudents();
  const admissions = await getAllAdmissions();
  const inquiries = await getAllContactInquiries();

  assert(users.length === 1, `Expected 1 clean admin user, got ${users.length}`);
  assert(students.length === 0, `Expected 0 seeded students, got ${students.length}`);
  assert(admissions.length === 0, `Expected 0 seeded admissions, got ${admissions.length}`);
  assert(inquiries.length === 0, `Expected 0 seeded inquiries, got ${inquiries.length}`);

  // 2. Verify Admin P3 authentication works and legacy demo credentials fail
  const adminOk = findUserByCredentials("P3", "pragnesh@123");
  assert(adminOk && adminOk.role === "admin" && adminOk.adminId === "P3", "Admin P3 login failed");
  assert(findUserByCredentials("P3", "admin123") === null, "Wrong password should fail");
  assert(findUserByCredentials("ADM-2026-001", "admin123") === null, "Legacy demo admin should fail");
  assert(findUserByCredentials("STU-COMP-2026-001", "student123") === null, "Legacy demo student should fail");

  // 3. Verify creating a student, attendance, fee record, and timetable works cleanly
  await addStudent({
    uid: "stu-test-1",
    studentId: "STU-2026-101",
    name: "Test Student",
    institute: "computer",
    courses: ["ccc"],
    course: "ccc",
    batch: "Morning",
  });

  const fetched = await getStudentByUid("stu-test-1");
  assert(fetched && fetched.studentId === "STU-2026-101", "Student lookup failed");

  await setAttendance("stu-test-1", "2026-07-01", "present", "ccc");
  await addFeeRecord({
    studentId: "stu-test-1",
    term: "Course Fee",
    totalAmount: 5000,
    amountPaid: 2000,
    dueDate: "2026-08-01",
  });
  await saveTimetableDay("ccc", "Monday", [{ time: "09:00 AM", subject: "CCC Practical" }]);

  let attCount = 0;
  let feeCount = 0;
  let ttEntries = 0;
  let fileCount = -1;

  watchAttendanceForStudent("stu-test-1", (list) => {
    attCount = list.length;
  }, "ccc");
  watchFeesForStudent("stu-test-1", (list) => {
    feeCount = list.length;
  });
  watchTimetableForKeys(["ccc"], (tt) => {
    ttEntries = (tt?.days?.Monday || []).length;
  });
  watchFiles((list) => {
    fileCount = list.length;
  });

  assert(attCount === 1, `Expected 1 attendance record, got ${attCount}`);
  assert(feeCount === 1, `Expected 1 fee record, got ${feeCount}`);
  assert(ttEntries === 1, `Expected 1 timetable entry, got ${ttEntries}`);
  assert(fileCount === 0, `Expected 0 files, got ${fileCount}`);

  console.log("ALL RUNTIME CHECKS PASSED:", {
    adminId: adminOk.adminId,
    users: users.length,
    students: (await getAllStudents()).length,
    attendance: attCount,
    fees: feeCount,
    timetableMonday: ttEntries,
  });
}

testAll().catch((err) => {
  console.error("RUNTIME TEST FAILED:", err);
  process.exit(1);
});
