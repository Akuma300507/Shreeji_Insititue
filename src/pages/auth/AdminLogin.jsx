import React, { useState, useEffect } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import Button from "../../components/Button.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getAllAdminUsers } from "../../services/localDataService.js";

export default function AdminLogin() {
  const { user, profile, loading, login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hasCustomAdmin, setHasCustomAdmin] = useState(false);

  useEffect(() => {
    const admins = getAllAdminUsers();
    const isCustomized = admins.some(
      (a) =>
        a.credentialsUpdatedByAdmin ||
        ((a.email || "").toLowerCase() !== "admin@shreeji.com" && (a.password || "") !== "admin123") ||
        (a.password && a.password !== "admin123")
    );
    setHasCustomAdmin(isCustomized);
  }, []);

  if (!loading && user && profile) {
    if (profile.role === "admin") return <Navigate to="/admin" replace />;
    if (profile.role === "staff") return <Navigate to="/staff" replace />;
    if (profile.role === "student") return <Navigate to="/student" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(email, password);
    setSubmitting(false);
    if (ok) navigate("/admin");
  };

  const fillAdmin = () => {
    setEmail("admin@shreeji.com");
    setPassword("admin123");
  };

  return (
    <PageTransition>
      <div>
        <Navbar />
        <section className="bg-surface-soft min-h-[75vh] flex items-center justify-center px-6 py-16">
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-lg shadow-elevated p-8 sm:p-10 max-w-md w-full flex flex-col gap-5 border border-surface-border"
          >
            <div className="text-center flex flex-col gap-2 mb-2">
              <span className="inline-flex items-center justify-center gap-1.5 self-center bg-primary-darkred text-white text-xs font-semibold tracking-wider rounded-pill px-3 py-1">
                🛡️ ADMIN CONTROL PANEL
              </span>
              <h1 className="font-heading font-bold text-2xl text-text-heading">
                Administrator Sign In
              </h1>
              <p className="text-text-muted text-sm">
                Sign in with your Admin ID or Email to manage website pages, staff, students, and credentials.
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Admin ID or Email</span>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. ADM-2026-001 or admin@shreeji.com"
                className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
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
              <div className="text-sm text-primary-red bg-primary-lightred rounded-sm px-4 py-3 border border-primary-red/20">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? "Verifying..." : "Access Admin Panel"}
            </Button>

            {hasCustomAdmin ? (
              <div className="bg-amber-50 rounded-md p-3.5 text-center border border-amber-200 text-xs text-amber-900">
                🔐 Admin ID &amp; password have been customized. Sign in with your updated Admin ID/Email and password.
              </div>
            ) : (
              <div className="bg-surface-soft rounded-md p-4 flex flex-col gap-2 text-center border border-surface-border">
                <span className="text-xs font-semibold text-text-muted tracking-wide">
                  DEFAULT ADMIN CREDENTIALS
                </span>
                <div className="text-xs text-text-muted mb-1 font-mono">
                  ADM-2026-001 / admin@shreeji.com &bull; admin123
                </div>
                <button
                  type="button"
                  onClick={fillAdmin}
                  className="text-xs font-medium text-primary-red border border-primary-red rounded-pill px-4 py-1.5 hover:bg-primary-lightred transition-colors self-center"
                >
                  Auto-fill Admin Credentials
                </button>
              </div>
            )}

            <div className="flex flex-col gap-1 text-xs text-text-muted text-center pt-2">
              <span>
                Looking for student or staff login?{" "}
                <Link to="/login" className="text-primary-red font-medium hover:underline">
                  Student Portal
                </Link>{" "}
                or{" "}
                <Link to="/staff/login" className="text-primary-red font-medium hover:underline">
                  Staff Portal
                </Link>
              </span>
            </div>
          </motion.form>
        </section>
      </div>
    </PageTransition>
  );
}
