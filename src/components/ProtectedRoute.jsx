import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * Wrap a route element with <ProtectedRoute role="student"> or role="teacher".
 * Redirects to /login if not signed in, or to the other portal if signed in
 * with the wrong role.
 */
export default function ProtectedRoute({ role, children }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-text-muted">
        Loading...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center px-6 text-text-muted">
        No role found for this account. Please contact the institute office.
      </div>
    );
  }

  if (profile.role !== role) {
    return <Navigate to={profile.role === "teacher" ? "/teacher" : "/student"} replace />;
  }

  return children;
}
