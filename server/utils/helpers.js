import bcrypt from "bcryptjs";
import { ActivityLog } from "../models/index.js";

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

export async function recordActivityLog({ staffId, staffName, institute, message }) {
  try {
    await ActivityLog.create({
      id: genId(),
      staffId: staffId || "system",
      staffName: staffName || "System",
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
