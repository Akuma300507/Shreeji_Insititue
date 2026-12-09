import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import StatCard from "../../components/dashboard/StatCard.jsx";
import {
  watchAllStudents,
  watchAnnouncements,
  watchActivityLog,
  getRecordAcademicYear,
  isAdminActivityEntry,
  WEEKDAYS,
} from "../../services/localDataService.js";
import {
  filterStudentsByInstitute,
  announcementAppliesToInstitute,
  getInstituteLabel,
} from "../../data/commerce.js";

export default function TeacherDashboardHome() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const [students, setStudents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchAnnouncements(setAnnouncements), []);
  useEffect(() => watchActivityLog(setActivity), []);

  const rawInstituteStudents = filterStudentsByInstitute(students, profile?.institute);
  const instituteStudents =
    selectedYear && selectedYear !== "all"
      ? rawInstituteStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear))
      : rawInstituteStudents;

  const instituteAnnouncements = announcements.filter((a) =>
    announcementAppliesToInstitute(a, profile?.institute)
  );

  const isAdminViewer = profile?.role === "admin";
  const visibleActivity = activity.filter((entry) => {
    if (!isAdminViewer) {
      if (isAdminActivityEntry(entry)) return false;
      if (profile?.institute && profile.institute !== "all") {
        if (entry.institute && entry.institute !== profile.institute) return false;
      }
    }
    return true;
  });

  const todayName = WEEKDAYS[new Date().getDay() - 1] || WEEKDAYS[0];
  const instituteTitle = getInstituteLabel(profile?.institute);
  const isComputer = profile?.institute === "computer";

  const staffActions = [
    {
      title: "Online Registrations",
      desc: "Review & admit applicants",
      icon: "📝",
      to: "/staff/registrations",
      accent: "from-rose-50 to-red-50 text-primary-red",
    },
    {
      title: "Daily Attendance",
      desc: "Mark batch presence",
      icon: "✅",
      to: "/staff/attendance",
      accent: "from-emerald-50 to-green-50 text-emerald-700",
    },
    {
      title: "Exam Marks Entry",
      desc: "Record test scores",
      icon: "📊",
      to: "/staff/marks",
      accent: "from-blue-50 to-indigo-50 text-blue-700",
    },
    {
      title: "Students Directory",
      desc: "Profiles, KYC & search",
      icon: "🎓",
      to: "/staff/students",
      accent: "from-purple-50 to-fuchsia-50 text-purple-700",
    },
    {
      title: "Post Announcement",
      desc: "Publish notice to students",
      icon: "📢",
      to: "/staff/announcements",
      accent: "from-amber-50 to-yellow-50 text-amber-700",
    },
    {
      title: "Fee Collection",
      desc: "Track installments & dues",
      icon: "💳",
      to: "/staff/fees",
      accent: "from-cyan-50 to-sky-50 text-cyan-700",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full border ${
                isComputer
                  ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              <span>{isComputer ? "💻 " : "💼 "}</span>
              {instituteTitle} Staff Console
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              📅 Session: {selectedYear === "all" ? "All Academic Sessions" : selectedYear}
            </span>
          </div>

          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-slate-900 leading-tight">
            Welcome back, {profile?.name || "Staff Member"} 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage attendance, exam grading, batch timetables, and student registrations for your institute.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/staff/attendance"
            className="px-4 py-2.5 rounded-xl bg-primary-red text-white text-xs font-bold hover:bg-primary-darkred transition-colors shadow-xs"
          >
            Take Attendance &rarr;
          </Link>
          <Link
            to="/staff/registrations"
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
          >
            Review Registrations
          </Link>
        </div>
      </motion.div>

      {/* Key Metric Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          icon="🎓"
          label={`Enrolled Students (${selectedYear === "all" ? "Total" : selectedYear})`}
          value={instituteStudents.length}
          accent
        />
        <StatCard icon="📅" label="Today's Timetable Day" value={todayName} />
        <StatCard icon="📢" label="Department Announcements" value={instituteAnnouncements.length} />
      </div>

      {/* Quick Action Operations Hub */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span>⚡</span> Quick Academic Operations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {staffActions.map((act) => (
            <Link
              key={act.to}
              to={act.to}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs hover:border-primary-red/40 hover:shadow-soft transition-all group flex items-start gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shrink-0">
                {act.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 group-hover:text-primary-red transition-colors truncate">
                  {act.title}
                </p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-1">{act.desc}</p>
                <span className="text-[11px] font-bold text-primary-red mt-2 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Open Tool &rarr;
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Split Grid: Recent Department Announcements & Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Department Announcements */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-heading font-bold text-base text-slate-900">
                Department Notice Board
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Live notices visible to students</p>
            </div>
            <Link
              to="/staff/announcements"
              className="text-xs font-bold text-primary-red hover:underline"
            >
              Manage &rarr;
            </Link>
          </div>

          {instituteAnnouncements.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-xl">
              <span className="text-3xl block mb-2">📢</span>
              No announcements published yet for this department.
            </div>
          ) : (
            <div className="space-y-3">
              {instituteAnnouncements.slice(0, 3).map((a, i) => (
                <div
                  key={i}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-primary-lightred text-primary-red">
                      {a.category || "Notice"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">{a.date}</span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 leading-snug">{a.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{a.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Staff Activity Log */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-heading font-bold text-base text-slate-900">Recent Activity</h2>
              <p className="text-xs text-slate-500 mt-0.5">Audit log of system actions</p>
            </div>
            <Link to="/staff/activity" className="text-xs font-bold text-primary-red hover:underline">
              View Log &rarr;
            </Link>
          </div>

          {visibleActivity.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-xl">
              <span className="text-3xl block mb-2">📜</span>
              No activity recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleActivity.slice(0, 4).map((item, i) => (
                <div
                  key={item.id || i}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-start gap-3"
                >
                  <span className="text-base shrink-0 mt-0.5">📌</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-800 leading-snug font-medium">
                      <span className="font-bold text-slate-900">{item.staffName || "Staff"}</span>{" "}
                      {item.message}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {item.createdAt || item.timestamp
                        ? new Date(item.createdAt || item.timestamp).toLocaleString()
                        : "Recently"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
