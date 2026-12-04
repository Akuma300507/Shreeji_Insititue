import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import {
  useSiteContent,
  resetSiteContent,
  saveSiteContent,
  saveSiteContentToServer,
} from "../../services/siteContentService.js";
import ImageInput from "../../components/admin/ImageInput.jsx";
import logo from "../../assets/logo.svg";

// Staff & Academic Operations Components
import StaffManagementView from "../../components/admin/StaffManagementView.jsx";
import StaffAttendanceView from "../../components/admin/StaffAttendanceView.jsx";
import CredentialsManagementView from "../../components/admin/CredentialsManagementView.jsx";
import TeacherDashboardHome from "../teacher/TeacherDashboardHome.jsx";
import TeacherRegistrations from "../teacher/TeacherRegistrations.jsx";
import TeacherAdmissions from "../teacher/TeacherAdmissions.jsx";
import TeacherStudents from "../teacher/TeacherStudents.jsx";
import TeacherStudentDetails from "../teacher/TeacherStudentDetails.jsx";
import TeacherAttendance from "../teacher/TeacherAttendance.jsx";
import TeacherMarks from "../teacher/TeacherMarks.jsx";
import TeacherTimetable from "../teacher/TeacherTimetable.jsx";
import TeacherAnnouncements from "../teacher/TeacherAnnouncements.jsx";
import TeacherFiles from "../teacher/TeacherFiles.jsx";
import TeacherFees from "../teacher/TeacherFees.jsx";
import StaffActivityLog from "../teacher/StaffActivityLog.jsx";
import AdminInquiries from "./AdminInquiries.jsx";
import { watchContactInquiries } from "../../services/localDataService.js";

const OPERATIONS_SECTIONS = [
  {
    title: "SECURITY & CREDENTIALS",
    tabs: [
      { id: "credentials", label: "IDs & Passwords", icon: "🔐" },
    ],
  },
  {
    title: "STAFF & ROSTER",
    tabs: [
      { id: "staff-members", label: "Staff Members & Logins", icon: "👨‍🏫" },
      { id: "staff-attendance", label: "Staff Attendance", icon: "📋" },
      { id: "staff-dashboard", label: "Staff Dashboard Overview", icon: "📊" },
    ],
  },
  {
    title: "STUDENT ADMISSIONS & INQUIRIES",
    tabs: [
      { id: "registrations", label: "Online Registrations", icon: "📝" },
      { id: "inquiries", label: "Website Inquiries", icon: "💬" },
      { id: "admissions", label: "Official Admissions", icon: "📋" },
      { id: "students", label: "Students Directory", icon: "🎓" },
      { id: "student-details", label: "Student Details & KYC", icon: "👤" },
    ],
  },
  {
    title: "CLASSROOM & ACADEMICS",
    tabs: [
      { id: "attendance", label: "Daily Attendance", icon: "✅" },
      { id: "marks", label: "Marks & Exam Results", icon: "📊" },
      { id: "timetable", label: "Timetable Schedule", icon: "🗓️" },
      { id: "files", label: "Notes & Study Files", icon: "📁" },
    ],
  },
  {
    title: "COMMUNICATION & LOGS",
    tabs: [
      { id: "announcements", label: "Announcements", icon: "📢" },
      { id: "fees", label: "Fees & Installments", icon: "💳" },
      { id: "activity", label: "Staff Activity Log", icon: "📜" },
    ],
  },
];

const CMS_SECTIONS = [
  {
    title: "PUBLIC WEBSITE PAGES",
    tabs: [
      { id: "home", label: "Home Page", icon: "🏠" },
      { id: "about", label: "About Page", icon: "📖" },
      { id: "commerce", label: "Commerce Classes", icon: "💼" },
      { id: "courses", label: "Computer Classes", icon: "💻" },
      { id: "gallery", label: "Campus Gallery", icon: "🖼️" },
      { id: "contact", label: "Contact Us Page", icon: "📞" },
      { id: "whatsapp", label: "WhatsApp Floating Bar", icon: "💬" },
    ],
  },
];

const CMS_TABS = CMS_SECTIONS[0].tabs;
const ALL_OPERATIONS_TABS = OPERATIONS_SECTIONS.flatMap((s) => s.tabs);

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { content } = useSiteContent();
  const { selectedYear, setSelectedYear, availableYears, addAcademicYear } = useAcademicYear();

  // Local draft state for editing CMS before saving
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(content)));
  const initialTab = searchParams.get("tab") || "staff-members";
  const [activeTab, setActiveTabState] = useState(initialTab);
  const isInitialCms = CMS_TABS.some((t) => t.id === initialTab);
  const [adminMode, setAdminMode] = useState(isInitialCms ? "cms" : "operations"); // "operations" | "cms"
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState(""); // "saving" | "saved" | "error"
  const [statusMessage, setStatusMessage] = useState("");
  const [unreadInquiriesCount, setUnreadInquiriesCount] = useState(0);

  useEffect(() => {
    if (CMS_TABS.some((t) => t.id === activeTab)) {
      setAdminMode("cms");
    } else {
      setAdminMode("operations");
    }
  }, [activeTab]);

  useEffect(() => {
    const unsub = watchContactInquiries((items) => {
      setUnreadInquiriesCount(items.filter((i) => i.status === "new").length);
    });
    return () => unsub();
  }, []);

  // Sync tab with URL search parameter
  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && t !== activeTab) {
      setActiveTabState(t);
    }
  }, [searchParams]);

  const setActiveTab = (tabId) => {
    setActiveTabState(tabId);
    setSearchParams({ tab: tabId });
    setMobileMenuOpen(false);
  };

  const isCmsTab = CMS_TABS.some((t) => t.id === activeTab);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const handleSaveAll = async () => {
    setSaveStatus("saving");
    try {
      const ok = await saveSiteContentToServer(draft);
      if (ok) {
        setSaveStatus("saved");
        setStatusMessage("All changes have been saved to MongoDB and applied to the live website!");
        setTimeout(() => {
          setSaveStatus("");
          setStatusMessage("");
        }, 4000);
      }
    } catch (err) {
      setSaveStatus("error");
      setStatusMessage("Failed to save changes to database: " + (err.message || "Please try again."));
    }
  };

  const handleResetDefaults = () => {
    if (
      window.confirm(
        "Are you sure you want to restore default content and images? All custom edits will be reverted."
      )
    ) {
      const restored = resetSiteContent();
      setDraft(JSON.parse(JSON.stringify(restored)));
      setSaveStatus("saved");
      setStatusMessage("Restored website content and images to original defaults!");
      setTimeout(() => {
        setSaveStatus("");
        setStatusMessage("");
      }, 4000);
    }
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(draft, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `shreeji_site_content_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        setDraft(parsed);
        saveSiteContent(parsed);
        setSaveStatus("saved");
        setStatusMessage("Backup imported and applied successfully!");
        setTimeout(() => {
          setSaveStatus("");
          setStatusMessage("");
        }, 4000);
      } catch {
        alert("Invalid JSON file provided.");
      }
    };
    reader.readAsText(file);
  };

  // Helper deep updater
  const updateDraft = (section, key, value) => {
    setDraft((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  const activeTabMeta =
    [...ALL_OPERATIONS_TABS, ...CMS_TABS].find((t) => t.id === activeTab) ||
    ALL_OPERATIONS_TABS[0];

  const switchAdminMode = (mode) => {
    setAdminMode(mode);
    if (mode === "operations" && CMS_TABS.some((t) => t.id === activeTab)) {
      setActiveTab("staff-members");
    } else if (mode === "cms" && !CMS_TABS.some((t) => t.id === activeTab)) {
      setActiveTab("home");
    }
  };

  const renderSidebarNav = (scrollableClassName = "max-h-[calc(100vh-180px)]") => (
    <>
      {/* Sidebar Mode Header */}
      <div className="p-3.5 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
          {adminMode === "operations" ? "🎓 Operations Menu" : "🌐 Website CMS Pages"}
        </span>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
          {adminMode === "operations" ? `${ALL_OPERATIONS_TABS.length} Tools` : `${CMS_TABS.length} Pages`}
        </span>
      </div>

      {/* Grouped Sidebar Navigation */}
      <nav className={`p-2 space-y-4 overflow-y-auto ${scrollableClassName}`}>
        {adminMode === "operations" ? (
          OPERATIONS_SECTIONS.map((sec, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                {sec.title}
              </p>
              {sec.tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                const badge =
                  tab.id === "inquiries" && unreadInquiriesCount > 0
                    ? `${unreadInquiriesCount} NEW`
                    : null;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      isActive
                        ? "bg-primary-red text-white shadow-xs font-bold"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="text-sm shrink-0">{tab.icon}</span>
                      <span className="truncate">{tab.label}</span>
                    </span>
                    {badge && (
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase tracking-wide shrink-0 ${
                          isActive ? "bg-white text-primary-red" : "bg-red-100 text-primary-red"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        ) : (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              WEBSITE CMS PAGES
            </p>
            {CMS_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                    isActive
                      ? "bg-primary-red text-white shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span className="text-sm shrink-0">{tab.icon}</span>
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {isActive && <span className="text-[11px]">›</span>}
                </button>
              );
            })}
          </div>
        )}
      </nav>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-100/90 flex flex-col font-body text-text-heading antialiased overflow-x-clip">
      {/* Top Header Navbar */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 border-b border-slate-800 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile Menu Trigger + Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 shrink-0 cursor-pointer"
              aria-label="Open admin navigation menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 p-1 border border-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <img src={logo} alt="Shreeji Institute" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-heading font-bold text-xs sm:text-sm text-white leading-tight truncate">
                  Shreeji Institute
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                  <span className="truncate">Admin Console</span>
                </span>
              </div>
            </Link>
          </div>

          {/* Primary View Switcher Pill (Desktop Header) */}
          <div className="hidden lg:inline-flex p-1 bg-slate-800/90 border border-slate-700/80 rounded-xl shadow-inner shrink-0">
            <button
              type="button"
              onClick={() => switchAdminMode("operations")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                adminMode === "operations"
                  ? "bg-primary-red text-white shadow-xs"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50"
              }`}
            >
              <span>🎓 Institute Operations</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  adminMode === "operations" ? "bg-white/20 text-white" : "bg-slate-700 text-slate-300"
                }`}
              >
                {ALL_OPERATIONS_TABS.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => switchAdminMode("cms")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                adminMode === "cms"
                  ? "bg-primary-red text-white shadow-xs"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50"
              }`}
            >
              <span>🌐 Website CMS</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  adminMode === "cms" ? "bg-white/20 text-white" : "bg-slate-700 text-slate-300"
                }`}
              >
                {CMS_TABS.length}
              </span>
            </button>
          </div>

          {/* Action Toolbar & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Academic Session Selector for Operations */}
            {adminMode === "operations" && (
              <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 px-2 sm:px-2.5 py-1 rounded-xl text-xs max-w-[118px] sm:max-w-none">
                <span className="text-slate-400 shrink-0">📅</span>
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
                  className="bg-transparent font-semibold text-slate-200 text-xs outline-none cursor-pointer truncate max-w-[85px] sm:max-w-none"
                  title="Filter records by Academic Year"
                >
                  <option value="all" className="text-slate-900">All Sessions</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr} className="text-slate-900">
                      {yr}
                    </option>
                  ))}
                  <option value="__add_new__" className="text-slate-900">+ Add Year...</option>
                </select>
              </div>
            )}

            {/* CMS Specific Action Controls */}
            {adminMode === "cms" && (
              <>
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="hidden md:inline-flex px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                  title="Download website JSON content backup"
                >
                  📥 Backup
                </button>

                <label className="hidden md:inline-flex px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer">
                  📤 Restore
                  <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-red-900/60 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                  title="Revert to initial seed website content"
                >
                  ↺ Reset
                </button>

                <button
                  type="button"
                  onClick={handleSaveAll}
                  className="px-2.5 sm:px-3.5 py-1 rounded-lg bg-primary-red hover:bg-primary-darkred text-xs font-bold text-white shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <span>💾</span>
                  <span className="hidden xs:inline sm:inline">Save</span>
                  <span className="hidden md:inline">All</span>
                </button>
              </>
            )}

            {/* Quick Admin ID & Password Shortcut */}
            <button
              type="button"
              onClick={() => {
                setAdminMode("operations");
                setActiveTab("credentials");
              }}
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                activeTab === "credentials"
                  ? "bg-primary-red text-white border-primary-red"
                  : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
              }`}
              title="Change Admin, Staff, or Student ID & Password"
            >
              <span>🔐</span>
              <span className="hidden xl:inline">IDs &amp; Passwords</span>
            </button>

            {/* Staff Portal Link */}
            <Link
              to="/staff"
              className="hidden lg:inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors"
              title="Open Staff Portal View"
            >
              <span>Staff View</span>
              <span className="text-[10px]">↗</span>
            </Link>

            {/* Live Site Link */}
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors"
              title="View Public Website"
            >
              <span>Site</span>
              <span className="text-[10px]">↗</span>
            </Link>

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="px-2.5 sm:px-3 py-1 rounded-lg bg-white/10 hover:bg-red-500/30 text-xs font-semibold text-white transition-colors border border-white/15 cursor-pointer"
            >
              Log Out
            </button>
          </div>
        </div>

        {/* Mobile Compact Mode Switcher Bar */}
        <div className="lg:hidden border-t border-slate-800/90 bg-slate-900/95 px-3 py-2">
          <div className="grid grid-cols-2 p-1 bg-slate-800/90 border border-slate-700/80 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => switchAdminMode("operations")}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                adminMode === "operations"
                  ? "bg-primary-red text-white shadow-xs"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <span>🎓 Operations</span>
              <span className="text-[10px] px-1.5 rounded-full bg-black/20">{ALL_OPERATIONS_TABS.length}</span>
            </button>
            <button
              type="button"
              onClick={() => switchAdminMode("cms")}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                adminMode === "cms"
                  ? "bg-primary-red text-white shadow-xs"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <span>🌐 Website CMS</span>
              <span className="text-[10px] px-1.5 rounded-full bg-black/20">{CMS_TABS.length}</span>
            </button>
          </div>
        </div>

        {/* Global Save Alert Banner */}
        {statusMessage && (
          <div
            className={`px-4 py-2 text-xs font-semibold text-center transition-all ${
              saveStatus === "saved" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
            }`}
          >
            {statusMessage}
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white/10 p-1 flex items-center justify-center shrink-0">
                    <img src={logo} alt="Shreeji Institute" className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-xs text-white truncate">Admin Console</p>
                    <p className="text-[10px] text-slate-400 truncate">Select tool or CMS page</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                  aria-label="Close admin navigation menu"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto flex flex-col">
                {renderSidebarNav("max-h-none flex-1")}
              </div>

              {/* Mobile Quick Utilities Footer */}
              <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-2 shrink-0">
                {adminMode === "cms" && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleExportJSON();
                        setMobileMenuOpen(false);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      📥 Backup
                    </button>
                    <label className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 text-center cursor-pointer">
                      📤 Restore
                      <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        handleResetDefaults();
                        setMobileMenuOpen(false);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-white border border-red-200 text-[11px] font-semibold text-red-700 cursor-pointer"
                    >
                      ↺ Reset
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/staff"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 text-center hover:bg-slate-100"
                  >
                    Staff View ↗
                  </Link>
                  <Link
                    to="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 text-center hover:bg-slate-100"
                  >
                    Public Site ↗
                  </Link>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Body */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row gap-4 lg:gap-6">
        {/* Desktop Navigation Sidebar Tabs */}
        <aside className="hidden lg:block lg:w-72 shrink-0">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden sticky top-20">
            {renderSidebarNav()}

            {/* Sidebar Footer Hint */}
            <div className="p-3 bg-slate-50 border-t border-slate-200/80 text-[11px] text-slate-500 leading-relaxed">
              💡 Complete administrative oversight over staff, courses, admissions, and website content.
            </div>
          </div>
        </aside>

        {/* Mobile Active Tool Header Strip */}
        <div className="lg:hidden flex items-center justify-between gap-2 bg-white border border-slate-200/90 rounded-2xl px-3.5 py-2.5 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base shrink-0">{activeTabMeta.icon}</span>
            <span className="text-xs font-bold text-slate-800 truncate">{activeTabMeta.label}</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 border border-slate-200 cursor-pointer"
          >
            All Tools ▾
          </button>
        </div>

        {/* Content / Editor Area */}
        <main className="flex-1 min-w-0 bg-white rounded-2xl shadow-xs border border-slate-200/90 p-3.5 sm:p-6 md:p-7 overflow-x-clip">
          {/* Staff & Academic Operations Components */}
          {activeTab === "credentials" && <CredentialsManagementView />}
          {activeTab === "staff-members" && <StaffManagementView />}
          {activeTab === "staff-attendance" && <StaffAttendanceView />}
          {activeTab === "staff-dashboard" && <TeacherDashboardHome />}
          {activeTab === "registrations" && <TeacherRegistrations />}
          {activeTab === "inquiries" && <AdminInquiries />}
          {activeTab === "admissions" && <TeacherAdmissions />}
          {activeTab === "students" && <TeacherStudents />}
          {activeTab === "student-details" && <TeacherStudentDetails />}
          {activeTab === "attendance" && <TeacherAttendance />}
          {activeTab === "marks" && <TeacherMarks />}
          {activeTab === "timetable" && <TeacherTimetable />}
          {activeTab === "announcements" && <TeacherAnnouncements />}
          {activeTab === "files" && <TeacherFiles />}
          {activeTab === "fees" && <TeacherFees />}
          {activeTab === "activity" && <StaffActivityLog />}

          {/* Website CMS Editors */}
          {activeTab === "home" && <HomeEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
          {activeTab === "about" && <AboutEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
          {activeTab === "commerce" && <CommerceEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
          {activeTab === "courses" && <CoursesEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
          {activeTab === "gallery" && <GalleryEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
          {activeTab === "contact" && <ContactEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
          {activeTab === "whatsapp" && <WhatsAppEditor draft={draft} setDraft={setDraft} updateDraft={updateDraft} />}
        </main>
      </div>
    </div>
  );
}

/* =========================================================================================
   1. HOME PAGE EDITOR
   ========================================================================================= */
function HomeEditor({ draft, setDraft, updateDraft }) {
  const home = draft.home || {};
  const hero = home.hero || {};

  const handleHeroChange = (key, val) => {
    updateDraft("home", "hero", { ...hero, [key]: val });
  };

  const handleStatChange = (index, fieldIdx, val) => {
    const updatedStats = [...(home.stats || [])];
    updatedStats[index] = [...updatedStats[index]];
    updatedStats[index][fieldIdx] = val;
    updateDraft("home", "stats", updatedStats);
  };

  const handleWhyChange = (index, fieldIdx, val) => {
    const updatedWhy = [...(home.whyItems || [])];
    updatedWhy[index] = [...updatedWhy[index]];
    updatedWhy[index][fieldIdx] = val;
    updateDraft("home", "whyItems", updatedWhy);
  };

  const handleTestimonialChange = (index, fieldIdx, val) => {
    const updated = [...(home.testimonials || [])];
    updated[index] = [...updated[index]];
    updated[index][fieldIdx] = val;
    updateDraft("home", "testimonials", updated);
  };

  const addTestimonial = () => {
    const updated = [
      ...(home.testimonials || []),
      ["Student Name", "Course Name Graduate", "Student feedback review message.", "https://picsum.photos/seed/new-t/200/200"],
    ];
    updateDraft("home", "testimonials", updated);
  };

  const removeTestimonial = (index) => {
    const updated = (home.testimonials || []).filter((_, i) => i !== index);
    updateDraft("home", "testimonials", updated);
  };

  const handleNewsChange = (index, fieldIdx, val) => {
    const updated = [...(home.news || [])];
    updated[index] = [...updated[index]];
    updated[index][fieldIdx] = val;
    updateDraft("home", "news", updated);
  };

  const addNews = () => {
    const newEntry = [
      "Announcement",
      "New Batch / Event Title",
      "Enrollment is open or event details here.",
      "",
    ];
    updateDraft("home", "news", [...(home.news || []), newEntry]);
  };

  const removeNews = (index) => {
    if (window.confirm("Are you sure you want to delete this news / announcement?")) {
      const updated = (home.news || []).filter((_, i) => i !== index);
      updateDraft("home", "news", updated);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">🏠 Home Page Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Edit hero headlines, badges, primary CTA buttons, statistics counters, testimonials, and home banners.
        </p>
      </div>

      {/* Hero Section */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Hero Section & Banner Image
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Hero Badge Text</span>
            <input
              type="text"
              value={hero.badge || ""}
              onChange={(e) => handleHeroChange("badge", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs focus:ring-2 focus:ring-primary-red/30 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Hero Main Title</span>
            <input
              type="text"
              value={hero.title || ""}
              onChange={(e) => handleHeroChange("title", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs focus:ring-2 focus:ring-primary-red/30 focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Hero Subtitle / Description</span>
          <textarea
            rows={2}
            value={hero.description || ""}
            onChange={(e) => handleHeroChange("description", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs focus:ring-2 focus:ring-primary-red/30 focus:outline-none"
          />
        </label>

        {/* Hero Image */}
        <div className="mt-2 pt-3 border-t border-surface-border">
          <ImageInput
            label="Hero Banner Image"
            value={hero.bannerImage || ""}
            onChange={(url) => handleHeroChange("bannerImage", url)}
            helperText="Upload or enter image URL for the main homepage hero banner"
          />
        </div>
      </div>

      {/* Stats Counters */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Homepage Statistics Counters
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(home.stats || []).map(([val, label], idx) => (
            <div key={idx} className="bg-white p-3 rounded border border-surface-border flex flex-col gap-2 min-w-0 overflow-hidden">
              <span className="text-[11px] font-semibold text-text-muted">Stat Card #{idx + 1}</span>
              <input
                type="text"
                value={val}
                onChange={(e) => handleStatChange(idx, 0, e.target.value)}
                placeholder="e.g. 12,000+"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-bold text-primary-red focus:outline-none focus:ring-1 focus:ring-primary-red"
              />
              <input
                type="text"
                value={label}
                onChange={(e) => handleStatChange(idx, 1, e.target.value)}
                placeholder="e.g. Students"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs text-text-heading focus:outline-none focus:ring-1 focus:ring-primary-red"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Why Choose Us */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Why Choose Us Features
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(home.whyItems || []).map(([title, desc], idx) => (
            <div key={idx} className="bg-white p-3 rounded border border-surface-border flex flex-col gap-2 min-w-0 overflow-hidden">
              <input
                type="text"
                value={title}
                onChange={(e) => handleWhyChange(idx, 0, e.target.value)}
                className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-semibold text-text-heading focus:outline-none"
              />
              <textarea
                rows={2}
                value={desc}
                onChange={(e) => handleWhyChange(idx, 1, e.target.value)}
                className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs text-text-body focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <h3 className="font-heading font-semibold text-sm text-text-heading">
            Student Testimonials
          </h3>
          <button
            type="button"
            onClick={addTestimonial}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 transition-colors shrink-0"
          >
            + Add Testimonial
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(home.testimonials || []).map(([name, role, quote, img], idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2.5 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-text-muted">#{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeTestimonial(idx)}
                  className="text-[11px] text-red-500 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => handleTestimonialChange(idx, 0, e.target.value)}
                placeholder="Student Name"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => handleTestimonialChange(idx, 1, e.target.value)}
                placeholder="Role / Course"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-muted"
              />
              <textarea
                rows={2}
                value={quote}
                onChange={(e) => handleTestimonialChange(idx, 2, e.target.value)}
                placeholder="Review quote..."
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body"
              />
              <ImageInput
                label="Student Photo"
                value={img || ""}
                onChange={(url) => handleTestimonialChange(idx, 3, url)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* News & Updates */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <div>
            <h3 className="font-heading font-semibold text-sm text-text-heading">
              Latest News & Announcements (Home Page)
            </h3>
            <span className="text-[11px] text-text-muted">
              Add or edit announcements shown on the homepage and in the "View All" notice board.
            </span>
          </div>
          <button
            type="button"
            onClick={addNews}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 transition-colors shrink-0"
          >
            + Add News / Announcement
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(home.news || []).map(([tag, title, desc, img], idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2 min-w-0 overflow-hidden shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-text-muted">News Item #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeNews(idx)}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={tag}
                onChange={(e) => handleNewsChange(idx, 0, e.target.value)}
                placeholder="Tag (e.g. New Batch)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-primary-red font-semibold"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => handleNewsChange(idx, 1, e.target.value)}
                placeholder="News Title"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold text-text-heading"
              />
              <textarea
                rows={2}
                value={desc}
                onChange={(e) => handleNewsChange(idx, 2, e.target.value)}
                placeholder="Description"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body"
              />
              <ImageInput
                label="Card Image"
                value={img || ""}
                onChange={(url) => handleNewsChange(idx, 3, url)}
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

/* =========================================================================================
   2. ABOUT PAGE EDITOR
   ========================================================================================= */
function AboutEditor({ draft, setDraft, updateDraft }) {
  const about = draft.about || {};
  const intro = about.intro || {};
  const director = about.director || {};

  const handleHeroChange = (key, val) => {
    updateDraft("about", key, val);
  };

  const handleIntroChange = (key, val) => {
    updateDraft("about", "intro", { ...intro, [key]: val });
  };

  const handleDirectorChange = (key, val) => {
    updateDraft("about", "director", { ...director, [key]: val });
  };

  const handleMilestoneChange = (index, fieldIdx, val) => {
    const updated = [...(about.milestones || [])];
    updated[index] = [...updated[index]];
    updated[index][fieldIdx] = val;
    updateDraft("about", "milestones", updated);
  };

  const addMilestone = () => {
    const updated = [
      ...(about.milestones || []),
      ["2027", "New Milestone Title", "Description of milestone achievement."],
    ];
    updateDraft("about", "milestones", updated);
  };

  const removeMilestone = (index) => {
    const updated = (about.milestones || []).filter((_, i) => i !== index);
    updateDraft("about", "milestones", updated);
  };

  const handleFacultyChange = (index, fieldIdx, val) => {
    const updated = [...(about.faculty || [])];
    updated[index] = [...updated[index]];
    updated[index][fieldIdx] = val;
    updateDraft("about", "faculty", updated);
  };

  const addFaculty = () => {
    const updated = [
      ...(about.faculty || []),
      ["Faculty Name", "Subject / Designation", "Experience / Credentials", "https://picsum.photos/seed/faculty-new/300/300"],
    ];
    updateDraft("about", "faculty", updated);
  };

  const removeFaculty = (index) => {
    const updated = (about.faculty || []).filter((_, i) => i !== index);
    updateDraft("about", "faculty", updated);
  };

  const handleAchievementChange = (index, fieldIdx, val) => {
    const updated = [...(about.achievements || [])];
    updated[index] = [...updated[index]];
    updated[index][fieldIdx] = val;
    updateDraft("about", "achievements", updated);
  };

  const addAchievement = () => {
    const updated = [
      ...(about.achievements || []),
      ["New Award or Milestone", "Award description or recognition details"],
    ];
    updateDraft("about", "achievements", updated);
  };

  const removeAchievement = (index) => {
    const updated = (about.achievements || []).filter((_, i) => i !== index);
    updateDraft("about", "achievements", updated);
  };

  const campusHighlights = Array.isArray(about.campusHighlights)
    ? about.campusHighlights
    : [
        { label: "Computer Lab", image: "" },
        { label: "Seminar Hall", image: "" },
        { label: "Library Corner", image: "" },
        { label: "Cafeteria", image: "" },
      ];

  const handleHighlightChange = (idx, field, val) => {
    const updated = [...campusHighlights];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("about", "campusHighlights", updated);
  };

  const addHighlight = () => {
    const newItem = {
      label: "New Campus Facility",
      image: `https://picsum.photos/seed/highlight-${Date.now()}/500/400`,
    };
    updateDraft("about", "campusHighlights", [...campusHighlights, newItem]);
  };

  const removeHighlight = (idx) => {
    if (window.confirm("Are you sure you want to delete this campus highlight?")) {
      const updated = campusHighlights.filter((_, i) => i !== idx);
      updateDraft("about", "campusHighlights", updated);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">📖 About Us Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Edit about introduction, director desk message, milestones timeline, faculty profiles, and photos.
        </p>
      </div>

      {/* Page Header */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Page Hero Header
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Badge Text</span>
            <input
              type="text"
              value={about.badge || ""}
              onChange={(e) => handleHeroChange("badge", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Page Title</span>
            <input
              type="text"
              value={about.title || ""}
              onChange={(e) => handleHeroChange("title", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Subtitle</span>
          <input
            type="text"
            value={about.subtitle || ""}
            onChange={(e) => handleHeroChange("subtitle", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
      </div>

      {/* Intro Section */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Campus Intro & Photo
        </h3>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Intro Heading</span>
          <input
            type="text"
            value={intro.heading || ""}
            onChange={(e) => handleIntroChange("heading", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Paragraph 1</span>
          <textarea
            rows={2}
            value={intro.p1 || ""}
            onChange={(e) => handleIntroChange("p1", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Paragraph 2</span>
          <textarea
            rows={2}
            value={intro.p2 || ""}
            onChange={(e) => handleIntroChange("p2", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
        <ImageInput
          label="Campus Intro Image"
          value={intro.image || ""}
          onChange={(url) => handleIntroChange("image", url)}
          helperText="Upload or enter URL for the main campus about intro photograph"
        />
      </div>

      {/* Director's Message */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Director's Desk & Portrait
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Director Name</span>
            <input
              type="text"
              value={director.name || ""}
              onChange={(e) => handleDirectorChange("name", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs font-semibold"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Director Role</span>
            <input
              type="text"
              value={director.role || ""}
              onChange={(e) => handleDirectorChange("role", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Director's Quote / Message</span>
          <textarea
            rows={3}
            value={director.quote || ""}
            onChange={(e) => handleDirectorChange("quote", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs italic"
          />
        </label>
        <ImageInput
          label="Director's Portrait Image"
          value={director.image || ""}
          onChange={(url) => handleDirectorChange("image", url)}
        />
      </div>

      {/* Milestones */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <h3 className="font-heading font-semibold text-sm text-text-heading">
            Milestones Timeline
          </h3>
          <button
            type="button"
            onClick={addMilestone}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600"
          >
            + Add Milestone
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {(about.milestones || []).map(([year, title, desc], idx) => (
            <div key={idx} className="bg-white p-3 rounded border border-surface-border flex flex-col sm:flex-row gap-3 items-start sm:items-center min-w-0">
              <input
                type="text"
                value={year}
                onChange={(e) => handleMilestoneChange(idx, 0, e.target.value)}
                placeholder="Year"
                className="w-full sm:w-24 shrink-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-bold text-primary-red"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => handleMilestoneChange(idx, 1, e.target.value)}
                placeholder="Title"
                className="w-full sm:w-48 shrink-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold text-text-heading"
              />
              <input
                type="text"
                value={desc}
                onChange={(e) => handleMilestoneChange(idx, 2, e.target.value)}
                placeholder="Description"
                className="w-full sm:flex-1 min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body"
              />
              <button
                type="button"
                onClick={() => removeMilestone(idx)}
                className="text-xs text-red-500 hover:underline shrink-0"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Key Faculty */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <h3 className="font-heading font-semibold text-sm text-text-heading">
            Key Faculty / Mentors
          </h3>
          <button
            type="button"
            onClick={addFaculty}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0"
          >
            + Add Faculty Member
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(about.faculty || []).map(([name, role, exp, img], idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2.5 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted">Faculty #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeFaculty(idx)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => handleFacultyChange(idx, 0, e.target.value)}
                placeholder="Name"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => handleFacultyChange(idx, 1, e.target.value)}
                placeholder="Role / Subject"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-heading"
              />
              <input
                type="text"
                value={exp}
                onChange={(e) => handleFacultyChange(idx, 2, e.target.value)}
                placeholder="Experience tag"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-muted"
              />
              <ImageInput
                label="Photo"
                value={img || ""}
                onChange={(url) => handleFacultyChange(idx, 3, url)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Achievements & Awards */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <h3 className="font-heading font-semibold text-sm text-text-heading">
            Achievements & Awards
          </h3>
          <button
            type="button"
            onClick={addAchievement}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0"
          >
            + Add Achievement
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(about.achievements || []).map(([title, desc], idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted">Award #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeAchievement(idx)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => handleAchievementChange(idx, 0, e.target.value)}
                placeholder="Title"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold"
              />
              <textarea
                rows={2}
                value={desc}
                onChange={(e) => handleAchievementChange(idx, 1, e.target.value)}
                placeholder="Description"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Campus Highlights */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <div>
            <h3 className="font-heading font-semibold text-sm text-text-heading">
              Campus Highlights
            </h3>
            <span className="text-[11px] text-text-muted">
              Edit the photo cards and labels shown under "Campus Highlights — A Space Designed To Inspire" on the About page.
            </span>
          </div>
          <button
            type="button"
            onClick={addHighlight}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0 transition-colors"
          >
            + Add Highlight
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {campusHighlights.map((item, idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2.5 min-w-0 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted">Facility #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeHighlight(idx)}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline"
                >
                  Delete
                </button>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-text-heading">Facility / Space Name</span>
                <input
                  type="text"
                  value={item.label || ""}
                  onChange={(e) => handleHighlightChange(idx, "label", e.target.value)}
                  placeholder="e.g. Computer Lab, Seminar Hall"
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold"
                />
              </label>
              <ImageInput
                label="Facility Photo"
                value={item.image || ""}
                onChange={(url) => handleHighlightChange(idx, "image", url)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================================
   3. COMMERCE CLASSES EDITOR
   ========================================================================================= */
function CommerceEditor({ draft, setDraft, updateDraft }) {
  const comm = draft.commerce || {};
  const hero = comm.hero || {};

  const handleHeroChange = (key, val) => {
    updateDraft("commerce", "hero", { ...hero, [key]: val });
  };

  const handleStatChange = (idx, field, val) => {
    const updated = [...(comm.stats || [])];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("commerce", "stats", updated);
  };

  const handleBatchChange = (batchIndex, key, val) => {
    const updated = [...(comm.batches || [])];
    updated[batchIndex] = { ...updated[batchIndex], [key]: val };
    updateDraft("commerce", "batches", updated);
  };

  const addBatch = () => {
    const newId = `commerce-batch-${Date.now().toString(36)}`;
    const newBatch = {
      id: newId,
      name: "New Commerce Class / Batch",
      tagline: "Special Board Preparation Batch",
      desc: "Focused coaching with daily tests, GSEB syllabus coverage, and dedicated faculty support.",
      subjects: ["Accounts", "Economics", "OCM", "Statistics", "English"],
      subjectsText: "Accounts, Economics, OCM, Statistics, English",
      timings: [
        "Morning: 7:00 AM – 9:00 AM",
        "Afternoon: 12:00 PM – 2:00 PM",
        "Evening: 5:00 PM – 7:00 PM",
      ],
      timingsText: "Morning: 7:00 AM – 9:00 AM\nAfternoon: 12:00 PM – 2:00 PM\nEvening: 5:00 PM – 7:00 PM",
      timing: "Morning: 7:00 AM – 9:00 AM | Afternoon: 12:00 PM – 2:00 PM | Evening: 5:00 PM – 7:00 PM",
    };
    updateDraft("commerce", "batches", [...(comm.batches || []), newBatch]);
  };

  const removeBatch = (idx) => {
    if (window.confirm("Are you sure you want to delete this commerce class/batch from the website?")) {
      const updated = (comm.batches || []).filter((_, i) => i !== idx);
      updateDraft("commerce", "batches", updated);
    }
  };

  const handleFacultyChange = (idx, field, val) => {
    const updated = [...(comm.faculty || [])];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("commerce", "faculty", updated);
  };

  const addFaculty = () => {
    const updated = [
      ...(comm.faculty || []),
      { name: "Faculty Name", subject: "Subject", tag: "Experience details", image: "https://picsum.photos/seed/comm-new/300/300" },
    ];
    updateDraft("commerce", "faculty", updated);
  };

  const removeFaculty = (idx) => {
    const updated = (comm.faculty || []).filter((_, i) => i !== idx);
    updateDraft("commerce", "faculty", updated);
  };

  const handleTopperChange = (idx, field, val) => {
    const updated = [...(comm.toppers || [])];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("commerce", "toppers", updated);
  };

  const addTopper = () => {
    const updated = [
      ...(comm.toppers || []),
      { name: "Student Name", percentage: "98.0%", batch: "12th Commerce, 2026", image: "https://picsum.photos/seed/topper-new/300/300" },
    ];
    updateDraft("commerce", "toppers", updated);
  };

  const removeTopper = (idx) => {
    const updated = (comm.toppers || []).filter((_, i) => i !== idx);
    updateDraft("commerce", "toppers", updated);
  };

  const whatsIncluded = comm.whatsIncluded || {
    badge: "WHAT'S INCLUDED",
    title: "Everything Needed for Board Success",
    items: [
      ["Weekly Unit Tests", "Regular testing to track progress against the syllabus."],
      ["GSEB Paper Practice", "Previous years' board papers solved and reviewed in class."],
      ["Study Notes Included", "Comprehensive subject-wise notes and worksheets."],
      ["Mock Board Exams", "Full-length mock exams with rank lists before finals."],
    ],
  };

  const handleWhatsIncludedMetaChange = (field, val) => {
    updateDraft("commerce", "whatsIncluded", {
      ...whatsIncluded,
      [field]: val,
    });
  };

  const handleWhatsIncludedItemChange = (idx, fieldIdx, val) => {
    const updatedItems = [...(whatsIncluded.items || [])];
    updatedItems[idx] = [...updatedItems[idx]];
    updatedItems[idx][fieldIdx] = val;
    updateDraft("commerce", "whatsIncluded", {
      ...whatsIncluded,
      items: updatedItems,
    });
  };

  const addWhatsIncludedItem = () => {
    const newItem = ["New Feature / Study Tool", "Description of how this supports GSEB board prep."];
    updateDraft("commerce", "whatsIncluded", {
      ...whatsIncluded,
      items: [...(whatsIncluded.items || []), newItem],
    });
  };

  const removeWhatsIncludedItem = (idx) => {
    if (window.confirm("Remove this item from What's Included?")) {
      const updatedItems = (whatsIncluded.items || []).filter((_, i) => i !== idx);
      updateDraft("commerce", "whatsIncluded", {
        ...whatsIncluded,
        items: updatedItems,
      });
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">💼 Commerce Classes Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Manage 11th and 12th GSEB batches, subjects, board result metrics, faculty profiles, and board toppers.
        </p>
      </div>

      {/* Hero */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Commerce Classes Hero
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Badge Text</span>
            <input
              type="text"
              value={hero.badge || ""}
              onChange={(e) => handleHeroChange("badge", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Main Title</span>
            <input
              type="text"
              value={hero.title || ""}
              onChange={(e) => handleHeroChange("title", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Subtitle</span>
          <textarea
            rows={2}
            value={hero.subtitle || ""}
            onChange={(e) => handleHeroChange("subtitle", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
      </div>

      {/* Result Stat Strip */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Board Results & Experience Strip
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(comm.stats || []).map((st, idx) => (
            <div key={idx} className="bg-white p-3 rounded border border-surface-border flex flex-col gap-2 min-w-0 overflow-hidden">
              <span className="text-[11px] font-semibold text-text-muted">Metric #{idx + 1}</span>
              <input
                type="text"
                value={st.value || ""}
                onChange={(e) => handleStatChange(idx, "value", e.target.value)}
                placeholder="Value (e.g. 98%)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-bold text-primary-red"
              />
              <input
                type="text"
                value={st.label || ""}
                onChange={(e) => handleStatChange(idx, "label", e.target.value)}
                placeholder="Label"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-heading"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Batches */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2 flex-wrap gap-2">
          <div>
            <h3 className="font-heading font-semibold text-sm text-text-heading">
              Commerce Classes &amp; Batches ({(comm.batches || []).length})
            </h3>
            <span className="text-[11px] text-text-muted">
              Add or remove standards/batches. Changes appear across the registration form, staff portal, and website.
            </span>
          </div>
          <button
            type="button"
            onClick={addBatch}
            className="text-xs bg-primary-red text-white px-3 py-1.5 rounded-sm font-semibold hover:bg-red-600 shrink-0 shadow-2xs cursor-pointer"
          >
            + Add New Class / Batch
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(comm.batches || []).map((b, idx) => (
            <div key={b.id || idx} className="bg-white p-4 rounded border border-surface-border flex flex-col gap-3 min-w-0 overflow-hidden shadow-2xs">
              <div className="flex items-center justify-between border-b border-surface-border pb-2 flex-wrap gap-2">
                <span className="font-heading font-bold text-sm text-primary-red">
                  {b.name || `Batch #${idx + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => removeBatch(idx)}
                  className="text-xs text-red-500 hover:text-red-700 font-semibold cursor-pointer"
                >
                  Delete Batch
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-muted">Class/Batch Slug ID (Unique)</span>
                  <input
                    type="text"
                    value={b.id || ""}
                    onChange={(e) => handleBatchChange(idx, "id", e.target.value)}
                    placeholder="e.g. 11th-commerce"
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-mono text-text-body"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-muted">Batch / Class Name</span>
                  <input
                    type="text"
                    value={b.name || ""}
                    onChange={(e) => handleBatchChange(idx, "name", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-medium"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-text-muted">Tagline</span>
                <input
                  type="text"
                  value={b.tagline || ""}
                  onChange={(e) => handleBatchChange(idx, "tagline", e.target.value)}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-text-muted">Description</span>
                <textarea
                  rows={2}
                  value={b.desc || ""}
                  onChange={(e) => handleBatchChange(idx, "desc", e.target.value)}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-text-muted">Subjects (comma-separated)</span>
                <input
                  type="text"
                  value={b.subjectsText || (Array.isArray(b.subjects) ? b.subjects.join(", ") : b.subjects || "")}
                  onChange={(e) => {
                    const text = e.target.value;
                    const arr = text.split(",").map((s) => s.trim()).filter(Boolean);
                    const updated = [...(comm.batches || [])];
                    updated[idx] = { ...updated[idx], subjects: arr, subjectsText: text };
                    updateDraft("commerce", "batches", updated);
                  }}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-text-muted">
                  Daily Batch Timings (1 per line — e.g. Morning, Afternoon, Evening)
                </span>
                <textarea
                  rows={3}
                  value={
                    b.timingsText !== undefined
                      ? b.timingsText
                      : Array.isArray(b.timings)
                      ? b.timings.join("\n")
                      : b.timing || ""
                  }
                  onChange={(e) => {
                    const text = e.target.value;
                    const arr = text.split("\n").map((s) => s.trim()).filter(Boolean);
                    const updated = [...(comm.batches || [])];
                    updated[idx] = {
                      ...updated[idx],
                      timings: arr,
                      timingsText: text,
                      timing: arr.join(" | "),
                    };
                    updateDraft("commerce", "batches", updated);
                  }}
                  placeholder={"Morning: 7:00 AM – 9:00 AM\nAfternoon: 12:00 PM – 2:00 PM\nEvening: 5:00 PM – 7:00 PM"}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-mono"
                />
                <span className="text-[10px] text-text-muted">
                  Add 3 or more batch timings in a day. Students will see all available daily slots.
                </span>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Board Toppers */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <h3 className="font-heading font-semibold text-sm text-text-heading">
            Board Exam Toppers Wall
          </h3>
          <button
            type="button"
            onClick={addTopper}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0"
          >
            + Add Topper
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(comm.toppers || []).map((t, idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2.5 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted">Topper #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeTopper(idx)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={t.name || ""}
                onChange={(e) => handleTopperChange(idx, "name", e.target.value)}
                placeholder="Student Name"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold"
              />
              <input
                type="text"
                value={t.percentage || ""}
                onChange={(e) => handleTopperChange(idx, "percentage", e.target.value)}
                placeholder="Percentage (e.g. 97.4%)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-primary-red font-bold"
              />
              <input
                type="text"
                value={t.batch || ""}
                onChange={(e) => handleTopperChange(idx, "batch", e.target.value)}
                placeholder="Batch (e.g. 12th Commerce, 2026)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-muted"
              />
              <ImageInput
                label="Student Photo"
                value={t.image || ""}
                onChange={(url) => handleTopperChange(idx, "image", url)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Commerce Faculty */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <h3 className="font-heading font-semibold text-sm text-text-heading">
            Commerce Faculty Team
          </h3>
          <button
            type="button"
            onClick={addFaculty}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0"
          >
            + Add Commerce Faculty
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(comm.faculty || []).map((f, idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2.5 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted">Faculty #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeFaculty(idx)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={f.name || ""}
                onChange={(e) => handleFacultyChange(idx, "name", e.target.value)}
                placeholder="Teacher Name"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold"
              />
              <input
                type="text"
                value={f.subject || ""}
                onChange={(e) => handleFacultyChange(idx, "subject", e.target.value)}
                placeholder="Subject"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-heading"
              />
              <input
                type="text"
                value={f.tag || ""}
                onChange={(e) => handleFacultyChange(idx, "tag", e.target.value)}
                placeholder="Experience / Credentials"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-muted"
              />
              <ImageInput
                label="Photo"
                value={f.image || ""}
                onChange={(url) => handleFacultyChange(idx, "image", url)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* What's Included (Board Success) */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <div>
            <h3 className="font-heading font-semibold text-sm text-text-heading">
              What's Included: Everything Needed for Board Success
            </h3>
            <span className="text-[11px] text-text-muted">
              Configure the headline and highlight cards shown in the dark red "What's Included" section of the Commerce page.
            </span>
          </div>
          <button
            type="button"
            onClick={addWhatsIncludedItem}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0 transition-colors"
          >
            + Add Included Item
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Section Badge</span>
            <input
              type="text"
              value={whatsIncluded.badge || ""}
              onChange={(e) => handleWhatsIncludedMetaChange("badge", e.target.value)}
              placeholder="e.g. WHAT'S INCLUDED"
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Section Main Heading</span>
            <input
              type="text"
              value={whatsIncluded.title || ""}
              onChange={(e) => handleWhatsIncludedMetaChange("title", e.target.value)}
              placeholder="e.g. Everything Needed for Board Success"
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs font-semibold"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-1">
          {(whatsIncluded.items || []).map(([title, desc], idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2 min-w-0 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted">Feature #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeWhatsIncludedItem(idx)}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => handleWhatsIncludedItemChange(idx, 0, e.target.value)}
                placeholder="Feature Title (e.g. Weekly Unit Tests)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold text-text-heading"
              />
              <textarea
                rows={2}
                value={desc}
                onChange={(e) => handleWhatsIncludedItemChange(idx, 1, e.target.value)}
                placeholder="Description of this feature"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body"
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

/* =========================================================================================
   4. COMPUTER CLASSES (COURSES) EDITOR
   ========================================================================================= */
function CoursesEditor({ draft, setDraft, updateDraft }) {
  const coursesSec = draft.courses || {};
  const hero = coursesSec.hero || {};
  const list = coursesSec.list || [];

  const handleHeroChange = (key, val) => {
    updateDraft("courses", "hero", { ...hero, [key]: val });
  };

  const handleCourseChange = (idx, field, val) => {
    const updated = [...list];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("courses", "list", updated);
  };

  const addCourse = () => {
    const newSlug = `new-course-${Date.now().toString(36)}`;
    const newCourse = {
      slug: newSlug,
      name: "New Computer Course",
      tagline: "Course Tagline",
      desc: "Short summary of the new course curriculum.",
      overview: "Comprehensive description and career outcomes for this computer course.",
      duration: "3 Months",
      rating: "4.8",
      timings: [
        "Morning: 8:00 AM – 10:00 AM",
        "Afternoon: 2:00 PM – 4:00 PM",
        "Evening: 6:00 PM – 8:00 PM",
      ],
      timingsText: "Morning: 8:00 AM – 10:00 AM\nAfternoon: 2:00 PM – 4:00 PM\nEvening: 6:00 PM – 8:00 PM",
      modules: ["Module 1: Fundamentals", "Module 2: Practical Training", "Module 3: Project Work"],
      modulesText: "Module 1: Fundamentals\nModule 2: Practical Training\nModule 3: Project Work",
      image: "https://picsum.photos/seed/course-new/600/400",
      bannerImage: "https://picsum.photos/seed/banner-new/900/600",
    };
    updateDraft("courses", "list", [...list, newCourse]);
  };

  const removeCourse = (idx) => {
    if (window.confirm("Are you sure you want to delete this course from the website?")) {
      const updated = list.filter((_, i) => i !== idx);
      updateDraft("courses", "list", updated);
    }
  };

  const benefits = Array.isArray(coursesSec.benefits)
    ? coursesSec.benefits
    : [
        "Live Mentor Sessions",
        "5+ Portfolio Projects",
        "Certificate on Completion",
        "Practical Lab Training",
        "Lifetime Community Access",
        "Resume & Interview Prep",
      ];

  const reviews = Array.isArray(coursesSec.reviews)
    ? coursesSec.reviews
    : [
        { name: "Karan Joshi", quote: "The curriculum is spot-on with what companies actually want. Landed an internship mid-course." },
        { name: "Simran Kaur", quote: "Instructors explain everything clearly and are always available for doubts after class." },
        { name: "Yash Trivedi", quote: "Building real projects instead of just watching videos made all the difference for me." },
      ];

  const handleBenefitChange = (idx, val) => {
    const updated = [...benefits];
    updated[idx] = val;
    updateDraft("courses", "benefits", updated);
  };

  const addBenefit = () => {
    updateDraft("courses", "benefits", [...benefits, "New Course Benefit / Highlight"]);
  };

  const removeBenefit = (idx) => {
    if (window.confirm("Are you sure you want to delete this course benefit?")) {
      const updated = benefits.filter((_, i) => i !== idx);
      updateDraft("courses", "benefits", updated);
    }
  };

  const handleReviewChange = (idx, field, val) => {
    const updated = [...reviews];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("courses", "reviews", updated);
  };

  const addReview = () => {
    const newRev = {
      name: "Student Name",
      quote: "Excellent practical hands-on teaching and lab facilities.",
    };
    updateDraft("courses", "reviews", [...reviews, newRev]);
  };

  const removeReview = (idx) => {
    if (window.confirm("Are you sure you want to delete this student review?")) {
      const updated = reviews.filter((_, i) => i !== idx);
      updateDraft("courses", "reviews", updated);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">💻 Computer Classes / Courses Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Add, edit, or delete computer courses. Update course titles, duration, syllabus modules, card images, and banner images.
        </p>
      </div>

      {/* Hero */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Courses Page Hero
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Badge Text</span>
            <input
              type="text"
              value={hero.badge || ""}
              onChange={(e) => handleHeroChange("badge", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Main Title</span>
            <input
              type="text"
              value={hero.title || ""}
              onChange={(e) => handleHeroChange("title", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Subtitle</span>
          <textarea
            rows={2}
            value={hero.subtitle || ""}
            onChange={(e) => handleHeroChange("subtitle", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
      </div>

      {/* Courses List */}
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <div>
            <h3 className="font-heading font-semibold text-base text-text-heading">
              All Available Courses ({list.length})
            </h3>
            <span className="text-xs text-text-muted">
              Each course appears in the course catalogue and has its own dedicated detail page.
            </span>
          </div>
          <button
            type="button"
            onClick={addCourse}
            className="px-3.5 py-1.5 rounded-sm bg-primary-red hover:bg-red-600 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            + Add New Course
          </button>
        </div>

        <div className="flex flex-col gap-6">
          {list.map((c, idx) => (
            <div
              key={c.slug || idx}
              className="p-5 rounded-md border border-surface-border bg-white shadow-sm flex flex-col gap-4 min-w-0 overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-surface-border pb-2.5 flex-wrap gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="w-6 h-6 rounded-full bg-primary-lightred text-primary-red text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-heading font-bold text-base text-text-heading truncate">
                    {c.name || "Untitled Course"}
                  </span>
                  <span className="text-[11px] text-text-muted font-mono truncate hidden sm:inline">
                    (/courses/{c.slug})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeCourse(idx)}
                  className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0"
                >
                  Delete Course
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">Course Name</span>
                  <input
                    type="text"
                    value={c.name || ""}
                    onChange={(e) => handleCourseChange(idx, "name", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-semibold"
                  />
                </label>
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">URL Slug</span>
                  <input
                    type="text"
                    value={c.slug || ""}
                    onChange={(e) => handleCourseChange(idx, "slug", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">Tagline</span>
                  <input
                    type="text"
                    value={c.tagline || ""}
                    onChange={(e) => handleCourseChange(idx, "tagline", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">Duration</span>
                  <input
                    type="text"
                    value={c.duration || ""}
                    onChange={(e) => handleCourseChange(idx, "duration", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">Rating</span>
                  <input
                    type="text"
                    value={c.rating || "4.8"}
                    onChange={(e) => handleCourseChange(idx, "rating", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">Short Description (Card)</span>
                  <textarea
                    rows={2}
                    value={c.desc || ""}
                    onChange={(e) => handleCourseChange(idx, "desc", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-text-muted">Detailed Overview (Course Page)</span>
                  <textarea
                    rows={2}
                    value={c.overview || ""}
                    onChange={(e) => handleCourseChange(idx, "overview", e.target.value)}
                    className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted">
                  Syllabus Modules (one module per line)
                </span>
                <textarea
                  rows={3}
                  value={
                    c.modulesText !== undefined
                      ? c.modulesText
                      : Array.isArray(c.modules)
                      ? c.modules.join("\n")
                      : c.modules || ""
                  }
                  onChange={(e) => {
                    const text = e.target.value;
                    const arr = text.split("\n").map((m) => m.trim()).filter(Boolean);
                    const updated = [...list];
                    updated[idx] = { ...updated[idx], modules: arr, modulesText: text };
                    updateDraft("courses", "list", updated);
                  }}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-mono"
                />
              </label>

              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-text-heading">
                  Daily Batch Timings (one timing per line)
                </span>
                <textarea
                  rows={3}
                  value={
                    c.timingsText !== undefined
                      ? c.timingsText
                      : Array.isArray(c.timings)
                      ? c.timings.join("\n")
                      : c.timing || ""
                  }
                  onChange={(e) => {
                    const text = e.target.value;
                    const arr = text.split("\n").map((t) => t.trim()).filter(Boolean);
                    const updated = [...list];
                    updated[idx] = {
                      ...updated[idx],
                      timings: arr,
                      timingsText: text,
                      timing: arr.join(" | "),
                    };
                    updateDraft("courses", "list", updated);
                  }}
                  placeholder={"Morning: 8:00 AM – 10:00 AM\nAfternoon: 2:00 PM – 4:00 PM\nEvening: 6:00 PM – 8:00 PM"}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-mono"
                />
                <span className="text-[10px] text-text-muted">
                  Configure 3 daily batch timings or add more slots as needed.
                </span>
              </label>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-surface-border">
                <ImageInput
                  label="Course Card Image"
                  value={c.image || ""}
                  onChange={(url) => handleCourseChange(idx, "image", url)}
                  helperText="Image displayed on the main courses grid card"
                />
                <ImageInput
                  label="Course Banner Image"
                  value={c.bannerImage || ""}
                  onChange={(url) => handleCourseChange(idx, "bannerImage", url)}
                  helperText="Image banner displayed on the individual course detail page"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Course Benefits */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <div>
            <h3 className="font-heading font-semibold text-sm text-text-heading">
              Course Benefits (Displayed on Course Detail Pages)
            </h3>
            <span className="text-[11px] text-text-muted">
              Key highlights shown on each individual computer course page under the "Benefits" section.
            </span>
          </div>
          <button
            type="button"
            onClick={addBenefit}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0 transition-colors"
          >
            + Add Benefit
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {benefits.map((benefit, idx) => (
            <div key={idx} className="bg-white p-3 rounded border border-surface-border flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-primary-red shrink-0" />
              <input
                type="text"
                value={benefit}
                onChange={(e) => handleBenefitChange(idx, e.target.value)}
                placeholder="Benefit title"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body font-medium"
              />
              <button
                type="button"
                onClick={() => removeBenefit(idx)}
                className="text-xs text-red-500 hover:text-red-700 hover:underline shrink-0 px-1"
                title="Delete"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Student Reviews */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2">
          <div>
            <h3 className="font-heading font-semibold text-sm text-text-heading">
              Student Reviews (Displayed on Course Detail Pages)
            </h3>
            <span className="text-[11px] text-text-muted">
              Testimonials with 5-star ratings shown across computer course detail pages.
            </span>
          </div>
          <button
            type="button"
            onClick={addReview}
            className="text-xs bg-primary-red text-white px-2.5 py-1 rounded-sm font-medium hover:bg-red-600 shrink-0 transition-colors"
          >
            + Add Review
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((r, idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2.5 min-w-0 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-status-gold">★★★★★</span>
                <button
                  type="button"
                  onClick={() => removeReview(idx)}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline"
                >
                  Delete
                </button>
              </div>
              <input
                type="text"
                value={r.name || ""}
                onChange={(e) => handleReviewChange(idx, "name", e.target.value)}
                placeholder="Student Name"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold text-text-heading"
              />
              <textarea
                rows={3}
                value={r.quote || ""}
                onChange={(e) => handleReviewChange(idx, "quote", e.target.value)}
                placeholder="Student review quote"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body"
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

/* =========================================================================================
   5. GALLERY EDITOR
   ========================================================================================= */
function GalleryEditor({ draft, setDraft, updateDraft }) {
  const gallery = draft.gallery || {};
  const items = gallery.items || [];
  const categories = gallery.categories || ["All", "Festivals", "Events", "Campus", "Workshops", "Awards"];

  const handleHeroChange = (key, val) => {
    updateDraft("gallery", "hero", { ...(gallery.hero || {}), [key]: val });
  };

  const handleItemChange = (idx, field, val) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [field]: val };
    updateDraft("gallery", "items", updated);
  };

  const addPhoto = () => {
    const newItem = {
      title: "New Photo Title",
      category: categories[1] || "Events",
      heightClass: "h-64",
      image: "https://picsum.photos/seed/gallery-new/500/600",
    };
    updateDraft("gallery", "items", [newItem, ...items]);
  };

  const removePhoto = (idx) => {
    if (window.confirm("Remove this photo from the gallery?")) {
      const updated = items.filter((_, i) => i !== idx);
      updateDraft("gallery", "items", updated);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">🖼️ Gallery Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Upload and organize institute photos, events, celebrations, workshops, and campus activities.
        </p>
      </div>

      {/* Hero */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Gallery Page Header
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Badge Text</span>
            <input
              type="text"
              value={gallery.hero?.badge || "GALLERY"}
              onChange={(e) => handleHeroChange("badge", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Main Title</span>
            <input
              type="text"
              value={gallery.hero?.title || "Moments From Campus Life"}
              onChange={(e) => handleHeroChange("title", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
        </div>
      </div>

      {/* Photos List */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-2.5">
          <h3 className="font-heading font-semibold text-base text-text-heading">
            Gallery Photos ({items.length})
          </h3>
          <button
            type="button"
            onClick={addPhoto}
            className="px-3.5 py-1.5 rounded-sm bg-primary-red hover:bg-red-600 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            + Add New Photo
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((it, idx) => (
            <div key={idx} className="bg-white p-4 rounded border border-surface-border shadow-sm flex flex-col gap-3 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted">Photo #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Delete
                </button>
              </div>

              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted">Caption / Title</span>
                <input
                  type="text"
                  value={it.title || ""}
                  onChange={(e) => handleItemChange(idx, "title", e.target.value)}
                  placeholder="Photo Title"
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-medium"
                />
              </label>

              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-text-muted">Category</span>
                <select
                  value={it.category || "Events"}
                  onChange={(e) => handleItemChange(idx, "category", e.target.value)}
                  className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs bg-white"
                >
                  {categories.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <ImageInput
                label="Photo File / URL"
                value={it.image || ""}
                onChange={(url) => handleItemChange(idx, "image", url)}
                helperText="Upload or enter image link"
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

/* =========================================================================================
   6. CONTACT PAGE EDITOR
   ========================================================================================= */
function ContactEditor({ draft, setDraft, updateDraft }) {
  const contact = draft.contact || {};
  const hero = contact.hero || {};
  const cards = contact.cards || [];

  const handleHeroChange = (key, val) => {
    updateDraft("contact", "hero", { ...hero, [key]: val });
  };

  const handleCardChange = (idx, fieldIdx, val) => {
    const updated = [...cards];
    updated[idx] = [...updated[idx]];
    updated[idx][fieldIdx] = val;
    updateDraft("contact", "cards", updated);
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">📞 Contact Page Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Manage physical campus address, telephone numbers, emails, office hours, and map preview.
        </p>
      </div>

      {/* Hero */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Contact Header
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Badge Text</span>
            <input
              type="text"
              value={hero.badge || ""}
              onChange={(e) => handleHeroChange("badge", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-text-heading">Main Title</span>
            <input
              type="text"
              value={hero.title || ""}
              onChange={(e) => handleHeroChange("title", e.target.value)}
              className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">Subtitle</span>
          <textarea
            rows={2}
            value={hero.subtitle || ""}
            onChange={(e) => handleHeroChange("subtitle", e.target.value)}
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>
      </div>

      {/* 4 Contact Cards */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Contact Cards (Address, Phone, Email, Hours)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cards.map(([title, lines], idx) => (
            <div key={idx} className="bg-white p-3.5 rounded border border-surface-border flex flex-col gap-2 min-w-0 overflow-hidden">
              <input
                type="text"
                value={title}
                onChange={(e) => handleCardChange(idx, 0, e.target.value)}
                placeholder="Card Title (e.g. Visit Us)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs font-semibold text-text-heading"
              />
              <textarea
                rows={2}
                value={lines}
                onChange={(e) => handleCardChange(idx, 1, e.target.value)}
                placeholder="Details (multiline supported)"
                className="w-full min-w-0 rounded-sm border border-surface-border px-2 py-1 text-xs text-text-body font-mono"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Map Preview */}
      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-4">
        <h3 className="font-heading font-semibold text-sm text-text-heading border-b border-surface-border pb-2">
          Location Map
        </h3>
        <ImageInput
          label="Map Preview Image"
          value={contact.mapPreview || ""}
          onChange={(url) => updateDraft("contact", "mapPreview", url)}
          helperText="Image preview of map or campus location displayed on contact page"
        />
      </div>
    </div>
  );
}

/* =========================================================================================
   7. WHATSAPP FLOAT BAR EDITOR
   ========================================================================================= */
function WhatsAppEditor({ draft, setDraft, updateDraft }) {
  const wa = draft.whatsapp || {};

  const handleFieldChange = (key, val) => {
    updateDraft("whatsapp", key, val);
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="font-heading font-bold text-xl text-text-heading">💬 WhatsApp Float Bar Management</h2>
        <p className="text-text-muted text-xs mt-1">
          Configure the floating WhatsApp contact button displayed in the corner of all public pages.
        </p>
      </div>

      <div className="p-5 rounded-md border border-surface-border bg-surface-soft/40 flex flex-col gap-5 max-w-xl w-full min-w-0">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={wa.enabled !== false}
            onChange={(e) => handleFieldChange("enabled", e.target.checked)}
            className="w-4 h-4 text-primary-red rounded focus:ring-primary-red"
          />
          <div>
            <span className="text-xs font-bold text-text-heading block">
              Enable Floating WhatsApp Button
            </span>
            <span className="text-[11px] text-text-muted">
              Toggle visibility of the floating WhatsApp button across the site
            </span>
          </div>
        </label>

        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">
            WhatsApp Phone Number (with Country Code)
          </span>
          <input
            type="text"
            value={wa.phone || ""}
            onChange={(e) => handleFieldChange("phone", e.target.value)}
            placeholder="e.g. 919876543210"
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs font-mono"
          />
          <span className="text-[11px] text-text-muted">
            Do not include '+' or spaces (e.g. 919876543210 for India +91).
          </span>
        </label>

        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">
            Pre-filled Message Text
          </span>
          <textarea
            rows={2}
            value={wa.defaultMessage || ""}
            onChange={(e) => handleFieldChange("defaultMessage", e.target.value)}
            placeholder="Hello! I would like to enquire about courses at Shreeji Institute."
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
          <span className="text-[11px] text-text-muted">
            This message will automatically open in the visitor's WhatsApp chat window.
          </span>
        </label>

        <label className="flex flex-col gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-text-heading">
            Button Tooltip / Accessibility Label
          </span>
          <input
            type="text"
            value={wa.tooltip || ""}
            onChange={(e) => handleFieldChange("tooltip", e.target.value)}
            placeholder="Chat on WhatsApp"
            className="w-full min-w-0 rounded-sm border border-surface-border px-3 py-2 text-xs"
          />
        </label>

        {/* Live Test Preview */}
        <div className="pt-4 border-t border-surface-border flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs text-text-muted">
            Preview Link:{" "}
            <a
              href={`https://wa.me/${wa.phone || "919876543210"}?text=${encodeURIComponent(
                wa.defaultMessage || ""
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 font-semibold underline break-all"
            >
              Test WhatsApp Link &rarr;
            </a>
          </div>
        </div>
      </div>

    </div>
  );
}
