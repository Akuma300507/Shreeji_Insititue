import React, { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import { getInstituteLabel } from "../../data/commerce.js";
import logo from "../../assets/logo.svg";

const studentNavBase = [
  { label: "Dashboard", to: "/student", icon: "🏠", end: true },
];
const studentNavCommon = [
  { label: "Timetable", to: "/student/timetable", icon: "🗓️" },
  { label: "Announcements", to: "/student/announcements", icon: "📢" },
  { label: "Test Results", to: "/student/results", icon: "📊" },
  { label: "Attendance", to: "/student/attendance", icon: "✅" },
  { label: "Notes & Files", to: "/student/files", icon: "📁" },
  { label: "Fees", to: "/student/fees", icon: "💳" },
  { label: "Profile", to: "/student/profile", icon: "👤" },
];
const studentNavCourse = { label: "My Course", to: "/student/course", icon: "🎓" };

const staffNav = [
  { label: "Dashboard", to: "/staff", icon: "🏠", end: true },
  { label: "Students", to: "/staff/students", icon: "🎓" },
  { label: "Attendance", to: "/staff/attendance", icon: "✅" },
  { label: "Marks", to: "/staff/marks", icon: "📊" },
  { label: "Timetable", to: "/staff/timetable", icon: "🗓️" },
  { label: "Announcements", to: "/staff/announcements", icon: "📢" },
  { label: "Files", to: "/staff/files", icon: "📁" },
  { label: "Fees", to: "/staff/fees", icon: "💳" },
  { label: "Activity Log", to: "/staff/activity", icon: "📝" },
];

export default function DashboardLayout({ role }) {
  const { profile, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  // "My Course" only makes sense for Computer Institute students; every other
  // nav item is shared across both institutes. Staff get one common nav too —
  // the pages inside adapt to the signed-in staff member's own institute.
  const nav =
    role === "staff"
      ? staffNav
      : profile?.institute === "computer"
      ? [...studentNavBase, studentNavCourse, ...studentNavCommon]
      : [...studentNavBase, ...studentNavCommon];

  const portalLabel =
    role === "staff"
      ? `Staff Portal — ${getInstituteLabel(profile?.institute)}`
      : `${getInstituteLabel(profile?.institute)} Portal`;

  return (
    <div className="min-h-screen flex bg-surface-soft">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-surface-border flex-shrink-0">
        <Link to="/" className="flex flex-col gap-2.5 px-6 py-6 border-b border-surface-border">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="Shreeji Institute" className="w-8 h-8 rounded-[9px]" />
            <span className="font-heading font-semibold text-text-heading">Shreeji Institute</span>
          </div>
          <span className="text-xs text-text-muted">{portalLabel}</span>
        </Link>
        <nav className="flex-1 flex flex-col gap-1 px-3 py-5">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary-lightred text-primary-red"
                    : "text-text-body hover:bg-surface-soft"
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-6 py-5 border-t border-surface-border flex flex-col gap-2">
          <span className="text-sm font-semibold text-text-heading truncate">
            {profile?.name || "User"}
          </span>
          <span className="text-xs text-text-muted capitalize">{role} account</span>
          <button
            onClick={logout}
            className="mt-2 text-sm font-medium text-primary-red hover:underline text-left"
          >
            Log Out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-surface-border flex items-center justify-between px-5 py-4">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo} alt="Shreeji Institute" className="w-7 h-7 rounded-[8px]" />
          <span className="font-heading font-semibold text-sm">Shreeji Institute</span>
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          className="text-2xl leading-none text-text-heading"
          aria-label="Open menu"
        >
          ☰
        </button>
      </div>

      {/* Mobile sidebar drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 left-0 bottom-0 w-72 bg-white z-50 flex flex-col lg:hidden"
            >
              <div className="flex items-center justify-between px-6 py-6 border-b border-surface-border">
                <span className="font-heading font-semibold">Menu</span>
                <button onClick={() => setMobileOpen(false)} className="text-xl">
                  ✕
                </button>
              </div>
              <nav className="flex-1 flex flex-col gap-1 px-3 py-5">
                {nav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium ${
                        isActive
                          ? "bg-primary-lightred text-primary-red"
                          : "text-text-body hover:bg-surface-soft"
                      }`
                    }
                  >
                    <span>{item.icon}</span>
                    {item.label}
                  </NavLink>
                ))}
                <button
                  onClick={logout}
                  className="mt-4 text-left px-4 py-2.5 text-sm font-medium text-primary-red"
                >
                  Log Out
                </button>
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 min-w-0 px-5 sm:px-8 lg:px-10 py-8 lg:py-10 pt-24 lg:pt-10">
        <Outlet />
      </main>
    </div>
  );
}
