import React, { useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import Button from "../../components/Button.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

// One common sign-in for staff at either institute — which institute a staff
// member manages is a property of their account, not of which link they
// clicked, so unlike the student login there's no institute picker here.
export default function StaffLogin() {
  const { user, profile, loading, login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const fillDemo = (which) => {
    if (which === "commerce") {
      setEmail("staff@shreeji.com");
      setPassword("staff123");
    } else {
      setEmail("staff@shreeji-computer.com");
      setPassword("staff123");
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
                👩‍🏫 STAFF PORTAL
              </span>
              <h1 className="font-heading font-bold text-2xl text-text-heading">Staff Sign In</h1>
              <p className="text-text-muted text-sm">
                One login for staff at either institute — Commerce or Computer.
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">Staff ID or Email</span>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Staff ID (e.g. STF-2026-001) or Email"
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
              <div className="flex gap-2 justify-center flex-wrap">
                <button
                  type="button"
                  onClick={() => fillDemo("commerce")}
                  className="text-xs font-medium text-primary-red border border-primary-red rounded-pill px-3 py-1.5 hover:bg-primary-lightred"
                >
                  Fill Commerce Staff Login
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("computer")}
                  className="text-xs font-medium text-primary-red border border-primary-red rounded-pill px-3 py-1.5 hover:bg-primary-lightred"
                >
                  Fill Computer Staff Login
                </button>
              </div>
            </div>

            <p className="text-xs text-text-muted text-center leading-relaxed">
              Looking for the student portal?{" "}
              <Link to="/login" className="text-primary-red font-medium hover:underline">
                Sign in here
              </Link>
              .
            </p>
          </motion.form>
        </section>
      </div>
    </PageTransition>
  );
}
