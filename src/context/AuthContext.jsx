import React, { createContext, useContext, useEffect, useState } from "react";
import {
  seedIfEmpty,
  findUserByCredentials,
  getSession,
  setSession,
  clearSession,
  watchSession,
} from "../services/localDataService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { id, email, name }
  const [profile, setProfile] = useState(null); // { role, name } — same shape as user here
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    seedIfEmpty(); // sets up demo accounts + sample data on first run
    const existing = getSession();
    if (existing) {
      setUser(existing);
      setProfile(existing);
    }
    setLoading(false);

    const unsubSession = watchSession((nextSession) => {
      setUser(nextSession);
      setProfile(nextSession);
    });
    return () => unsubSession();
  }, []);

  const login = async (email, password) => {
    setError(null);
    const found = findUserByCredentials(email, password);
    if (!found) {
      setError("Incorrect ID/email or password.");
      return false;
    }
    const sessionUser = {
      id: found.id,
      email: found.email,
      name: found.name,
      role: found.role,
      institute: found.institute,
      ...(found.adminId ? { adminId: found.adminId } : {}),
      ...(found.staffId ? { staffId: found.staffId } : {}),
      ...(found.studentId ? { studentId: found.studentId } : {}),
      ...(found.rollNumber ? { rollNumber: found.rollNumber } : {}),
    };
    setSession(sessionUser);
    setUser(sessionUser);
    setProfile(sessionUser);
    return true;
  };

  const logout = () => {
    clearSession();
    setUser(null);
    setProfile(null);
  };

  const value = { user, profile, loading, error, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
