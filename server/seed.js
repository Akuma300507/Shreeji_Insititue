import "dotenv/config";
import { connectDatabase } from "./db.js";
import {
  User,
  Student,
  Admission,
  AdmittedStudent,
  Attendance,
  StaffAttendance,
  Fee,
  Timetable,
  Announcement,
  ContactInquiry,
  AcademicYearConfig,
} from "./models/index.js";
import { genId, hashPassword } from "./utils/helpers.js";

/**
 * Seeds the MongoDB database ONCE when the `users` collection is empty.
 * Leaves existing live or customized data completely untouched.
 */
export async function ensureDatabaseSeeded() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return false;
  }

  console.log("Initializing MongoDB with default Admin & initial institute records...");

  const [adminHash, staffHash, studentHash] = await Promise.all([
    hashPassword("admin123"),
    hashPassword("staff123"),
    hashPassword("student123"),
  ]);

  // 1. Seed initial Users (Master Admin + Demo Staff + Demo Students)
  await User.insertMany([
    {
      id: "demo-admin-1",
      adminId: "ADM-2026-001",
      email: "admin@shreeji.com",
      passwordHash: adminHash,
      role: "admin",
      name: "Institute Administrator",
      institute: "all",
      status: "active",
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-staff-1",
      staffId: "STF-2026-001",
      email: "staff@shreeji.com",
      passwordHash: staffHash,
      role: "staff",
      name: "Mrs. Falguni Joshi",
      institute: "commerce",
      designation: "Senior Faculty",
      subject: "Accounts & Statistics",
      phone: "+91 98765 43210",
      status: "active",
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-staff-2",
      staffId: "STF-2026-002",
      email: "staff@shreeji-computer.com",
      passwordHash: staffHash,
      role: "staff",
      name: "Mr. Devang Shah",
      institute: "computer",
      designation: "Lead Technical Trainer",
      subject: "Web Development & Programming",
      phone: "+91 91234 56789",
      status: "active",
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-student-1",
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
      email: "student@shreeji.com",
      passwordHash: studentHash,
      role: "student",
      name: "Aarav Patel",
      institute: "commerce",
      status: "active",
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-student-2",
      studentId: "STU-COMP-2026-001",
      rollNumber: "WD-2026-07",
      email: "student@shreeji-computer.com",
      passwordHash: studentHash,
      role: "student",
      name: "Riya Mehta",
      institute: "computer",
      status: "active",
      createdAt: new Date().toISOString(),
    },
  ]);

  // 2. Seed initial Students
  const commStudentRecId = "std-rec-comm-1";
  const compStudentRecId = "demo-student-2";

  await Student.insertMany([
    {
      id: commStudentRecId,
      uid: "demo-student-1",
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
      academicYear: "2026",
      admittedAt: Date.now() - 86400000 * 10,
    },
    {
      id: compStudentRecId,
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
      admittedAt: Date.now() - 86400000 * 10,
    },
  ]);

  // 3. Seed Timetable
  await Timetable.insertMany([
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

  // 4. Seed Announcements
  await Announcement.insertMany([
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

  // 5. Seed Attendance
  const today = new Date();
  const attendanceDocs = [];
  for (let i = 1; i <= 15; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), i);
    if (d > today) break;
    const dateStr = d.toISOString().slice(0, 10);
    attendanceDocs.push(
      {
        id: genId(),
        studentId: commStudentRecId,
        date: dateStr,
        status: i % 6 === 0 ? "absent" : "present",
      },
      {
        id: genId(),
        studentId: compStudentRecId,
        date: dateStr,
        status: i % 7 === 0 ? "absent" : "present",
      }
    );
  }
  if (attendanceDocs.length > 0) {
    await Attendance.insertMany(attendanceDocs);
  }

  // 6. Seed Fees
  await Fee.insertMany([
    {
      id: genId(),
      studentId: commStudentRecId,
      academicYear: "2026",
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
    {
      id: genId(),
      studentId: compStudentRecId,
      academicYear: "2026",
      term: "Web Development Course Fee",
      totalAmount: 25000,
      amountPaid: 25000,
      dueDate: "2026-06-01",
      notes: "Full course fee paid at enrollment.",
      createdAt: Date.now(),
    },
    {
      id: genId(),
      studentId: compStudentRecId,
      academicYear: "2026",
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

  // 7. Seed Sample Inquiries
  await ContactInquiry.insertMany([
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
  ]);

  // 8. Seed Sample Admissions & Admitted Students
  await Admission.insertMany([
    {
      id: genId(),
      applicationNumber: "APP-COMM-2026-001",
      academicYear: "2026",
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
      createdAt: Date.now() - 86400000,
    },
  ]);

  await AdmittedStudent.insertMany([
    {
      id: genId(),
      studentRecordId: commStudentRecId,
      studentId: "STU-COMM-2026-001",
      rollNumber: "12C-014",
      academicYear: "2026",
      institute: "commerce",
      admissionDate: "2026-06-01",
      fullName: "Aarav Patel",
      fatherOrHusbandName: "Rakesh Patel",
      parentName: "Rakesh Patel",
      programName: "12th Commerce",
      programId: "12th-commerce",
      contactNo: "+91 98765 12345",
      mobile: "+91 98765 12345",
      email: "student@shreeji.com",
      courseTotalFees: 22000,
      paidFees: 15000,
      totalFee: 22000,
      paidFee: 15000,
      batchTiming: "Morning",
      createdAt: Date.now() - 86400000 * 10,
    },
  ]);

  // 9. Seed Academic Year Config
  const currentYr = new Date().getFullYear();
  await AcademicYearConfig.findOneAndUpdate(
    { key: "config" },
    {
      key: "config",
      availableYears: [
        String(currentYr - 2),
        String(currentYr - 1),
        String(currentYr),
        String(currentYr + 1),
        String(currentYr + 2),
      ],
      selectedYear: String(currentYr),
      updatedAt: Date.now(),
    },
    { upsert: true }
  );

  // 10. Seed Today Staff Attendance
  const todayStr = new Date().toISOString().slice(0, 10);
  await StaffAttendance.insertMany([
    { id: genId(), staffId: "STF-2026-001", date: todayStr, status: "present" },
    { id: genId(), staffId: "STF-2026-002", date: todayStr, status: "present" },
  ]);

  console.log("MongoDB seed complete.");
  return true;
}

// Allow CLI execution: `node seed.js`
if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  connectDatabase(process.env.MONGODB_URI)
    .then(async (conn) => {
      await ensureDatabaseSeeded();
      await conn.close();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
