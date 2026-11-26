import React, { useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import Button from "../../components/Button.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { institutes } from "../../data/commerce.js";

export default function Login() {
  const { institute: instituteId } = useParams();
  const institute = institutes.find((i) => i.id === instituteId);
  const { user, profile, loading, login, error } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get("email") || "");
  const [password, setPassword] = useState(() => searchParams.get("password") || "");
  const [submitting, setSubmitting] = useState(false);

  // Unknown/missing institute in the URL — send back to the picker.
  if (!institute) {
    return <Navigate to="/login" replace />;
  }

  // Already logged in — send to the right portal
  if (!loading && user && profile) {
    if (profile.role === "admin") return <Navigate to="/admin" replace />;
    return <Navigate to={profile.role === "staff" ? "/staff" : "/student"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(email, password);
    setSubmitting(false);
    if (ok) navigate("/portal-redirect");
  };

  const isComp = institute.id === "computer";
  const demoStudentId = isComp ? "STU-COMP-2026-001" : "STU-COMM-2026-001";
  const demoEmail = isComp ? "student@shreeji-computer.com" : "student@shreeji.com";

  const fillDemoId = () => {
    setEmail(demoStudentId);
    setPassword("student123");
  };

  const fillDemoEmail = () => {
    setEmail(demoEmail);
    setPassword("student123");
  };

  return (
    <PageTransition>
      <div>
        <Navbar />
        <section className="bg-surface-soft min-h-[70vh] flex items-center justify-center px-6 py-16">
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-lg shadow-elevated p-10 max-w-md w-full flex flex-col gap-5"
          >
            <div className="text-center flex flex-col gap-2 mb-2">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                {institute.icon} {institute.name.toUpperCase()} PORTAL
              </span>
              <h1 className="font-heading font-bold text-2xl text-text-heading">Student Sign In</h1>
              <p className="text-text-muted text-sm">
                For {institute.name} students. Sign in using your Student ID or registered Email.
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Student ID or Email</span>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isComp
                    ? "e.g. STU-COMP-2026-001 or student@shreeji-computer.com"
                    : "e.g. STU-COMM-2026-001 or student@shreeji.com"
                }
                className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 font-medium"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
            </label>

            {error && (
              <div className="text-sm text-primary-red bg-primary-lightred rounded-sm px-4 py-3">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </Button>

            <div className="bg-surface-soft rounded-md p-4 flex flex-col gap-2.5 text-center border border-surface-border">
              <span className="text-xs font-semibold text-text-muted tracking-wide">
                DEMO STUDENT ACCOUNTS (Click to autofill)
              </span>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  type="button"
                  onClick={fillDemoId}
                  className="text-xs font-semibold text-primary-red bg-white border border-primary-red/30 hover:border-primary-red rounded-pill px-3 py-1.5 shadow-2xs hover:bg-primary-lightred transition-colors flex items-center gap-1"
                >
                  <span>🆔</span>
                  <span>Student ID ({demoStudentId})</span>
                </button>
                <button
                  type="button"
                  onClick={fillDemoEmail}
                  className="text-xs font-semibold text-text-heading bg-white border border-surface-border hover:border-text-heading rounded-pill px-3 py-1.5 shadow-2xs hover:bg-surface-soft transition-colors flex items-center gap-1"
                >
                  <span>✉️</span>
                  <span>Email ({demoEmail})</span>
                </button>
              </div>
              <span className="text-[11px] text-text-muted">Password: <strong className="text-text-heading">student123</strong></span>
              {isComp ? (
                <span className="text-[11px] text-brand-blue font-semibold bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
                  Demo Student: Riya Mehta (Enrolled in 2 Courses: Web Development &amp; Python Programming)
                </span>
              ) : (
                <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                  Demo Student: Aarav Patel (12th Commerce GSEB)
                </span>
              )}
            </div>

            <p className="text-xs text-text-muted text-center leading-relaxed">
              Wrong portal?{" "}
              <Link to="/login" className="text-primary-red font-medium hover:underline">
                Choose a different class
              </Link>
              . Staff member?{" "}
              <Link to="/staff/login" className="text-primary-red font-medium hover:underline">
                Sign in here
              </Link>
              . &bull;{" "}
              <Link to="/admin/login" className="text-primary-red font-medium hover:underline">
                Admin Login
              </Link>
            </p>
          </motion.form>
        </section>
      </div>
    </PageTransition>
  );
}
