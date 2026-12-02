import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const getJwtSecret = () =>
  process.env.JWT_SECRET || "shreeji_institute_jwt_secret_2026_fallback";

export function signAuthToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      institute: user.institute,
      email: user.email,
      studentId: user.studentId,
      staffId: user.staffId,
      adminId: user.adminId,
      rollNumber: user.rollNumber,
    },
    getJwtSecret(),
    { expiresIn: "30d" }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return res.status(401).json({ error: "Authentication required. Please sign in." });
    }
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findOne({ id: decoded.id });
    if (!user) {
      return res.status(401).json({ error: "Session user no longer exists." });
    }
    req.auth = user.toJSON();
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired session token." });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.auth || !allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    next();
  };
}
