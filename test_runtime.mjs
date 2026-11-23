// Mock browser environment
global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
  clear() { this.store = {}; }
};
global.window = {
  location: { origin: "http://localhost:5173", reload() {} },
  localStorage: global.localStorage
};

async function testAll() {
  try {
    const lds = await import("./src/services/localDataService.js");
    console.log("localDataService loaded successfully.");

    // Run seed and migration
    lds.seedIfEmpty();
    lds.ensureEnhancedDataMigrated();
    console.log("seed and migration ran successfully.");

    // Test getStudentByUid with different uids
    const s1 = await lds.getStudentByUid("demo-student-1");
    console.log("s1 (Aarav):", s1?.name);
    const s2 = await lds.getStudentByUid("demo-student-2");
    console.log("s2 (Riya by demo-student-2):", s2?.name);
    const s3 = await lds.getStudentByUid("demo-std-2");
    console.log("s3 (Riya by demo-std-2):", s3?.name);
    const s4 = await lds.getStudentByUid("STU-COMP-2026-001");
    console.log("s4 (Riya by studentId):", s4?.name);

    // Test watchAttendanceForStudent
    lds.watchAttendanceForStudent("demo-student-2", (recs) => {
      console.log("watchAttendance recs:", recs.length);
    });

    // Test watchFeesForStudent
    lds.watchFeesForStudent("demo-student-2", (fees) => {
      console.log("watchFees count:", fees.length);
    });

    // Test watchFiles
    lds.watchFiles((files) => {
      console.log("watchFiles count:", files.length);
    });

    // Test watchTimetableForKeys
    lds.watchTimetableForKeys(["web-development", "python-programming"], (tt) => {
      console.log("watchTimetable days:", Object.keys(tt.days));
    });

    console.log("All data service functions executed with NO errors!");
  } catch (err) {
    console.error("ERROR IN DATA SERVICE:", err);
  }
}

testAll();
