import crypto from "crypto";
import bcrypt from "bcryptjs";
import { ActivityLog } from "../models/index.js";

function getEncryptionKey() {
  const secret =
    process.env.PASSWORD_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    "shreeji_institute_jwt_secret_2026_fallback";
  return crypto.createHash("sha256").update(String(secret)).digest();
}

export function encryptPassword(plainPassword) {
  const clean = String(plainPassword || "").trim();
  if (!clean) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(clean, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptPassword(cipherText) {
  if (!cipherText || typeof cipherText !== "string" || !cipherText.startsWith("enc:v1:")) {
    return null;
  }
  try {
    const parts = cipherText.split(":");
    if (parts.length !== 5) return null;
    const iv = Buffer.from(parts[2], "hex");
    const tag = Buffer.from(parts[3], "hex");
    const data = Buffer.from(parts[4], "hex");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export async function hashPassword(plainPassword) {
  const clean = String(plainPassword || "").trim();
  return bcrypt.hash(clean, 10);
}

export async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) return false;
  return bcrypt.compare(String(plainPassword).trim(), passwordHash);
}

export function generateSecurePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Shreeji@${randomPart}`;
}

export const CLASS_LABELS = {
  "11th-commerce": "11th Commerce",
  "12th-commerce": "12th Commerce",
  "bcom": "B.Com",
  "mcom": "M.Com",
  "ca-foundation": "CA Foundation",
  "cma-foundation": "CMA Foundation",
  "web-development": "Web Development",
  "react-js": "React JS",
  "python-programming": "Python Programming",
  "java-programming": "Java Programming",
  "c-and-cpp": "C & C++",
  "data-science": "Data Science",
  "graphic-design": "Graphic Design",
  "digital-marketing": "Digital Marketing",
  "tally-prime": "Tally Prime",
  "ccc": "CCC",
  "advance-excel": "Advance Excel",
};

export function getClassLabel(key) {
  if (!key) return "";
  return CLASS_LABELS[key] || key;
}

export function gradeFor(marksObtained, totalMarks) {
  const pct = totalMarks > 0 ? (Number(marksObtained) / Number(totalMarks)) * 100 : 0;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 35) return "D";
  return "F";
}

export function suggestNextRollNumber(classOrCourseId, students = []) {
  const prefixMap = {
    "12th-commerce": "12C-",
    "11th-commerce": "11C-",
    bcom: "BC-",
    mcom: "MC-",
    "ca-foundation": "CA-",
    "cma-foundation": "CMA-",
    "web-development": "WD-",
    "python-programming": "PY-",
    "graphic-design": "GD-",
    "tally-prime": "TL-",
    ccc: "CC-",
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

  const existing = (students || [])
    .filter(
      (s) =>
        s.batch === classOrCourseId ||
        (Array.isArray(s.courses) && s.courses.some((c) => c.courseSlug === classOrCourseId))
    )
    .map((s) => s.rollNumber || "")
    .filter((r) => r.startsWith(prefix));

  let maxNum = 0;
  existing.forEach((r) => {
    const num = parseInt(r.replace(prefix, ""), 10);
    if (!isNaN(num) && num > maxNum) maxNum = num;
  });
  return `${prefix}${String(maxNum + 1).padStart(3, "0")}`;
}

export async function recordActivityLog({ staffId, staffName, actorRole, institute, message }) {
  try {
    const resolvedRole =
      actorRole ||
      (staffId === "system"
        ? "system"
        : staffId === "admin" || staffId === "admin-p3"
        ? "admin"
        : "staff");
    await ActivityLog.create({
      id: genId(),
      staffId: staffId || "system",
      staffName: staffName || "System",
      actorRole: resolvedRole,
      institute: institute || "all",
      message,
      createdAt: Date.now(),
    });
  } catch (err) {
    console.warn("Activity log write warning:", err.message);
  }
}

export function cleanDoc(doc) {
  if (!doc) return null;
  return typeof doc.toJSON === "function" ? doc.toJSON() : doc;
}

export function ordinalLabel(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function buildPaidInstallments({
  amountPaid = 0,
  paymentHistory = [],
  fallbackDate = "",
} = {}) {
  const paidNum = Math.max(0, Number(amountPaid) || 0);
  const validHistory = Array.isArray(paymentHistory)
    ? paymentHistory.filter((p) => Number(p?.amount) > 0)
    : [];

  if (paidNum <= 0 && validHistory.length === 0) {
    return [];
  }

  const list = [];
  const histSum = validHistory.reduce((s, p) => s + Number(p.amount), 0);
  const unaccounted = Math.max(0, paidNum - histSum);
  const effectiveDate = fallbackDate || new Date().toISOString().slice(0, 10);

  if (unaccounted > 0) {
    list.push({
      id: "inst-opening",
      name: `${ordinalLabel(list.length + 1)} Installment`,
      amount: unaccounted,
      paidAmount: unaccounted,
      dueDate: effectiveDate,
      paidDate: effectiveDate,
      status: "Paid",
    });
  }

  validHistory.forEach((p, idx) => {
    const pAmt = Number(p.amount);
    const pDate = p.date || effectiveDate;
    list.push({
      id: p.id || `inst-${idx + 1}`,
      name: `${ordinalLabel(list.length + 1)} Installment`,
      amount: pAmt,
      paidAmount: pAmt,
      dueDate: pDate,
      paidDate: pDate,
      status: "Paid",
    });
  });

  return list;
}

export function buildInitialInstallments(paidAmount = 0, paymentDate = "") {
  const paid = Math.max(0, Number(paidAmount) || 0);
  if (paid <= 0) return [];
  const dateStr = paymentDate || new Date().toISOString().slice(0, 10);
  return [
    {
      id: "inst-1",
      name: "1st Installment (At Admission)",
      amount: paid,
      paidAmount: paid,
      dueDate: dateStr,
      paidDate: dateStr,
      status: "Paid",
    },
  ];
}
