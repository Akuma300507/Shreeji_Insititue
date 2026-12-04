import React, { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import { getInstituteLabel } from "../../data/commerce.js";
import logo from "../../assets/logo.svg";

export default function DashboardLayout({ role }) {
  const { profile, logout } = useAuth();
  const location = useLocation();
  const { selectedYear, setSelectedYear, availableYears, addAcademicYear } = useAcademicYear();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isComputer = profile?.institute === "computer";
  const isAdmin = profile?.role === "admin";
  const instituteTitle = getInstituteLabel(profile?.institute);

  // Grouped Navigation for Students
  const studentNavSections = [
    {
      title: "ACADEMICS",
      items: [
        { label: "Dashboard", to: "/student", icon: "🏠", end: true },
        ...(isComputer ? [{ label: "My Course & Syllabus", to: "/student/course", icon: "🎓" }] : []),
        { label: "Class Timetable", to: "/student/timetable", icon: "🗓️" },
        { label: "My Attendance", to: "/student/attendance", icon: "✅" },
        { label: "Test Results & Marks", to: "/student/results", icon: "📊" },
      ],
    },
    {
      title: "LEARNING & CAMPUS",
      items: [
        { label: "Study Notes & Files", to: "/student/files", icon: "📁" },
        { label: "Notice Board", to: "/student/announcements", icon: "📢" },
      ],
    },
    {
      title: "ACCOUNT & BILLING",
      items: [
        { label: "Fees & Installments", to: "/student/fees", icon: "💳" },
        { label: "Student Profile", to: "/student/profile", icon: "👤" },
      ],
    },
  ];

  // Grouped Navigation for Staff
  const staffNavSections = [
    {
      title: "OVERVIEW & STAFF",
      items: [
        { label: "Dashboard Overview", to: "/staff", icon: "📊", end: true },
        ...(isAdmin ? [{ label: "Staff Members & Logins", to: "/staff/members", icon: "👨‍🏫" }] : []),
      ],
    },
    {
      title: "STUDENT ADMISSIONS",
      items: [
        { label: "Online Registrations", to: "/staff/registrations", icon: "📝" },
        { label: "Official Admissions", to: "/staff/admissions", icon: "📋" },
        { label: "Students Directory", to: "/staff/students", icon: "🎓" },
        { label: "Student Details", to: "/staff/student-details", icon: "👤" },
      ],
    },
    {
      title: "CLASSROOM & TEACHING",
      items: [
        { label: "Daily Attendance", to: "/staff/attendance", icon: "✅" },
        { label: "Marks & Results", to: "/staff/marks", icon: "📊" },
        { label: "Timetable Schedule", to: "/staff/timetable", icon: "🗓️" },
      ],
    },
    {
      title: "COMMUNICATION & LOGS",
      items: [
        { label: "Announcements", to: "/staff/announcements", icon: "📢" },
        { label: "Study Files & Notes", to: "/staff/files", icon: "📁" },
        { label: "Fees & Installments", to: "/staff/fees", icon: "💳" },
        { label: "Staff Activity Log", to: "/staff/activity", icon: "📜" },
        ...(isAdmin ? [{ label: "Website CMS Editor", to: "/admin", icon: "🌐" }] : []),
      ],
    },
  ];

  const sections = role === "staff" ? staffNavSections : studentNavSections;

  // Active page breadcrumb title
  const currentPath = location.pathname;
  let activeTitle = "Dashboard";
  for (const sec of sections) {
    for (const itm of sec.items) {
      if (itm.end ? currentPath === itm.to : currentPath.startsWith(itm.to)) {
        activeTitle = itm.label;
        break;
      }
    }
  }

  const userInitials = (profile?.name || "U")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-50/80 text-text-heading antialiased">
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-200/90 shadow-sm shrink-0 z-30">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-primary-red/10 border border-primary-red/20 flex items-center justify-center p-1.5 shadow-2xs group-hover:scale-105 transition-transform">
              <img src={logo} alt="Shreeji Institute" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-sm text-text-heading leading-tight group-hover:text-primary-red transition-colors">
                Shreeji Institute
              </span>
              <span className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                {isAdmin ? "Admin Console" : role === "staff" ? "Staff Operations" : "Student Portal"}
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Categories */}
        <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          {sections.map((sec, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                {sec.title}
              </p>
              {sec.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-primary-red text-white shadow-sm shadow-primary-red/20 font-bold"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/90"
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="text-sm shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </div>
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px]">
                    ›
                  </span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer User Card */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/60 m-3 rounded-2xl border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-red to-rose-500 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              {userInitials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {profile?.name || "User"}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate mt-0.5">
                <span className="capitalize font-medium">{role}</span>
                <span>•</span>
                <span className="text-primary-red font-semibold truncate">
                  {profile?.studentId || profile?.rollNumber || profile?.staffId || "Active"}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-white transition-colors shrink-0"
              title="Log Out of Portal"
            >
              🚪
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MAIN COLUMN ================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* ================= TOP HEADER BAR ================= */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4 shadow-2xs">
          {/* Left: Mobile trigger & Breadcrumbs */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Open sidebar"
            >
              <span className="text-xl leading-none">☰</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block text-xs font-medium text-slate-400">
                {role === "student" ? "Student" : "Staff"}
              </span>
              <span className="hidden sm:inline-block text-slate-300">/</span>
              <span className="text-sm font-bold text-slate-900 truncate">{activeTitle}</span>

              {/* Department Institute Badge */}
              <span
                className={`ml-2 hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border shadow-2xs ${
                  isComputer
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                <span>{isComputer ? "💻" : "💼"}</span>
                <span>{instituteTitle}</span>
              </span>
            </div>
          </div>

          {/* Right: Controls & Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Academic Session Pill for Staff */}
            {role === "staff" && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl shadow-2xs text-xs">
                <span className="text-slate-400 hidden md:inline">📅</span>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    if (e.target.value === "__add_new__") {
                      const entered = window.prompt("Enter new Academic Session (e.g. 2029 or 2029-2030):");
                      if (entered && entered.trim()) {
                        addAcademicYear(entered.trim());
                      }
                    } else {
                      setSelectedYear(e.target.value);
                    }
                  }}
                  className="bg-transparent font-semibold text-slate-800 text-xs outline-none cursor-pointer"
                >
                  <option value="all">All Sessions</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      Session {yr}
                    </option>
                  ))}
                  <option value="__add_new__">+ Add Year...</option>
                </select>
              </div>
            )}

            {/* Student ID / Roll Pill */}
            {role === "student" && (
              <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200/90 px-3 py-1 rounded-xl shadow-2xs text-xs font-semibold text-slate-700">
                <span className="text-slate-400">🆔</span>
                <span>Roll #{profile?.rollNumber || profile?.studentId || "Student"}</span>
              </div>
            )}

            {/* Public Website Shortcut */}
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-primary-red hover:border-primary-red/30 hover:bg-slate-50 transition-colors shadow-2xs"
              title="View Public Website"
            >
              <span>Site</span>
              <span className="text-[10px]">↗</span>
            </Link>

            {/* Sign Out Button */}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-colors shadow-2xs"
              title="Sign Out"
            >
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* ================= PAGE OUTLET ================= */}
        <main className="flex-1 overflow-y-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* ================= MOBILE SIDEBAR DRAWER ================= */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] bg-white z-50 flex flex-col shadow-2xl lg:hidden"
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src={logo} alt="Shreeji" className="w-8 h-8 rounded-lg" />
                  <div>
                    <p className="font-heading font-bold text-sm text-slate-900 leading-tight">
                      Shreeji Institute
                    </p>
                    <p className="text-[11px] text-text-muted capitalize">
                      {role} Portal • {instituteTitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 font-bold"
                >
                  ✕
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                {sections.map((sec, sIdx) => (
                  <div key={sIdx} className="space-y-1">
                    <p className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      {sec.title}
                    </p>
                    {sec.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                            isActive
                              ? "bg-primary-red text-white shadow-xs font-bold"
                              : "text-slate-600 hover:bg-slate-50"
                          }`
                        }
                      >
                        <span className="text-base">{item.icon}</span>
                        <span>{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                ))}
              </nav>

              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900 truncate">{profile?.name || "User"}</p>
                  <p className="text-[11px] text-primary-red font-semibold">
                    {profile?.studentId || profile?.staffId || "Active"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Log Out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
