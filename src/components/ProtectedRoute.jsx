import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * Wrap a route element with <ProtectedRoute role="student"> or role="staff">.
 * Redirects to /login if not signed in, or to the other portal if signed in
 * with the wrong role.
 */
export default function ProtectedRoute({ role, children }) {
  const { user, profile, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-text-muted">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={role === "admin" ? "/admin/login" : "/login"} replace />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center px-6 text-text-muted">
        No role found for this account. Please contact the institute office.
      </div>
    );
  }

  const isRoleAllowed =
    profile.role === role ||
    (Array.isArray(role) && role.includes(profile.role)) ||
    (profile.role === "admin" && (role === "staff" || (Array.isArray(role) && role.includes("staff"))));

  if (!isRoleAllowed) {
    // Only ever redirect into a portal we recognize — an unrecognized role
    // (e.g. stale data) must not bounce back into this same route and loop.
    if (profile.role === "admin") return <Navigate to="/admin" replace />;
    if (profile.role === "staff") return <Navigate to="/staff" replace />;
    if (profile.role === "student") return <Navigate to="/student" replace />;
    logout();
    return <Navigate to="/login" replace />;
  }

  return children;
}
