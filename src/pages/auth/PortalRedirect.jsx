import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

// Shown briefly right after login while we wait for the profile (role:
// student/staff) to load, then redirects to the right portal.
export default function PortalRedirect() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-text-muted">
        Loading your account...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center px-6 text-text-muted">
        We couldn't find a role for this account. Please contact the institute office.
      </div>
    );
  }

  if (profile.role === "admin") return <Navigate to="/admin" replace />;
  return <Navigate to={profile.role === "staff" ? "/staff" : "/student"} replace />;
}
