import express from "express";
import { User, Student, AdmittedStudent, SiteContent } from "../models/index.js";
import { requireAuth, requireRole, signAuthToken } from "../middleware/auth.js";
import {
  genId,
  hashPassword,
  encryptPassword,
  decryptPassword,
  generateSecurePassword,
  recordActivityLog,
  getClassLabel,
} from "../utils/helpers.js";

const router = express.Router();
const adminOnly = [requireAuth, requireRole("admin")];

// 1. Dynamic CMS Site Content (Home, About, Courses, Commerce Batches, Gallery, Contact, WhatsApp)
router.put("/site-content", adminOnly, async (req, res) => {
  try {
    const content = req.body?.content ?? req.body;
    await SiteContent.findOneAndUpdate(
      { key: "main" },
      { key: "main", data: content, updatedAt: Date.now() },
      { upsert: true, new: true }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/site-content/reset", adminOnly, async (_req, res) => {
  try {
    await SiteContent.deleteOne({ key: "main" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Staff Members Management
router.post("/staff", adminOnly, async (req, res) => {
  try {
    const data = req.body || {};
    const cleanEmail = String(data.email || "").trim().toLowerCase();
    const cleanId = String(data.staffId || "").trim();

    if (!cleanEmail) {
      return res.status(400).json({ error: "Staff email is required." });
    }

    const users = await User.find();
    if (users.some((u) => (u.email || "").trim().toLowerCase() === cleanEmail)) {
      return res.status(400).json({ error: `A user with email "${cleanEmail}" already exists.` });
    }
    if (
      cleanId &&
      users.some((u) => (u.staffId || u.id || "").trim().toLowerCase() === cleanId.toLowerCase())
    ) {
      return res.status(400).json({ error: `A staff member with ID "${cleanId}" already exists.` });
    }

    // Generate next staff ID if omitted
    let generatedId = cleanId;
    if (!generatedId) {
      const year = new Date().getFullYear();
      const prefix = `STF-${year}-`;
      const existingNums = users
        .filter((u) => u.role === "staff" && (u.staffId || "").startsWith(prefix))
        .map((u) => parseInt(u.staffId.replace(prefix, ""), 10))
        .filter((n) => !isNaN(n));
      const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
      generatedId = `${prefix}${String(nextNum).padStart(3, "0")}`;
    }

    const plainPassword = String(data.password || "").trim() || generateSecurePassword();
    const passwordHash = await hashPassword(plainPassword);

    const newStaffDoc = await User.create({
      id: generatedId,
      staffId: generatedId,
      name: String(data.name || "").trim(),
      email: cleanEmail,
      passwordHash,
      passwordEncrypted: encryptPassword(plainPassword),
      role: "staff",
      institute: data.institute || "commerce",
      phone: String(data.phone || "").trim(),
      subject: String(data.subject || "").trim(),
      designation: String(data.designation || "").trim() || "Faculty",
      status: data.status || "active",
      createdAt: new Date().toISOString(),
    });

    await recordActivityLog({
      staffId: req.auth.adminId || "admin",
      staffName: req.auth.name || "Administrator",
      actorRole: "admin",
      institute: newStaffDoc.institute,
      message: `Added new staff member "${newStaffDoc.name}" (${newStaffDoc.staffId}) with email ${newStaffDoc.email}`,
    });

    const staffJson = newStaffDoc.toJSON();
    staffJson.password = plainPassword;
    staffJson.generatedPassword = plainPassword;
    res.status(201).json({ staff: staffJson });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/staff/:staffId", adminOnly, async (req, res) => {
  try {
    const targetKey = req.params.staffId;
    const updates = { ...(req.body || {}) };
    const users = await User.find().select("+passwordHash +passwordEncrypted");

    const idx = users.findIndex(
      (u) => u.role === "staff" && (u.staffId === targetKey || u.id === targetKey)
    );
    if (idx === -1) {
      return res.status(404).json({ error: "Staff member not found." });
    }
    const targetUser = users[idx];

    if (updates.staffId !== undefined) {
      const cleanStaffId = String(updates.staffId || "").trim();
      if (!cleanStaffId) {
        return res.status(400).json({ error: "Staff ID cannot be empty." });
      }
      const lowerId = cleanStaffId.toLowerCase();
      const collision = users.find(
        (u, i) =>
          i !== idx &&
          ((u.staffId || "").trim().toLowerCase() === lowerId ||
            (u.studentId || "").trim().toLowerCase() === lowerId ||
            (u.adminId || "").trim().toLowerCase() === lowerId ||
            (u.email || "").trim().toLowerCase() === lowerId ||
            (u.id || "").trim().toLowerCase() === lowerId)
      );
      if (collision) {
        return res.status(400).json({
          error: `Staff ID "${cleanStaffId}" is already used by ${collision.name || collision.email}.`,
        });
      }
      updates.staffId = cleanStaffId;
    }

    if (updates.email !== undefined) {
      const cleanEmail = String(updates.email || "").trim().toLowerCase();
      const collision = users.find(
        (u, i) =>
          i !== idx &&
          ((u.email || "").trim().toLowerCase() === cleanEmail ||
            (u.staffId || "").trim().toLowerCase() === cleanEmail ||
            (u.studentId || "").trim().toLowerCase() === cleanEmail ||
            (u.adminId || "").trim().toLowerCase() === cleanEmail)
      );
      if (collision) {
        return res.status(400).json({ error: `Email "${cleanEmail}" is already used by another user.` });
      }
      updates.email = cleanEmail;
    }

    if (updates.password && String(updates.password).trim()) {
      targetUser.passwordHash = await hashPassword(updates.password);
      targetUser.passwordEncrypted = encryptPassword(updates.password);
    }
    delete updates.password;
    delete updates.passwordHash;
    delete updates.passwordEncrypted;
    delete updates._originalKey;

    const touchedCredentials = Boolean(updates.staffId || updates.email || req.body?.password);
    Object.assign(targetUser, updates, {
      ...(touchedCredentials ? { credentialsUpdatedByAdmin: true } : {}),
      updatedAt: new Date().toISOString(),
    });
    await targetUser.save();

    await recordActivityLog({
      staffId: req.auth.adminId || "admin",
      staffName: req.auth.name || "Administrator",
      actorRole: "admin",
      institute: targetUser.institute,
      message: `Updated profile & credentials for staff member "${targetUser.name}" (${targetUser.staffId || targetUser.id})`,
    });

    const staffOut = targetUser.toJSON();
    const decryptedPass = decryptPassword(targetUser.passwordEncrypted);
    if (decryptedPass) staffOut.password = decryptedPass;
    res.json({ staff: staffOut });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/staff/:staffId", adminOnly, async (req, res) => {
  try {
    const targetKey = req.params.staffId;
    const toDelete = await User.findOne({
      role: "staff",
      $or: [{ staffId: targetKey }, { id: targetKey }],
    });
    if (!toDelete) {
      return res.status(404).json({ error: "Staff member not found." });
    }
    await User.deleteOne({ id: toDelete.id });

    await recordActivityLog({
      staffId: req.auth.adminId || "admin",
      staffName: req.auth.name || "Administrator",
      actorRole: "admin",
      institute: toDelete.institute,
      message: `Deleted staff account "${toDelete.name}" (${toDelete.staffId || toDelete.id})`,
    });

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Master Credentials Control Center (Admin Self, Staff, and Students)
router.post("/credentials/update", adminOnly, async (req, res) => {
  try {
    const {
      userId,
      studentRecordId,
      role = "student",
      loginId,
      email,
      rollNumber,
      password,
      name,
    } = req.body || {};

    const cleanRole = role || "student";
    const cleanLoginId = String(loginId || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanRoll = String(rollNumber || "").trim();
    const cleanName = String(name || "").trim();
    const hasNewPassword = typeof password === "string" && password.trim().length > 0;
    const cleanPassword = hasNewPassword ? password.trim() : "";

    if (!cleanLoginId && !cleanEmail) {
      return res.status(400).json({ error: "Either a Login ID or Email address is required." });
    }

    const [users, students] = await Promise.all([
      User.find().select("+passwordHash +passwordEncrypted"),
      Student.find(),
    ]);

    let userIdx = userId ? users.findIndex((u) => u.id === userId) : -1;
    let studentDoc = null;

    if (cleanRole === "student") {
      studentDoc =
        students.find(
          (s) =>
            (studentRecordId && s.id === studentRecordId) ||
            (userId && (s.uid === userId || s.id === userId))
        ) || null;
      if (userIdx === -1 && studentDoc) {
        userIdx = users.findIndex(
          (u) =>
            u.role === "student" &&
            ((studentDoc.uid && u.id === studentDoc.uid) ||
              (studentDoc.email &&
                (u.email || "").trim().toLowerCase() === studentDoc.email.trim().toLowerCase()) ||
              (studentDoc.studentId &&
                (u.studentId || "").trim().toLowerCase() === studentDoc.studentId.trim().toLowerCase()))
        );
      }
    }

    if (userIdx === -1 && cleanRole !== "student") {
      return res.status(404).json({ error: "Account not found." });
    }
    if (userIdx === -1 && !hasNewPassword) {
      return res.status(400).json({
        error: "Please enter a password to activate portal login for this student.",
      });
    }

    const targetUser = userIdx !== -1 ? users[userIdx] : null;
    const targetUserId = targetUser ? targetUser.id : genId();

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
        return res.status(400).json({
          error: `Login ID or Email "${ident === cleanEmail ? cleanEmail : cleanLoginId}" is already in use by ${collision.name || collision.email}.`,
        });
      }
    }

    const oldEmail = (targetUser?.email || studentDoc?.email || "").trim().toLowerCase();
    const oldStudentId = (targetUser?.studentId || studentDoc?.studentId || "").trim();
    const oldRollNumber = (studentDoc?.rollNumber || targetUser?.rollNumber || "").trim();

    const finalName = cleanName || targetUser?.name || studentDoc?.name || "Account User";
    const nowIso = new Date().toISOString();

    const updatePayload = {
      id: targetUserId,
      role: cleanRole,
      name: finalName,
      email: cleanEmail || targetUser?.email || "",
      institute:
        targetUser?.institute ||
        studentDoc?.institute ||
        (cleanRole === "admin" ? "all" : "commerce"),
      credentialsUpdatedByAdmin: true,
      updatedAt: nowIso,
    };

    if (hasNewPassword) {
      updatePayload.passwordHash = await hashPassword(cleanPassword);
      updatePayload.passwordEncrypted = encryptPassword(cleanPassword);
    } else if (targetUser?.passwordHash) {
      updatePayload.passwordHash = targetUser.passwordHash;
      if (targetUser.passwordEncrypted) {
        updatePayload.passwordEncrypted = targetUser.passwordEncrypted;
      }
    } else {
      const genPass = generateSecurePassword();
      updatePayload.passwordHash = await hashPassword(genPass);
      updatePayload.passwordEncrypted = encryptPassword(genPass);
    }

    if (cleanRole === "admin") {
      updatePayload.adminId = cleanLoginId || targetUser?.adminId || "P3";
    } else if (cleanRole === "staff") {
      updatePayload.staffId = cleanLoginId || targetUser?.staffId || targetUser?.id;
    } else if (cleanRole === "student") {
      updatePayload.studentId = cleanLoginId || targetUser?.studentId || studentDoc?.studentId || "";
      const resolvedRoll = cleanRoll || targetUser?.rollNumber || studentDoc?.rollNumber;
      if (resolvedRoll && resolvedRoll !== "—") {
        updatePayload.rollNumber = resolvedRoll;
      }
    }

    const savedUser = await User.findOneAndUpdate(
      { id: targetUserId },
      updatePayload,
      { upsert: true, new: true }
    );

    if (cleanRole === "student") {
      if (studentDoc) {
        const finalRoll = cleanRoll && cleanRoll !== "—" ? cleanRoll : studentDoc.rollNumber || "";
        studentDoc.uid = targetUserId;
        studentDoc.name = finalName;
        studentDoc.email = savedUser.email;
        studentDoc.studentId = savedUser.studentId;
        studentDoc.rollNumber = finalRoll;
        if (Array.isArray(studentDoc.courses)) {
          studentDoc.courses = studentDoc.courses.map((c) => ({
            ...c,
            rollNumber: finalRoll || c.rollNumber,
          }));
        }
        studentDoc.credentialsUpdatedByAdmin = true;
        studentDoc.updatedAt = Date.now();
        await studentDoc.save();
      }

      const admittedAll = await AdmittedStudent.find();
      for (const adm of admittedAll) {
        const matches =
          (oldStudentId && adm.studentId === oldStudentId) ||
          (oldEmail && (adm.email || "").trim().toLowerCase() === oldEmail) ||
          (oldRollNumber && adm.rollNumber === oldRollNumber && adm.fullName === finalName);
        if (matches) {
          const finalRoll = cleanRoll && cleanRoll !== "—" ? cleanRoll : adm.rollNumber || "";
          adm.fullName = finalName;
          adm.email = savedUser.email;
          adm.studentId = savedUser.studentId;
          adm.rollNumber = finalRoll;
          adm.credentialsUpdatedByAdmin = true;
          adm.generatedCredentials = {
            ...(adm.generatedCredentials || {}),
            studentId: savedUser.studentId,
            rollNumber: finalRoll,
            email: savedUser.email,
          };
          await adm.save();
        }
      }
    }

    const roleLabel =
      cleanRole === "admin" ? "Admin" : cleanRole === "staff" ? "Staff" : "Student";
    await recordActivityLog({
      staffId: req.auth.adminId || "admin",
      staffName: req.auth.name || "Administrator",
      actorRole: "admin",
      institute: savedUser.institute || "all",
      message: `updated login ID & credentials for ${roleLabel} "${savedUser.name}" (${cleanLoginId || savedUser.email})`,
    });

    const userJson = savedUser.toJSON();
    const resolvedPlainPass = hasNewPassword
      ? cleanPassword
      : decryptPassword(updatePayload.passwordEncrypted);
    if (resolvedPlainPass) {
      userJson.password = resolvedPlainPass;
    }
    // Re-issue token if the currently signed-in admin edited their own profile
    const refreshedToken = savedUser.id === req.auth.id ? signAuthToken(userJson) : undefined;

    res.json({ user: userJson, ...(refreshedToken ? { token: refreshedToken } : {}) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
