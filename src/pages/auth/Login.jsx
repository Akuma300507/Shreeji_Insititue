import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import Footer from "../../components/Footer.jsx";
import Button from "../../components/Button.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Login() {
  const { user, profile, loading, login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already logged in — send to the right portal
  if (!loading && user && profile) {
    return <Navigate to={profile.role === "teacher" ? "/teacher" : "/student"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(email, password);
    setSubmitting(false);
    if (ok) navigate("/portal-redirect");
  };

  const fillDemo = (role) => {
    if (role === "student") {
      setEmail("student@shreeji.com");
      setPassword("student123");
    } else {
      setEmail("teacher@shreeji.com");
      setPassword("teacher123");
    }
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
                COMMERCE CLASSES PORTAL
              </span>
              <h1 className="font-heading font-bold text-2xl text-text-heading">Sign In</h1>
              <p className="text-text-muted text-sm">
                For 11th & 12th Commerce students and teachers only.
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
              <div className="text-sm text-primary-red bg-primary-lightred rounded-sm px-4 py-3">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </Button>

            <div className="bg-surface-soft rounded-md p-4 flex flex-col gap-2 text-center">
              <span className="text-xs font-semibold text-text-muted tracking-wide">
                DEMO ACCOUNTS (for preview)
              </span>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => fillDemo("student")}
                  className="text-xs font-medium text-primary-red border border-primary-red rounded-pill px-3 py-1.5 hover:bg-primary-lightred"
                >
                  Fill Student Login
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("teacher")}
                  className="text-xs font-medium text-primary-red border border-primary-red rounded-pill px-3 py-1.5 hover:bg-primary-lightred"
                >
                  Fill Teacher Login
                </button>
              </div>
            </div>

            <p className="text-xs text-text-muted text-center leading-relaxed">
              Enrolled in a Computer Course instead? This portal is only for Commerce
              Classes — no login is needed for computer courses. Visit the{" "}
              <a href="/courses" className="text-primary-red font-medium hover:underline">
                Courses page
              </a>{" "}
              directly.
            </p>
          </motion.form>
        </section>
        <Footer />
      </div>
    </PageTransition>
  );
}
