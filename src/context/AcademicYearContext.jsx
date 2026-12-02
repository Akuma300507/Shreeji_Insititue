import React, { createContext, useContext, useState, useEffect } from "react";
import { apiGet, apiPut, getAuthToken } from "../services/apiClient.js";

const AcademicYearContext = createContext(null);

export const DEFAULT_YEAR = String(new Date().getFullYear());
export const getInitialYears = () => {
  const current = new Date().getFullYear();
  const list = [];
  for (let i = -2; i <= 2; i++) {
    list.push(String(current + i));
  }
  return list;
};
export const INITIAL_YEARS = getInitialYears();
const STORAGE_KEY = "shreeji_academic_year";
const YEARS_STORAGE_KEY = "shreeji_available_years";

export function AcademicYearProvider({ children }) {
  const [availableYears, setAvailableYearsState] = useState(() => {
    try {
      const saved = localStorage.getItem(YEARS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_YEARS;
  });

  const [selectedYear, setSelectedYearState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved || DEFAULT_YEAR;
    } catch {
      return DEFAULT_YEAR;
    }
  });

  const setSelectedYear = (year) => {
    setSelectedYearState(year);
    try {
      localStorage.setItem(STORAGE_KEY, year);
      window.dispatchEvent(new Event("shreeji_academic_year_changed"));
      if (getAuthToken()) {
        apiPut("/academic-years", { availableYears, selectedYear: year }).catch(() => {});
      }
    } catch (e) {
      // ignore
    }
  };

  const addAcademicYear = (newYear) => {
    const clean = String(newYear || "").trim();
    if (!clean) return false;
    let updated = availableYears;
    if (!availableYears.includes(clean)) {
      updated = [...availableYears, clean].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      );
      setAvailableYearsState(updated);
      try {
        localStorage.setItem(YEARS_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event("shreeji_academic_years_updated"));
        if (getAuthToken()) {
          apiPut("/academic-years", { availableYears: updated, selectedYear: clean }).catch(() => {});
        }
      } catch (e) {
        // ignore
      }
    }
    setSelectedYear(clean);
    return true;
  };

  useEffect(() => {
    apiGet("/academic-years")
      .then((res) => {
        if (Array.isArray(res?.availableYears) && res.availableYears.length > 0) {
          setAvailableYearsState(res.availableYears);
          localStorage.setItem(YEARS_STORAGE_KEY, JSON.stringify(res.availableYears));
        }
        if (res?.selectedYear) {
          setSelectedYearState(res.selectedYear);
          localStorage.setItem(STORAGE_KEY, res.selectedYear);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleStorage = () => {
      try {
        const savedYear = localStorage.getItem(STORAGE_KEY);
        if (savedYear && savedYear !== selectedYear) {
          setSelectedYearState(savedYear);
        }
        const savedYearsList = localStorage.getItem(YEARS_STORAGE_KEY);
        if (savedYearsList) {
          const parsed = JSON.parse(savedYearsList);
          if (Array.isArray(parsed)) {
            setAvailableYearsState(parsed);
          }
        }
      } catch (e) {}
    };

    window.addEventListener("shreeji_academic_year_changed", handleStorage);
    window.addEventListener("shreeji_academic_years_updated", handleStorage);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("shreeji_academic_year_changed", handleStorage);
      window.removeEventListener("shreeji_academic_years_updated", handleStorage);
      window.removeEventListener("storage", handleStorage);
    };
  }, [selectedYear]);

  return (
    <AcademicYearContext.Provider
      value={{
        selectedYear,
        setSelectedYear,
        availableYears,
        addAcademicYear,
      }}
    >
      {children}
    </AcademicYearContext.Provider>
  );
}

export function useAcademicYear() {
  const context = useContext(AcademicYearContext);
  if (!context) {
    return {
      selectedYear: DEFAULT_YEAR,
      setSelectedYear: () => {},
      availableYears: INITIAL_YEARS,
      addAcademicYear: () => false,
    };
  }
  return context;
}
