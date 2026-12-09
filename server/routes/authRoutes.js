import express from "express";
import { User, Student } from "../models/index.js";
import { requireAuth, signAuthToken } from "../middleware/auth.js";
import { verifyPassword, encryptPassword, decryptPassword } from "../utils/helpers.js";

const router = express.Router();

// Safe public flag indicating whether default admin credentials have been customized
router.get("/admin-status", async (_req, res) => {
  try {
    const admins = await User.find({ role: "admin" }).select("id email adminId credentialsUpdatedByAdmin");
    const hasCustomAdmin = admins.length > 0;
    res.json({ hasCustomAdmin });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Unified login across Student, Staff, and Admin (supports email, studentId, rollNumber, staffId, adminId)
router.post("/login", async (req, res) => {
  try {
    const rawIdent = req.body.identifier ?? req.body.email ?? "";
    const cleanIdent = String(rawIdent).trim().toLowerCase();
    const cleanPass = String(req.body.password || "").trim();

    if (!cleanIdent || !cleanPass) {
      return res.status(400).json({ error: "Please enter both your ID/email and password." });
    }

    const users = await User.find().select("+passwordHash +passwordEncrypted");
    const matchIdentifier = (u, ident) =>
      (u.email || "").trim().toLowerCase() === ident ||
      (u.studentId || "").trim().toLowerCase() === ident ||
      (u.rollNumber || "").trim().toLowerCase() === ident ||
      (u.staffId || "").trim().toLowerCase() === ident ||
      (u.adminId || "").trim().toLowerCase() === ident ||
      (u.id || "").trim().toLowerCase() === ident;

    let user = users.find((u) => matchIdentifier(u, cleanIdent)) || null;

    // Cross-reference students collection to support login by Student Roll Number / Student ID
    if (!user) {
      const students = await Student.find();
      const studentMatch = students.find((s) => {
        const sId = (s.studentId || "").trim().toLowerCase();
        const sRoll = (s.rollNumber || "").trim().toLowerCase();
        const sEmail = (s.email || "").trim().toLowerCase();
        return (sId && sId === cleanIdent) || (sRoll && sRoll === cleanIdent) || (sEmail && sEmail === cleanIdent);
      });
      if (studentMatch) {
        user =
          users.find(
            (u) =>
              (studentMatch.uid && u.id === studentMatch.uid) ||
              (studentMatch.email && (u.email || "").trim().toLowerCase() === studentMatch.email.trim().toLowerCase())
          ) || null;
      }
    }

    if (!user) {
      return res.status(401).json({ error: "Incorrect ID/email or password." });
    }

    const isValid = await verifyPassword(cleanPass, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: "Incorrect ID/email or password." });
    }

    if (user.status === "inactive") {
      return res.status(403).json({ error: "This account is currently inactive. Please contact Admin." });
    }

    if (!user.passwordEncrypted || decryptPassword(user.passwordEncrypted) !== cleanPass) {
      user.passwordEncrypted = encryptPassword(cleanPass);
      await user.save();
    }

    const sanitized = user.toJSON();
    const token = signAuthToken(sanitized);

    res.json({ token, user: sanitized });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Restore current logged-in profile from JWT
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.auth });
});

export default router;
