import "dotenv/config";
import { connectDatabase } from "./db.js";
import {
  User,
  Student,
  Admission,
  AdmittedStudent,
  Attendance,
  StaffAttendance,
  Result,
  Fee,
  Timetable,
  Announcement,
  StudyFile,
  ContactInquiry,
  ActivityLog,
  AcademicYearConfig,
  PdfTemplate,
} from "./models/index.js";
import { hashPassword, encryptPassword, decryptPassword, verifyPassword } from "./utils/helpers.js";

/**
 * Ensures the clean production Master Admin account (ID: P3) exists
 * when the `users` collection is empty. No demo data is seeded.
 */
export async function ensureDatabaseSeeded() {
  const hasLegacyDemoAdmin = await User.exists({ id: "demo-admin-1" });
  const hasCleanP3Admin = await User.exists({ id: "admin-p3" });
  if (hasLegacyDemoAdmin && !hasCleanP3Admin) {
    console.log("Legacy demo seed detected — resetting MongoDB to clean Admin (ID: P3)...");
    await resetToCleanAdmin();
    return true;
  }

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    const p3 = await User.findOne({ id: "admin-p3" }).select("+passwordHash +passwordEncrypted");
    if (p3 && p3.passwordHash) {
      const existingPlain = p3.passwordEncrypted ? decryptPassword(p3.passwordEncrypted) : null;
      if (!existingPlain && (await verifyPassword("pragnesh@123", p3.passwordHash))) {
        p3.passwordEncrypted = encryptPassword("pragnesh@123");
        await p3.save();
      }
    }
    return false;
  }

  console.log("Initializing MongoDB with clean Master Admin (ID: P3)...");
  const adminHash = await hashPassword("pragnesh@123");

  await User.create({
    id: "admin-p3",
    adminId: "P3",
    email: "admin@shreejiinstitute.edu",
    passwordHash: adminHash,
    passwordEncrypted: encryptPassword("pragnesh@123"),
    role: "admin",
    name: "Pragnesh",
    institute: "all",
    status: "active",
    credentialsUpdatedByAdmin: true,
    createdAt: new Date().toISOString(),
  });

  const currentYr = new Date().getFullYear();
  await AcademicYearConfig.findOneAndUpdate(
    { key: "config" },
    {
      key: "config",
      availableYears: [
        String(currentYr - 1),
        String(currentYr),
        String(currentYr + 1),
      ],
      selectedYear: String(currentYr),
      updatedAt: Date.now(),
    },
    { upsert: true }
  );

  console.log("Clean Admin bootstrap complete (Admin ID: P3).");
  return true;
}

/**
 * Wipes all demo/sample records from MongoDB collections and sets up ONLY
 * the clean Master Admin account (ID: P3).
 */
export async function resetToCleanAdmin() {
  console.log("Clearing all demo records from MongoDB...");
  await Promise.all([
    User.deleteMany({}),
    Student.deleteMany({}),
    Admission.deleteMany({}),
    AdmittedStudent.deleteMany({}),
    Attendance.deleteMany({}),
    StaffAttendance.deleteMany({}),
    Result.deleteMany({}),
    Fee.deleteMany({}),
    Timetable.deleteMany({}),
    Announcement.deleteMany({}),
    StudyFile.deleteMany({}),
    ContactInquiry.deleteMany({}),
    ActivityLog.deleteMany({}),
    PdfTemplate.deleteMany({}),
  ]);
  await ensureDatabaseSeeded();
}

// Allow CLI execution: `node seed.js` or `node seed.js --reset`
if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  const shouldReset = process.argv.includes("--reset");
  connectDatabase(process.env.MONGODB_URI)
    .then(async (conn) => {
      if (shouldReset) {
        await resetToCleanAdmin();
      } else {
        await ensureDatabaseSeeded();
      }
      await conn.close();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
