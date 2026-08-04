import React, { useState } from "react";
import { Navigate, useNavigate, useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import Footer from "../../components/Footer.jsx";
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
    return <Navigate to={profile.role === "staff" ? "/staff" : "/student"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(email, password);
    setSubmitting(false);
    if (ok) navigate("/portal-redirect");
  };

  const demoStudent =
    institute.id === "computer"
      ? { email: "student@shreeji-computer.com", password: "student123" }
      : { email: "student@shreeji.com", password: "student123" };

  const fillDemo = () => {
    setEmail(demoStudent.email);
    setPassword(demoStudent.password);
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
                For {institute.name} students only.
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
                DEMO ACCOUNT (for preview)
              </span>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={fillDemo}
                  className="text-xs font-medium text-primary-red border border-primary-red rounded-pill px-3 py-1.5 hover:bg-primary-lightred"
                >
                  Fill Student Login
                </button>
              </div>
            </div>

            <p className="text-xs text-text-muted text-center leading-relaxed">
              Wrong portal?{" "}
              <Link to="/login" className="text-primary-red font-medium hover:underline">
                Choose a different institute
              </Link>
              . Staff member?{" "}
              <Link to="/staff/login" className="text-primary-red font-medium hover:underline">
                Sign in here
              </Link>
              .
            </p>
          </motion.form>
        </section>
        <Footer />
      </div>
    </PageTransition>
  );
}
