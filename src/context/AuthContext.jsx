import React, { createContext, useContext, useEffect, useState } from "react";
import {
  seedIfEmpty,
  findUserByCredentials,
  getSession,
  setSession,
  clearSession,
  watchSession,
  syncPortalFromBackend,
  clearPortalMemoryCache,
} from "../services/localDataService.js";
import { apiGet, apiPost, getAuthToken, setAuthToken, clearAuthToken } from "../services/apiClient.js";
import { refreshSiteContentFromServer } from "../services/siteContentService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    async function initAuth() {
      // Load public CMS content from MongoDB on boot
      refreshSiteContentFromServer().catch(() => {});

      const token = getAuthToken();
      if (token) {
        try {
          const { user: verifiedUser } = await apiGet("/auth/me");
          await syncPortalFromBackend();
          if (!active) return;
          setSession(verifiedUser);
          setUser(verifiedUser);
          setProfile(verifiedUser);
          setLoading(false);
          return;
        } catch (err) {
          console.warn("Session verification failed, clearing expired token:", err.message);
          clearAuthToken();
          clearSession();
          clearPortalMemoryCache();
        }
      }

      // If no backend token is present, check if any cached session exists locally
      if (typeof document === "undefined") {
        seedIfEmpty();
      }
      const existing = getSession();
      if (existing && !token) {
        // Without a JWT token, don't restore a stale local mock session in browser mode
        clearSession();
      }
      if (active) setLoading(false);
    }

    initAuth();

    const unsubSession = watchSession((nextSession) => {
      if (active) {
        setUser(nextSession);
        setProfile(nextSession);
      }
    });

    return () => {
      active = false;
      unsubSession();
    };
  }, []);

  const login = async (email, password) => {
    setError(null);
    try {
      const res = await apiPost("/auth/login", { identifier: email, password });
      if (!res?.token || !res?.user) {
        setError("Invalid login response from server.");
        return false;
      }
      setAuthToken(res.token);
      setSession(res.user);
      await syncPortalFromBackend();
      setUser(res.user);
      setProfile(res.user);
      return true;
    } catch (err) {
      // Offline Node test fallback only when running outside browser
      if (typeof document === "undefined") {
        const found = findUserByCredentials(email, password);
        if (found) {
          setSession(found);
          setUser(found);
          setProfile(found);
          return true;
        }
      }
      setError(err.message || "Incorrect ID/email or password.");
      return false;
    }
  };

  const logout = () => {
    clearAuthToken();
    clearSession();
    clearPortalMemoryCache();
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
