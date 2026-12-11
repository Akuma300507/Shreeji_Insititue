import express from "express";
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
} from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  genId,
  hashPassword,
  encryptPassword,
  decryptPassword,
  generateSecurePassword,
  gradeFor,
  suggestNextRollNumber,
  recordActivityLog,
  getClassLabel,
  buildPaidInstallments,
  buildInitialInstallments,
} from "../utils/helpers.js";

function isAdminActivityEntry(entry, users = []) {
  if (!entry) return false;
  if (entry.actorRole === "admin") return true;
  if (entry.actorRole === "staff" || entry.actorRole === "system") return false;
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

const router = express.Router();
const staffOrAdmin = [requireAuth, requireRole("staff", "admin")];

// ------------------------------------------------------------------------------
// 1. ROLE-SCOPED HYDRATION SYNC (GET /api/sync)
// ------------------------------------------------------------------------------
router.get("/sync", requireAuth, async (req, res) => {
  try {
    const authUser = req.auth;
    const yearDoc = await AcademicYearConfig.findOne({ key: "config" });

    if (authUser.role === "admin" || authUser.role === "staff") {
      const isAdminCaller = authUser.role === "admin";
      const [
        users,
        students,
        admissions,
        admittedStudents,
        attendance,
        staffAttendance,
        results,
        fees,
        timetable,
        announcements,
        files,
        contactInquiries,
        activityLog,
      ] = await Promise.all([
        isAdminCaller ? User.find().select("+passwordEncrypted") : User.find(),
        Student.find(),
        Admission.find().sort({ createdAt: -1 }),
        AdmittedStudent.find().sort({ createdAt: -1 }),
        Attendance.find(),
        StaffAttendance.find(),
        Result.find(),
        Fee.find(),
        Timetable.find(),
        Announcement.find().sort({ createdAt: -1 }),
        StudyFile.find().sort({ uploadedAt: -1 }),
        ContactInquiry.find().sort({ createdAt: -1 }),
        ActivityLog.find().sort({ createdAt: -1 }),
      ]);

      const serializedUsers = users.map((u) => {
        const json = u.toJSON();
        if (isAdminCaller && u.passwordEncrypted) {
          const dec = decryptPassword(u.passwordEncrypted);
          if (dec !== null) {
            json.password = dec;
          }
        }
        return json;
      });

      const rawLog = activityLog.map((d) => d.toJSON());
      const scopedActivityLog = isAdminCaller
        ? rawLog
        : rawLog.filter((entry) => !isAdminActivityEntry(entry, users));

      return res.json({
        users: serializedUsers,
        students: students.map((d) => d.toJSON()),
        admissions: admissions.map((d) => d.toJSON()),
        admittedStudents: admittedStudents.map((d) => d.toJSON()),
        attendance: attendance.map((d) => d.toJSON()),
        staffAttendance: staffAttendance.map((d) => d.toJSON()),
        results: results.map((d) => d.toJSON()),
        fees: fees.map((d) => d.toJSON()),
        timetable: timetable.map((d) => d.toJSON()),
        announcements: announcements.map((d) => d.toJSON()),
        files: files.map((d) => d.toJSON()),
        contactInquiries: contactInquiries.map((d) => d.toJSON()),
        activityLog: scopedActivityLog,
        academicYears: yearDoc ? yearDoc.toJSON() : null,
      });
    }

    // Student Role: strictly return only their own student data + shared notices/timetable/files
    const allStudents = await Student.find();
    const myStudent =
      allStudents.find(
        (s) =>
          s.uid === authUser.id ||
          s.id === authUser.id ||
          (authUser.email && (s.email || "").toLowerCase() === authUser.email.toLowerCase()) ||
          (authUser.studentId && s.studentId === authUser.studentId) ||
          (authUser.rollNumber && s.rollNumber === authUser.rollNumber)
      ) || null;

    const idSet = new Set([authUser.id]);
    if (authUser.studentId) idSet.add(authUser.studentId);
    if (authUser.rollNumber) idSet.add(authUser.rollNumber);
    if (myStudent) {
      if (myStudent.id) idSet.add(myStudent.id);
      if (myStudent.uid) idSet.add(myStudent.uid);
      if (myStudent.studentId) idSet.add(myStudent.studentId);
      if (myStudent.rollNumber) idSet.add(myStudent.rollNumber);
    }
    const idList = Array.from(idSet).filter(Boolean);

    const [attendance, results, fees, timetable, announcements, files] = await Promise.all([
      Attendance.find({ studentId: { $in: idList } }),
      Result.find({ studentId: { $in: idList } }),
      Fee.find({ studentId: { $in: idList } }),
      Timetable.find(),
      Announcement.find().sort({ createdAt: -1 }),
      StudyFile.find().sort({ uploadedAt: -1 }),
    ]);

    res.json({
      users: [authUser],
      students: myStudent ? [myStudent.toJSON()] : [],
      admissions: [],
      admittedStudents: [],
      attendance: attendance.map((d) => d.toJSON()),
      staffAttendance: [],
      results: results.map((d) => d.toJSON()),
      fees: fees.map((d) => d.toJSON()),
      timetable: timetable.map((d) => d.toJSON()),
      announcements: announcements.map((d) => d.toJSON()),
      files: files.map((d) => d.toJSON()),
      contactInquiries: [],
      activityLog: [],
      academicYears: yearDoc ? yearDoc.toJSON() : null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 2. ACADEMIC YEARS CONFIG
// ------------------------------------------------------------------------------
router.put("/academic-years", staffOrAdmin, async (req, res) => {
  try {
    const { availableYears, selectedYear } = req.body || {};
    const doc = await AcademicYearConfig.findOneAndUpdate(
      { key: "config" },
      {
        key: "config",
        ...(Array.isArray(availableYears) ? { availableYears } : {}),
        ...(selectedYear ? { selectedYear: String(selectedYear) } : {}),
        updatedAt: Date.now(),
      },
      { upsert: true, new: true }
    );
    res.json(doc.toJSON());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 3. USERS UPSERT / DELETE (for Staff adding Student logins)
// ------------------------------------------------------------------------------
router.post("/users/upsert", staffOrAdmin, async (req, res) => {
  try {
    const { id, email, password, role = "student", name, institute, studentId, rollNumber } =
      req.body || {};
    const cleanEmail = email ? String(email).trim().toLowerCase() : "";

    if (id) {
      const existing = await User.findOne({ id }).select("+passwordHash +passwordEncrypted");
      if (existing) {
        // Prevent staff from escalating or modifying admin/staff users
        if (req.auth.role === "staff" && existing.role !== "student") {
          return res.status(403).json({ error: "Staff cannot modify admin or staff accounts." });
        }
        existing.email = cleanEmail || existing.email;
        existing.name = name || existing.name;
        existing.institute = institute || existing.institute;
        if (studentId !== undefined) existing.studentId = studentId;
        if (rollNumber !== undefined) existing.rollNumber = rollNumber;
        if (password && String(password).trim()) {
          existing.passwordHash = await hashPassword(password);
          existing.passwordEncrypted = encryptPassword(password);
        }
        existing.updatedAt = new Date().toISOString();
        await existing.save();
        return res.json({ id: existing.id, user: existing.toJSON() });
      }
    }

    const newId = genId();
    const initialPassword = String(password || "").trim() || generateSecurePassword();
    const passwordHash = await hashPassword(initialPassword);
    const created = await User.create({
      id: newId,
      email: cleanEmail,
      passwordHash,
      passwordEncrypted: encryptPassword(initialPassword),
      role: req.auth.role === "staff" ? "student" : role,
      name,
      institute,
      ...(studentId ? { studentId } : {}),
      ...(rollNumber ? { rollNumber } : {}),
      status: "active",
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ id: created.id, user: created.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/users/:id", staffOrAdmin, async (req, res) => {
  try {
    const target = await User.findOne({ id: req.params.id });
    if (target && req.auth.role === "staff" && target.role !== "student") {
      return res.status(403).json({ error: "Staff can only delete student user accounts." });
    }
    await User.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 4. STUDENTS CRUD
// ------------------------------------------------------------------------------
router.post("/students", staffOrAdmin, async (req, res) => {
  try {
    const doc = await Student.create({
      id: req.body.id || genId(),
      ...req.body,
      createdAt: req.body.createdAt || Date.now(),
    });
    res.status(201).json({ student: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/students/:id", staffOrAdmin, async (req, res) => {
  try {
    const updated = await Student.findOneAndUpdate(
      { id: req.params.id },
      { ...req.body, updatedAt: Date.now() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Student not found." });
    res.json({ student: updated.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/students/:id", staffOrAdmin, async (req, res) => {
  try {
    await Student.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 5. ADMISSIONS & OFFICIAL ADMITTED STUDENTS WORKFLOWS
// ------------------------------------------------------------------------------
router.put("/admissions/:id", staffOrAdmin, async (req, res) => {
  try {
    const updated = await Admission.findOneAndUpdate(
      { id: req.params.id },
      { ...req.body, updatedAt: Date.now() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Registration not found." });
    res.json({ admission: updated.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/admissions/:id", staffOrAdmin, async (req, res) => {
  try {
    await Admission.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/admissions/:id/finalize", staffOrAdmin, async (req, res) => {
  try {
    const reg = await Admission.findOne({ id: req.params.id });
    if (!reg) return res.status(404).json({ error: "Registration not found." });

    const { rollNumber, batch, section, email, password, totalFee, staffId, staffName } =
      req.body || {};

    const institute = reg.institute || "commerce";
    const isComp = institute === "computer";
    const cleanEmail = String(email || reg.email || `student_${Date.now()}@shreeji.com`)
      .trim()
      .toLowerCase();
    const cleanPassword = String(password || "").trim() || generateSecurePassword();
    const assignedBatch = batch || reg.classOrCourse || (isComp ? "web-development" : "12th-commerce");
    const assignedClassName = getClassLabel(assignedBatch) || reg.className || assignedBatch;
    const assignedSection = section || (isComp ? "Morning" : "A");
    const assignedRoll = rollNumber || reg.assignedRollNumber || reg.applicationNumber;

    // 1. Create or update student user login
    const passwordHash = await hashPassword(cleanPassword);
    let userDoc = await User.findOne({ email: cleanEmail });
    let studentUid;
    if (userDoc) {
      userDoc.passwordHash = passwordHash;
      userDoc.passwordEncrypted = encryptPassword(cleanPassword);
      userDoc.role = "student";
      userDoc.name = reg.fullName;
      userDoc.institute = institute;
      userDoc.rollNumber = assignedRoll;
      await userDoc.save();
      studentUid = userDoc.id;
    } else {
      studentUid = genId();
      await User.create({
        id: studentUid,
        email: cleanEmail,
        passwordHash,
        passwordEncrypted: encryptPassword(cleanPassword),
        role: "student",
        name: reg.fullName,
        institute,
        rollNumber: assignedRoll,
        status: "active",
      });
    }

    // 2. Student record
    const existingStudent = await Student.findOne({
      $or: [{ id: reg.admittedStudentId }, { registrationId: reg.id }],
    });
    const studentRecordId = existingStudent ? existingStudent.id : genId();
    const studentData = {
      id: studentRecordId,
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
    await Student.findOneAndUpdate({ id: studentRecordId }, studentData, { upsert: true, new: true });

    // 3. Initial fee record
    const existingFee = await Fee.findOne({ studentId: studentRecordId });
    if (!existingFee) {
      const feeAmount = Number(totalFee) || (institute === "commerce" ? 22000 : 25000);
      await Fee.create({
        id: genId(),
        studentId: studentRecordId,
        term: institute === "commerce" ? "Annual Tuition Fees" : `Course Fee (${assignedClassName})`,
        totalAmount: feeAmount,
        amountPaid: 0,
        dueDate: "2026-11-30",
        notes: `Enrolled via Application #${reg.applicationNumber}.`,
        installments: [],
        paymentHistory: [],
        createdAt: Date.now(),
      });
    }

    // 4. Update Registration
    await Admission.findOneAndUpdate(
      { id: reg.id },
      {
        $set: {
          status: "admitted",
          admittedAt: Date.now(),
          admittedStudentId: studentRecordId,
          assignedRollNumber: assignedRoll,
          assignedSection: assignedSection,
          className: assignedClassName,
          classOrCourse: assignedBatch,
          generatedCredentials: {
            email: cleanEmail,
            rollNumber: assignedRoll,
          },
        },
      }
    );

    await recordActivityLog({
      staffId:
        req.auth.role === "admin"
          ? req.auth.adminId || req.auth.id || "admin"
          : staffId || req.auth.staffId || req.auth.id,
      staffName: staffName || req.auth.name,
      actorRole: req.auth.role || "staff",
      institute,
      message: `finalized offline admission for ${reg.fullName} (App #${reg.applicationNumber}) & generated student portal login (Roll #${assignedRoll})`,
    });

    res.json({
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
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/admissions/walk-in", staffOrAdmin, async (req, res) => {
  try {
    const data = req.body || {};
    const allAdmissions = await Admission.find();
    const institute = data.institute || "commerce";
    const isComp = institute === "computer";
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
    const cleanEmail = String(data.email || `student_${Date.now()}@shreeji.com`)
      .trim()
      .toLowerCase();
    const cleanPassword = String(data.password || "").trim() || generateSecurePassword();
    const status = data.status || "admitted";
    const isEnrolling = status === "admitted" || status === "finalized";

    const admissionId = genId();
    let studentRecordId = null;
    let studentUid = null;
    const assignedRoll = data.rollNumber || applicationNumber;

    if (isEnrolling) {
      const passwordHash = await hashPassword(cleanPassword);
      let userDoc = await User.findOne({ email: cleanEmail });
      if (userDoc) {
        userDoc.name = data.fullName;
        userDoc.passwordHash = passwordHash;
        userDoc.passwordEncrypted = encryptPassword(cleanPassword);
        userDoc.role = "student";
        userDoc.institute = institute;
        userDoc.rollNumber = assignedRoll;
        await userDoc.save();
        studentUid = userDoc.id;
      } else {
        studentUid = genId();
        await User.create({
          id: studentUid,
          email: cleanEmail,
          passwordHash,
          passwordEncrypted: encryptPassword(cleanPassword),
          role: "student",
          name: data.fullName,
          institute,
          rollNumber: assignedRoll,
          status: "active",
        });
      }

      studentRecordId = genId();
      await Student.create({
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
      });

      const feeAmount = Number(data.totalFee) || (isComp ? 25000 : 22000);
      await Fee.create({
        id: genId(),
        studentId: studentRecordId,
        term: institute === "commerce" ? "Annual Tuition Fees" : `Course Fee (${assignedClassName})`,
        totalAmount: feeAmount,
        amountPaid: 0,
        dueDate: "2026-11-30",
        notes: `Walk-in Admission #${applicationNumber}. Enrolled by ${data.staffName || "Staff"}.`,
        installments: [],
        paymentHistory: [],
        createdAt: Date.now(),
      });
    }

    const newAdmission = await Admission.create({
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
      assignedSection,
      generatedCredentials: isEnrolling ? { email: cleanEmail, rollNumber: assignedRoll } : null,
      createdAt: Date.now(),
    });

    await recordActivityLog({
      staffId:
        req.auth.role === "admin"
          ? req.auth.adminId || req.auth.id || "admin"
          : data.staffId || req.auth.staffId || req.auth.id,
      staffName: data.staffName || req.auth.name,
      actorRole: req.auth.role || "staff",
      institute,
      message: isEnrolling
        ? `added walk-in student "${data.fullName}" (Roll #${assignedRoll}) with portal login & admission #${applicationNumber}`
        : `recorded walk-in admission inquiry for "${data.fullName}" (App #${applicationNumber})`,
    });

    res.status(201).json({
      admission: newAdmission.toJSON(),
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
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/admitted-students", staffOrAdmin, async (req, res) => {
  try {
    const data = req.body || {};
    const institute = data.institute || "commerce";
    const isComp = institute === "computer";
    const academicYear = String(
      data.academicYear ||
        (data.admissionDate && data.admissionDate.length >= 4 ? data.admissionDate.slice(0, 4) : "2026")
    );

    const existingStudents = await Student.find();
    const rollNumber = String(
      data.rollNumber ||
        data.studentId ||
        suggestNextRollNumber(
          data.programId || (isComp ? "web-development" : "12th-commerce"),
          existingStudents
        )
    ).trim();

    let cleanEmail = String(data.email || "").trim().toLowerCase();
    if (!cleanEmail) {
      const namePart = String(data.fullName || "student")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ".")
        .replace(/\.+/g, ".")
        .replace(/^\.|\.$/g, "");
      cleanEmail = `${namePart || "student"}.${Math.floor(100 + Math.random() * 900)}@shreeji.com`;
    }

    const cleanPassword = String(
      data.password || `shreeji${Math.floor(1000 + Math.random() * 9000)}`
    ).trim();
    const passwordHash = await hashPassword(cleanPassword);

    let userDoc = await User.findOne({ email: cleanEmail });
    let studentUid;
    if (userDoc) {
      userDoc.name = data.fullName;
      userDoc.passwordHash = passwordHash;
      userDoc.passwordEncrypted = encryptPassword(cleanPassword);
      userDoc.role = "student";
      userDoc.institute = institute;
      userDoc.rollNumber = rollNumber;
      await userDoc.save();
      studentUid = userDoc.id;
    } else {
      studentUid = genId();
      await User.create({
        id: studentUid,
        email: cleanEmail,
        passwordHash,
        passwordEncrypted: encryptPassword(cleanPassword),
        role: "student",
        name: data.fullName,
        institute,
        rollNumber,
        status: "active",
      });
    }

    let linkedReg = null;
    if (data.registrationId) {
      linkedReg = await Admission.findOne({ id: data.registrationId });
    }

    const existingStudentDoc =
      (linkedReg?.admittedStudentId
        ? await Student.findOne({ id: linkedReg.admittedStudentId })
        : null) ||
      (studentUid
        ? await Student.findOne({ uid: studentUid, email: cleanEmail })
        : null);

    const studentRecordId = existingStudentDoc ? existingStudentDoc.id : genId();
    const batchSlug = data.programId || (isComp ? "web-development" : "12th-commerce");
    const primaryTiming = data.batchTiming || (isComp ? "Morning (8:00 AM – 10:00 AM)" : "Regular");
    const sectionName = primaryTiming.includes("Morning")
      ? "Morning"
      : primaryTiming.includes("Evening")
      ? "Evening"
      : "A";

    const studentCourses =
      Array.isArray(data.courses) && data.courses.length > 0
        ? data.courses.map((c) => ({
            ...c,
            rollNumber,
            fee: Number(c.fee != null ? c.fee : c.courseTotalFees) || 0,
            paidFee: Number(c.paidFee != null ? c.paidFee : c.paidFees) || 0,
          }))
        : isComp
        ? [
            {
              courseSlug: batchSlug,
              courseName: data.programName || "Web Development",
              timing: primaryTiming,
              batch: sectionName,
              rollNumber,
              academicYear,
              fee: Number(data.courseTotalFees) || 0,
              paidFee: Number(data.paidFees) || 0,
            },
          ]
        : undefined;

    await Student.findOneAndUpdate(
      { id: studentRecordId },
      {
        id: studentRecordId,
        uid: studentUid,
        studentId: rollNumber,
        name: data.fullName || "New Student",
        rollNumber,
        class: data.programName || (isComp ? "Web Development" : "12th Commerce"),
        batch: batchSlug,
        section: sectionName,
        academicYear,
        courses: studentCourses,
        parentName: data.fatherOrHusbandName || data.parentName || "—",
        mobile: data.contactNo || data.mobile || "—",
        email: cleanEmail,
        institute,
        photo: data.photo || null,
        admittedAt: existingStudentDoc?.admittedAt || Date.now(),
      },
      { upsert: true, new: true }
    );

    // Fee records (deduplicated per student / course)
    const coursesToBill =
      isComp && Array.isArray(studentCourses) && studentCourses.length > 0
        ? studentCourses
        : [
            {
              courseSlug: batchSlug,
              courseName: data.programName || (isComp ? "Web Development" : "12th Commerce"),
              fee: Number(data.courseTotalFees) || (isComp ? 25000 : 22000),
              paidFee: Number(data.paidFees) || 0,
            },
          ];

    const existingStudentFees = await Fee.find({ studentId: studentRecordId });

    for (const c of coursesToBill) {
      const feeTotal = Number(c.fee) || 0;
      const feePaid = Number(c.paidFee) || 0;
      const paymentDateStr = data.feesDate || data.admissionDate || new Date().toISOString().slice(0, 10);
      const initialHistory =
        feePaid > 0
          ? [
              {
                id: genId(),
                date: paymentDateStr,
                amount: feePaid,
                mode: "Cash",
                remark: `Initial payment at admission (${c.courseName || "Course"})`,
                recordedBy: req.auth.name || "Staff",
                recordedAt: Date.now(),
              },
            ]
          : [];
      const initialInstallments = buildInitialInstallments(feePaid, paymentDateStr);

      const matchingExistingFee = isComp
        ? existingStudentFees.find(
            (ef) =>
              ef.courseSlug === c.courseSlug ||
              (ef.term || "").toLowerCase().includes(String(c.courseName || "").toLowerCase())
          ) || (existingStudentFees.length === 1 && coursesToBill.length === 1 ? existingStudentFees[0] : null)
        : existingStudentFees[0] || null;

      if (matchingExistingFee) {
        const feeUpdates = {
          academicYear,
          courseSlug: c.courseSlug || matchingExistingFee.courseSlug,
          term: isComp ? `Course Fee (${c.courseName})` : "Annual Tuition Fees",
          updatedAt: Date.now(),
        };
        if (feeTotal > 0) feeUpdates.totalAmount = feeTotal;
        if (feePaid > 0 && Number(matchingExistingFee.amountPaid || 0) === 0) {
          feeUpdates.amountPaid = feePaid;
          feeUpdates.paymentHistory = initialHistory;
          feeUpdates.installments = initialInstallments;
        } else if (Number(matchingExistingFee.amountPaid || 0) === 0) {
          feeUpdates.installments = [];
        }
        await Fee.findOneAndUpdate(
          { id: matchingExistingFee.id },
          { $set: feeUpdates },
          { new: true }
        );
      } else {
        await Fee.create({
          id: genId(),
          studentId: studentRecordId,
          academicYear,
          courseSlug: c.courseSlug,
          term: isComp ? `Course Fee (${c.courseName})` : "Annual Tuition Fees",
          totalAmount: feeTotal,
          amountPaid: feePaid,
          dueDate: data.feesDate || `${academicYear}-12-31`,
          notes: `Official Admission Form #${data.formNo || rollNumber}.`,
          paymentHistory: initialHistory,
          installments: initialInstallments,
          createdAt: Date.now(),
        });
      }
    }

    if (data.registrationId) {
      await Admission.findOneAndUpdate(
        { id: data.registrationId },
        { status: "ready", admittedStudentId: studentRecordId, assignedRollNumber: rollNumber }
      );
    }

    const totalFeesAll = coursesToBill.reduce((s, c) => s + (Number(c.fee) || 0), 0);
    const totalPaidAll = coursesToBill.reduce((s, c) => s + (Number(c.paidFee) || 0), 0);

    const existingAdmitted = await AdmittedStudent.findOne({ studentRecordId });
    const admittedPayload = {
      id: existingAdmitted ? existingAdmitted.id : genId(),
      studentRecordId,
      studentId: rollNumber,
      rollNumber,
      academicYear,
      institute,
      admissionDate: data.admissionDate || new Date().toISOString().slice(0, 10),
      dob: data.dob || "",
      fullName: data.fullName || "",
      relationType: data.relationType || "Father",
      fatherOrHusbandName: data.fatherOrHusbandName || data.parentName || "",
      parentName: data.fatherOrHusbandName || data.parentName || "",
      programName: data.programName || "",
      programId: batchSlug,
      courses: studentCourses,
      category: data.category || "General",
      gender: data.gender || "Male",
      address: data.address || "",
      pincode: data.pincode || "",
      contactNo: data.contactNo || data.mobile || "",
      mobile: data.contactNo || data.mobile || "",
      email: cleanEmail,
      qualifications: data.qualifications || {
        ssc: { board: "", year: "", percentage: "" },
        hsc: { board: "", year: "", percentage: "" },
        degree: { board: "", year: "", percentage: "" },
      },
      trainingStartDate: data.trainingStartDate || "",
      courseTotalFees: totalFeesAll,
      paidFees: totalPaidAll,
      totalFee: totalFeesAll,
      paidFee: totalPaidAll,
      batchTiming: primaryTiming,
      formNo: data.formNo || rollNumber,
      staffSign: data.staffSign || "",
      photo: data.photo || null,
      generatedCredentials: { email: cleanEmail, rollNumber },
      createdAt: existingAdmitted?.createdAt || Date.now(),
    };
    const record = await AdmittedStudent.findOneAndUpdate(
      { id: admittedPayload.id },
      admittedPayload,
      { upsert: true, new: true }
    );

    await recordActivityLog({
      staffId:
        req.auth.role === "admin"
          ? req.auth.adminId || req.auth.id || "admin"
          : req.auth.staffId || req.auth.id,
      staffName: req.auth.name,
      actorRole: req.auth.role || "staff",
      institute,
      message: `added official admission for ${data.fullName} (Roll #${rollNumber})`,
    });

    const out = record.toJSON();
    out.generatedCredentials = { email: cleanEmail, password: cleanPassword, rollNumber };
    res.status(201).json({ admittedStudent: out });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/admitted-students/:id", staffOrAdmin, async (req, res) => {
  try {
    const target = await AdmittedStudent.findOne({ id: req.params.id });
    await AdmittedStudent.deleteOne({ id: req.params.id });
    if (target?.studentRecordId) {
      await Student.deleteOne({ id: target.studentRecordId });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 6. ATTENDANCE & STAFF ATTENDANCE
// ------------------------------------------------------------------------------
router.put("/attendance", staffOrAdmin, async (req, res) => {
  try {
    const { studentId, date, status, courseSlug } = req.body || {};
    const existing = await Attendance.find({ studentId, date });
    const match = existing.find((a) =>
      courseSlug ? (a.courseSlug ? a.courseSlug === courseSlug : true) : !a.courseSlug || a.courseSlug === "all"
    );

    if (match) {
      const updated = await Attendance.findOneAndUpdate(
        { id: match.id },
        {
          $set: {
            status,
            ...(courseSlug ? { courseSlug } : {}),
            updatedAt: Date.now(),
          },
        },
        { new: true }
      );
      return res.json({ record: updated.toJSON() });
    }

    const created = await Attendance.create({
      id: genId(),
      studentId,
      date,
      status,
      ...(courseSlug ? { courseSlug } : {}),
    });
    res.json({ record: created.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/staff-attendance", staffOrAdmin, async (req, res) => {
  try {
    const payload = req.body || {};
    const { staffId, date } = payload;
    const existing = await StaffAttendance.findOne({ staffId, date });
    if (existing) {
      const safePayload = { ...payload };
      delete safePayload.id;
      delete safePayload._id;
      delete safePayload.__v;
      const updated = await StaffAttendance.findOneAndUpdate(
        { id: existing.id },
        { $set: { ...safePayload, updatedAt: Date.now() } },
        { new: true }
      );
      return res.json({ record: updated.toJSON() });
    }

    const created = await StaffAttendance.create({
      id: genId(),
      ...payload,
      createdAt: Date.now(),
    });
    res.json({ record: created.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/staff-attendance/bulk", staffOrAdmin, async (req, res) => {
  try {
    const { date, records } = req.body || {};
    const saved = [];
    for (const r of records || []) {
      const existing = await StaffAttendance.findOne({ staffId: r.staffId, date });
      if (existing) {
        const safeRec = { ...r };
        delete safeRec.id;
        delete safeRec._id;
        delete safeRec.__v;
        const updated = await StaffAttendance.findOneAndUpdate(
          { id: existing.id },
          { $set: { ...safeRec, date, updatedAt: Date.now() } },
          { new: true }
        );
        saved.push(updated.toJSON());
      } else {
        const created = await StaffAttendance.create({
          id: genId(),
          ...r,
          date,
          createdAt: Date.now(),
        });
        saved.push(created.toJSON());
      }
    }
    res.json({ records: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 7. RESULTS / MARKS
// ------------------------------------------------------------------------------
router.post("/results", staffOrAdmin, async (req, res) => {
  try {
    const { studentId, subject, marksObtained, totalMarks, testDate, testName = "" } = req.body || {};
    const doc = await Result.create({
      id: genId(),
      studentId,
      subject,
      marksObtained: Number(marksObtained),
      totalMarks: Number(totalMarks),
      testDate,
      testName: String(testName).trim(),
      grade: gradeFor(marksObtained, totalMarks),
    });
    res.status(201).json({ result: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/results/:id", staffOrAdmin, async (req, res) => {
  try {
    const existing = await Result.findOne({ id: req.params.id });
    if (!existing) return res.status(404).json({ error: "Result not found." });
    const safeUpdates = { ...(req.body || {}) };
    delete safeUpdates.id;
    delete safeUpdates._id;
    delete safeUpdates.__v;
    if (safeUpdates.marksObtained !== undefined || safeUpdates.totalMarks !== undefined) {
      const m =
        safeUpdates.marksObtained !== undefined
          ? Number(safeUpdates.marksObtained)
          : Number(existing.marksObtained);
      const t =
        safeUpdates.totalMarks !== undefined
          ? Number(safeUpdates.totalMarks)
          : Number(existing.totalMarks);
      safeUpdates.marksObtained = m;
      safeUpdates.totalMarks = t;
      safeUpdates.grade = gradeFor(m, t);
    }
    safeUpdates.updatedAt = Date.now();
    const updated = await Result.findOneAndUpdate(
      { id: req.params.id },
      { $set: safeUpdates },
      { new: true }
    );
    res.json({ result: updated.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/results/:id", staffOrAdmin, async (req, res) => {
  try {
    await Result.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/results", staffOrAdmin, async (_req, res) => {
  try {
    await Result.deleteMany({});
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 8. FEES & INSTALLMENTS
// ------------------------------------------------------------------------------
async function syncStudentFeeSummary(studentId) {
  if (!studentId) return null;
  try {
    const st = await Student.findOne({
      $or: [{ id: studentId }, { uid: studentId }, { studentId }, { rollNumber: studentId }],
    });
    if (!st) return null;

    const idCandidates = Array.from(
      new Set([st.id, st.uid, st.studentId, st.rollNumber].filter(Boolean))
    );
    const studentFees = await Fee.find({ studentId: { $in: idCandidates } });
    const totalFeesAll = studentFees.reduce((s, f) => s + (Number(f.totalAmount) || 0), 0);
    const totalPaidAll = studentFees.reduce((s, f) => s + (Number(f.amountPaid) || 0), 0);

    const updates = {
      courseTotalFees: totalFeesAll,
      paidFees: totalPaidAll,
    };

    if (Array.isArray(st.courses) && st.courses.length > 0) {
      updates.courses = st.courses.map((c) => {
        const matchedFee =
          studentFees.find(
            (f) =>
              (c.courseSlug && f.courseSlug === c.courseSlug) ||
              (c.courseName &&
                (f.term || "").toLowerCase().includes(String(c.courseName).toLowerCase()))
          ) || (st.courses.length === 1 && studentFees.length === 1 ? studentFees[0] : null);
        if (!matchedFee) return c;
        return {
          ...c,
          fee: Number(matchedFee.totalAmount) || 0,
          paidFee: Number(matchedFee.amountPaid) || 0,
        };
      });
    }

    const updatedStudent = await Student.findOneAndUpdate(
      { id: st.id },
      { $set: updates },
      { new: true }
    );

    await AdmittedStudent.updateMany(
      {
        $or: [
          { studentRecordId: st.id },
          ...(st.rollNumber ? [{ rollNumber: st.rollNumber }] : []),
        ],
      },
      {
        $set: {
          courseTotalFees: totalFeesAll,
          paidFees: totalPaidAll,
          totalFee: totalFeesAll,
          paidFee: totalPaidAll,
          ...(updates.courses ? { courses: updates.courses } : {}),
        },
      }
    );

    return updatedStudent ? updatedStudent.toJSON() : null;
  } catch (err) {
    console.warn("Student fee summary sync warning:", err.message);
    return null;
  }
}

router.post("/fees", staffOrAdmin, async (req, res) => {
  try {
    const {
      studentId,
      term,
      courseSlug,
      totalAmount,
      amountPaid,
      dueDate,
      notes = "",
      installments,
      paymentHistory = [],
      academicYear,
    } = req.body || {};

    const st = await Student.findOne({
      $or: [{ id: studentId }, { uid: studentId }, { studentId }, { rollNumber: studentId }],
    });

    const normalizedStudentId = st?.id || studentId;
    const isCommerce =
      st?.institute === "commerce" ||
      (st?.class && st.class.toLowerCase().includes("commerce")) ||
      (st?.batch && st.batch.toLowerCase().includes("commerce"));

    const finalTerm = isCommerce ? "Annual Tuition Fees" : term || "Course Fee";
    const idCandidates = Array.from(
      new Set([studentId, st?.id, st?.uid, st?.studentId, st?.rollNumber].filter(Boolean))
    );

    const existingList = await Fee.find({ studentId: { $in: idCandidates } });
    let existing = null;
    if (isCommerce) {
      existing = existingList[0] || null;
    } else if (existingList.length > 0) {
      const cleanSlug = String(courseSlug || "").toLowerCase();
      const cleanTerm = String(finalTerm || "").toLowerCase();
      existing =
        existingList.find((ef) => {
          if (cleanSlug && String(ef.courseSlug || "").toLowerCase() === cleanSlug) return true;
          if (cleanTerm && String(ef.term || "").toLowerCase() === cleanTerm) return true;
          return false;
        }) || (existingList.length === 1 && !cleanSlug ? existingList[0] : null);
    }

    const fallbackDueDate = dueDate || `${academicYear || new Date().getFullYear()}-12-31`;
    const cleanPaid = Math.max(0, Number(amountPaid || 0));
    const cleanHistory = Array.isArray(paymentHistory) ? paymentHistory : [];
    const normalizedInstallments = Array.isArray(installments)
      ? installments.filter((inst) => Number(inst?.paidAmount || 0) > 0)
      : buildPaidInstallments({
          amountPaid: cleanPaid,
          paymentHistory: cleanHistory,
          fallbackDate: fallbackDueDate,
        });

    if (existing) {
      const updateFields = {
        studentId: normalizedStudentId,
        term: finalTerm,
        totalAmount: Number(totalAmount || 0),
        amountPaid: cleanPaid,
        dueDate: dueDate || existing.dueDate || fallbackDueDate,
        updatedAt: Date.now(),
      };
      if (courseSlug) updateFields.courseSlug = courseSlug;
      if (academicYear) updateFields.academicYear = academicYear;
      if (notes !== undefined && notes !== "") updateFields.notes = notes;
      if (Array.isArray(installments)) {
        updateFields.installments = normalizedInstallments;
      }
      if (Array.isArray(req.body?.paymentHistory)) {
        updateFields.paymentHistory = cleanHistory;
      }
      const updated = await Fee.findOneAndUpdate(
        { id: existing.id },
        { $set: updateFields },
        { new: true }
      );
      const updatedStudent = await syncStudentFeeSummary(normalizedStudentId);
      return res.json({ fee: updated.toJSON(), student: updatedStudent });
    }

    const created = await Fee.create({
      id: genId(),
      studentId: normalizedStudentId,
      term: finalTerm,
      ...(courseSlug ? { courseSlug } : {}),
      ...(academicYear ? { academicYear } : {}),
      totalAmount: Number(totalAmount || 0),
      amountPaid: cleanPaid,
      dueDate: fallbackDueDate,
      notes,
      installments: normalizedInstallments,
      paymentHistory: cleanHistory,
      createdAt: Date.now(),
    });
    const updatedStudent = await syncStudentFeeSummary(normalizedStudentId);
    res.status(201).json({ fee: created.toJSON(), student: updatedStudent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/fees/:id", staffOrAdmin, async (req, res) => {
  try {
    const safeUpdates = { ...(req.body || {}) };
    // Never allow reassigning an existing fee record to a different student or overriding DB identifiers!
    delete safeUpdates.studentId;
    delete safeUpdates.id;
    delete safeUpdates._id;
    delete safeUpdates.__v;
    if (safeUpdates.totalAmount !== undefined) safeUpdates.totalAmount = Number(safeUpdates.totalAmount);
    if (safeUpdates.amountPaid !== undefined) safeUpdates.amountPaid = Math.max(0, Number(safeUpdates.amountPaid));
    if (Array.isArray(safeUpdates.installments)) {
      safeUpdates.installments = safeUpdates.installments.filter(
        (inst) => Number(inst?.paidAmount || 0) > 0
      );
    }
    safeUpdates.updatedAt = Date.now();

    const updated = await Fee.findOneAndUpdate(
      { id: req.params.id },
      { $set: safeUpdates },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Fee record not found." });
    const updatedStudent = await syncStudentFeeSummary(updated.studentId);
    res.json({ fee: updated.toJSON(), student: updatedStudent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/fees/:id", staffOrAdmin, async (req, res) => {
  try {
    const existing = await Fee.findOne({ id: req.params.id });
    await Fee.deleteOne({ id: req.params.id });
    const updatedStudent = existing ? await syncStudentFeeSummary(existing.studentId) : null;
    res.json({ ok: true, student: updatedStudent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------
// 9. TIMETABLE, ANNOUNCEMENTS, FILES, INQUIRIES, ACTIVITY LOG, PDF TEMPLATE
// ------------------------------------------------------------------------------
router.put("/timetable", staffOrAdmin, async (req, res) => {
  try {
    const { batch, day, entries } = req.body || {};
    let tt = await Timetable.findOne({ batch });
    if (!tt) {
      tt = await Timetable.create({
        batch,
        days: {
          Monday: [],
          Tuesday: [],
          Wednesday: [],
          Thursday: [],
          Friday: [],
          Saturday: [],
          [day]: entries || [],
        },
      });
    } else {
      tt = await Timetable.findOneAndUpdate(
        { batch },
        { $set: { days: { ...(tt.days || {}), [day]: entries || [] } } },
        { new: true }
      );
    }
    res.json({ timetable: tt.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/announcements", staffOrAdmin, async (req, res) => {
  try {
    const doc = await Announcement.create({
      id: genId(),
      ...req.body,
      createdAt: Date.now(),
    });
    res.status(201).json({ announcement: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/announcements/:id", staffOrAdmin, async (req, res) => {
  try {
    const doc = await Announcement.findOneAndUpdate({ id: req.params.id }, req.body, { new: true });
    if (!doc) return res.status(404).json({ error: "Announcement not found." });
    res.json({ announcement: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/announcements/:id", staffOrAdmin, async (req, res) => {
  try {
    await Announcement.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/files", staffOrAdmin, async (req, res) => {
  try {
    const doc = await StudyFile.create({
      id: req.body.id || genId(),
      ...req.body,
      uploadedAt: Date.now(),
    });
    res.status(201).json({ file: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/files/:id", staffOrAdmin, async (req, res) => {
  try {
    await StudyFile.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/inquiries/:id/status", staffOrAdmin, async (req, res) => {
  try {
    const doc = await ContactInquiry.findOneAndUpdate(
      { id: req.params.id },
      { status: req.body.status },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: "Inquiry not found." });
    res.json({ inquiry: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/inquiries/:id", staffOrAdmin, async (req, res) => {
  try {
    await ContactInquiry.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/activity-log", staffOrAdmin, async (req, res) => {
  try {
    const resolvedActorRole =
      req.body?.staffId === "system" ? "system" : req.auth.role || req.body?.actorRole || "staff";
    const doc = await ActivityLog.create({
      id: genId(),
      ...req.body,
      actorRole: resolvedActorRole,
      createdAt: Date.now(),
    });
    res.status(201).json({ entry: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/activity-log/:id", staffOrAdmin, async (req, res) => {
  try {
    const target = await ActivityLog.findOne({ id: req.params.id });
    if (target && req.auth.role !== "admin") {
      const users = await User.find();
      if (isAdminActivityEntry(target, users)) {
        return res.status(403).json({ error: "Staff cannot delete administrator activity entries." });
      }
    }
    await ActivityLog.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/activity-log", staffOrAdmin, async (req, res) => {
  try {
    const { institute } = req.query;
    if (req.auth.role === "admin") {
      if (!institute || institute === "all") {
        await ActivityLog.deleteMany({});
      } else {
        await ActivityLog.deleteMany({ institute });
      }
    } else {
      const [allLogs, users] = await Promise.all([ActivityLog.find(), User.find()]);
      const staffInst = req.auth.institute;
      const idsToDelete = allLogs
        .filter((entry) => {
          if (isAdminActivityEntry(entry, users)) return false;
          if (staffInst && staffInst !== "all") {
            return entry.institute === staffInst;
          }
          if (institute && institute !== "all") {
            return entry.institute === institute;
          }
          return true;
        })
        .map((e) => e.id);
      if (idsToDelete.length > 0) {
        await ActivityLog.deleteMany({ id: { $in: idsToDelete } });
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admission PDF Template sync
router.get("/pdf-template", staffOrAdmin, async (_req, res) => {
  try {
    const doc = await PdfTemplate.findOne({ key: "admission_template" });
    res.json({ template: doc ? doc.toJSON() : null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/pdf-template", staffOrAdmin, async (req, res) => {
  try {
    const { meta, base64Data } = req.body || {};
    const doc = await PdfTemplate.findOneAndUpdate(
      { key: "admission_template" },
      { key: "admission_template", meta, base64Data, updatedAt: Date.now() },
      { upsert: true, new: true }
    );
    res.json({ template: doc.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/pdf-template", staffOrAdmin, async (_req, res) => {
  try {
    await PdfTemplate.deleteOne({ key: "admission_template" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
