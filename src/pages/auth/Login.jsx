import React, { useState } from "react";
import { Navigate, useNavigate, useParams, Link } from "react-router-dom";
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  return (
    <PageTransition>
      <div>
        <Navbar />
        <section className="relative overflow-hidden bg-surface-soft bg-dot-grid min-h-[78vh] flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary-red/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-status-gold/10 blur-3xl"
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
              <span className="inline-flex items-center justify-center gap-1.5 self-center bg-primary-lightred text-primary-red border border-primary-red/15 text-xs font-semibold tracking-wider rounded-pill px-3.5 py-1">
                {institute.icon} {institute.name.toUpperCase()} PORTAL
              </span>
              <h1 className="font-heading font-bold text-2xl text-text-heading">Student Sign In</h1>
              <p className="text-text-muted text-sm">
                For {institute.name} students. Sign in using your Student ID, Roll Number, or Email.
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">
                Student ID, Roll No or Email
              </span>
              <input
                type="text"
                name="student_identifier"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Student ID or Email"
                className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 font-medium"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Password</span>
              <input
                type="password"
                name="student_password"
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
              {submitting ? "Signing in..." : "Sign In"}
            </Button>

            <p className="text-xs text-text-muted text-center leading-relaxed pt-1">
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
