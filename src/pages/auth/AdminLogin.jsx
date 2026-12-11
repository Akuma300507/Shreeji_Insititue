import React, { useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import Button from "../../components/Button.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminLogin() {
  const { user, profile, loading, login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  return (
    <PageTransition>
      <div>
        <Navbar />
        <section className="relative overflow-hidden bg-surface-soft bg-dot-grid min-h-[78vh] flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary-darkred/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-primary-red/10 blur-3xl"
          />
          <motion.form
            onSubmit={handleSubmit}
            autoComplete="off"
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden bg-white rounded-2xl shadow-elevated p-6 sm:p-8 md:p-10 max-w-md w-full flex flex-col gap-5 border border-surface-border"
          >
            <div
              aria-hidden="true"
              className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary-darkred via-primary-red to-status-gold"
            />
            <div className="text-center flex flex-col gap-2 mb-2 pt-1">
              <span className="inline-flex items-center justify-center gap-1.5 self-center bg-gradient-to-r from-primary-darkred to-primary-red text-white text-xs font-semibold tracking-wider rounded-pill px-3.5 py-1 shadow-sm">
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
                name="admin_identifier"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Admin ID or Email"
                className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Password</span>
              <input
                type="password"
                name="admin_password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
            </label>

            {error && (
              <div className="text-sm text-primary-red bg-primary-lightred rounded-sm px-4 py-3 border border-primary-red/20">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
              {submitting ? "Verifying..." : "Access Admin Panel"}
            </Button>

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
