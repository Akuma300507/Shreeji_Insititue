import express from "express";
import {
  User,
  Student,
  Admission,
  AdmittedStudent,
  Fee,
  ContactInquiry,
  SiteContent,
  AcademicYearConfig,
} from "../models/index.js";
import {
  genId,
  hashPassword,
  encryptPassword,
  suggestNextRollNumber,
  recordActivityLog,
} from "../utils/helpers.js";

const router = express.Router();

// Public: fetch CMS website content (courses, commerce classes, gallery, home, contact)
router.get("/site-content", async (_req, res) => {
  try {
    const doc = await SiteContent.findOne({ key: "main" });
    res.json({ content: doc ? doc.data : null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public: fetch active/available academic years
router.get("/academic-years", async (_req, res) => {
  try {
    const doc = await AcademicYearConfig.findOne({ key: "config" });
    res.json({
      availableYears: doc?.availableYears || null,
      selectedYear: doc?.selectedYear || String(new Date().getFullYear()),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public: submit Contact Us inquiry form
router.post("/public/inquiries", async (req, res) => {
  try {
    const data = req.body || {};
    const inquiry = await ContactInquiry.create({
      id: genId(),
      name: String(data.name || "").trim(),
      email: String(data.email || "").trim(),
      phone: String(data.phone || "").trim(),
      subject: String(data.subject || "Course Inquiry").trim(),
      message: String(data.message || "").trim(),
      status: "new",
      createdAt: Date.now(),
      dateStr: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    await recordActivityLog({
      staffId: "system",
      staffName: "Website Visitor",
      actorRole: "system",
      institute: "general",
      message: `submitted a website inquiry from "${inquiry.name}" regarding "${inquiry.subject}"`,
    });

    res.status(201).json({ inquiry: inquiry.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public: submit Online Registration Form (auto-creates Admission, Student, Fees, AdmittedStudent, and Student User)
router.post("/public/registrations", async (req, res) => {
  try {
    const data = req.body || {};
    const allAdmissionsCount = await Admission.countDocuments();
    const count = allAdmissionsCount + 1;
    const regDate = data.registrationDate || new Date().toISOString().slice(0, 10);
    const academicYear = String(
      data.academicYear || (regDate && regDate.length >= 4 ? regDate.slice(0, 4) : "2026")
    );
    const institute = data.institute || "commerce";
    const isComp = institute === "computer";
    const prefix = isComp ? "APP-COMP" : "APP-COMM";
    const appNumber = `${prefix}-${academicYear}-${String(count).padStart(3, "0")}`;

    const regCourses =
      Array.isArray(data.courses) && data.courses.length > 0
        ? data.courses
        : data.classOrCourse
        ? [
            {
              courseSlug: data.classOrCourse,
              courseName: data.className || data.classOrCourse,
              timing: data.preferredTiming || "Regular",
            },
          ]
        : [];

    const regClassName =
      regCourses.length > 1
        ? regCourses.map((c) => c.courseName).join(" & ")
        : data.className || data.classOrCourse || (isComp ? "Web Development" : "12th Commerce (GSEB)");

    const assignedBatch = data.classOrCourse || (isComp ? "web-development" : "12th-commerce");
    const timing = data.preferredTiming || "Morning";
    const assignedSection = timing.toLowerCase().includes("morn")
      ? "Morning"
      : timing.toLowerCase().includes("after")
      ? "Afternoon"
      : timing.toLowerCase().includes("even")
      ? "Evening"
      : "A";

    const existingStudents = await Student.find();
    const assignedRoll = String(
      data.rollNumber || suggestNextRollNumber(assignedBatch, existingStudents)
    ).trim();

    const rawMobile = String(data.mobile || "").replace(/\D/g, "");
    const mobileLast4 =
      rawMobile.length >= 4 ? rawMobile.slice(-4) : String(Math.floor(1000 + Math.random() * 9000));

    let cleanEmail = String(data.email || "").trim().toLowerCase();
    if (!cleanEmail) {
      const namePart = String(data.fullName || "student")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ".")
        .replace(/\.+/g, ".")
        .replace(/^\.|\.$/g, "");
      cleanEmail = `${namePart || "student"}.${Math.floor(100 + Math.random() * 900)}@shreeji.com`;
    }
    const cleanPassword = data.password ? String(data.password).trim() : `shreeji${mobileLast4}`;

    // Never allow public form to overwrite an admin or staff login
    let existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser && existingUser.role !== "student") {
      cleanEmail = `${cleanEmail.split("@")[0]}.${Math.floor(100 + Math.random() * 900)}@shreeji.com`;
      existingUser = null;
    }

    const passwordHash = await hashPassword(cleanPassword);
    let studentUid;

    if (existingUser) {
      existingUser.passwordHash = passwordHash;
      existingUser.passwordEncrypted = encryptPassword(cleanPassword);
      existingUser.name = data.fullName || existingUser.name;
      existingUser.institute = institute;
      existingUser.rollNumber = assignedRoll;
      await existingUser.save();
      studentUid = existingUser.id;
    } else {
      studentUid = genId();
      await User.create({
        id: studentUid,
        email: cleanEmail,
        passwordHash,
        passwordEncrypted: encryptPassword(cleanPassword),
        role: "student",
        name: data.fullName || "New Student",
        institute,
        rollNumber: assignedRoll,
        status: "active",
        createdAt: new Date().toISOString(),
      });
    }

    const studentRecordId = genId();
    const studentCourses = isComp
      ? regCourses.length > 0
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
              timing,
              batch: assignedSection,
              rollNumber: assignedRoll,
              academicYear,
              fee: Number(data.totalFee) || 25000,
            },
          ]
      : undefined;

    await Student.create({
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
    });

    const feeTotal = Number(data.totalFee) || (isComp ? 25000 : 22000);
    const halfFee = Math.round(feeTotal / 2);

    await Fee.create({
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

    await AdmittedStudent.create({
      id: genId(),
      studentRecordId,
      studentId: assignedRoll,
      rollNumber: assignedRoll,
      academicYear,
      institute,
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
        rollNumber: assignedRoll,
      },
      createdAt: Date.now(),
    });

    const newRegDoc = await Admission.create({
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
      status: "admitted",
      admittedAt: Date.now(),
      admittedStudentId: studentRecordId,
      assignedRollNumber: assignedRoll,
      assignedSection,
      generatedCredentials: {
        email: cleanEmail,
        rollNumber: assignedRoll,
      },
      createdAt: Date.now(),
    });

    await recordActivityLog({
      staffId: "system",
      staffName: "Online Portal System",
      actorRole: "system",
      institute,
      message: `New student registration completed for ${data.fullName} (App #${appNumber}). Student Portal Login and Roll No #${assignedRoll} generated automatically.`,
    });

    // Include one-time plain password ONLY in immediate registration confirmation response
    const responsePayload = newRegDoc.toJSON();
    responsePayload.generatedCredentials = {
      email: cleanEmail,
      password: cleanPassword,
      rollNumber: assignedRoll,
    };

    res.status(201).json({ registration: responsePayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
