import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import StatCard from "../../components/dashboard/StatCard.jsx";
import {
  getStudentByUid,
  watchAnnouncements,
  watchTimetableForKeys,
  watchAttendanceForStudent,
  summarizeAttendance,
  announcementAppliesToStudent,
  getStudentCourses,
  WEEKDAYS,
} from "../../services/localDataService.js";
import { classBatchKey, getClassLabel } from "../../data/commerce.js";

export default function StudentDashboardHome() {
  const { user, profile } = useAuth();
  const [student, setStudent] = useState(null);
  const [allAnnouncements, setAllAnnouncements] = useState([]);
  const [todayClasses, setTodayClasses] = useState([]);
  const [attendancePct, setAttendancePct] = useState(0);

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    const unsub = watchAnnouncements(setAllAnnouncements);
    return unsub;
  }, []);

  const announcements = allAnnouncements.filter((a) => announcementAppliesToStudent(a, student));
  const coursesList = getStudentCourses(student);

  useEffect(() => {
    if (!student) return;
    const keys = [];
    if (student.courses && student.courses.length > 0) {
      student.courses.forEach((c) => {
        if (c.courseSlug) keys.push(c.courseSlug);
        if (c.batch) keys.push(classBatchKey(c.courseSlug, c.batch));
      });
    }
    if (student.batch) {
      if (!keys.includes(student.batch)) keys.push(student.batch);
      if (student.section) keys.push(classBatchKey(student.batch, student.section));
    }
    if (keys.length === 0) return;

    const unsub = watchTimetableForKeys(keys, (data) => {
      const todayName = WEEKDAYS[new Date().getDay() - 1] || WEEKDAYS[0];
      const classesForToday = (data.days?.[todayName] || [])
        .slice()
        .sort((a, b) => a.time.localeCompare(b.time));
      setTodayClasses(classesForToday);
    });
    return unsub;
  }, [student]);

  useEffect(() => {
    if (!student?.id) return;
    const unsub = watchAttendanceForStudent(student.id, (records) => {
      const now = new Date();
      const summary = summarizeAttendance(records, {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      });
      setAttendancePct(summary.percentage);
    });
    return unsub;
  }, [student]);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const isComputer = (profile?.institute || student?.institute) === "computer";

  const quickActions = [
    ...(isComputer
      ? [{ label: "My Course & Syllabus", to: "/student/course", icon: "🎓", desc: "View modules & duration" }]
      : []),
    { label: "Class Timetable", to: "/student/timetable", icon: "🗓️", desc: "Weekly schedule & timings" },
    { label: "Check Attendance", to: "/student/attendance", icon: "✅", desc: "Monthly attendance history" },
    { label: "Test Results & Marks", to: "/student/results", icon: "📊", desc: "Exam scorecards" },
    { label: "Study Files & Notes", to: "/student/files", icon: "📁", desc: "Lecture notes & PDFs" },
    { label: "Fees & Receipts", to: "/student/fees", icon: "💳", desc: "Due dates & payment status" },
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
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary-lightred text-primary-red">
              {greeting}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
              🆔 Roll No: #{student?.rollNumber || profile?.rollNumber || "Student"}
            </span>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                isComputer ? "bg-indigo-50 text-indigo-700" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isComputer ? "💻 Computer Education" : "💼 Commerce Institute"}
            </span>
          </div>

          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-slate-900 leading-tight">
            {profile?.name || student?.name || "Student Portal"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Welcome to your learning dashboard. Keep track of lectures, announcements, grades, and fee records.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/student/timetable"
            className="px-4 py-2.5 rounded-xl bg-primary-red text-white text-xs font-bold hover:bg-primary-darkred transition-colors shadow-xs"
          >
            Today's Schedule &rarr;
          </Link>
          <Link
            to="/student/profile"
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
          >
            My Profile
          </Link>
        </div>
      </motion.div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {student?.courses && student.courses.length > 1 ? (
          <StatCard
            icon="💻"
            label="Enrolled Courses"
            value={`${student.courses.length} Programs`}
            accent
          />
        ) : (
          <StatCard
            icon="🎯"
            label={isComputer ? "Active Course" : "Standard & Batch"}
            value={
              student?.batch
                ? `${getClassLabel(student.batch)}${student.section ? ` · ${student.section}` : ""}`
                : isComputer
                ? "Web Development"
                : "12th Commerce"
            }
            accent
          />
        )}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-2xl">✅</span>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {attendancePct >= 75 ? "Good Standing" : "Needs Attention"}
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold font-heading text-slate-900">{attendancePct}%</p>
            <p className="text-xs text-slate-500 mt-0.5">Attendance (This Month)</p>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                attendancePct >= 75 ? "bg-emerald-500" : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, attendancePct)}%` }}
            />
          </div>
        </div>

        <StatCard icon="📢" label="Active Announcements" value={announcements.length} />
      </div>

      {/* Quick Action Shortcuts */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span>⚡</span> Quick Shortcuts
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((act) => (
            <Link
              key={act.to}
              to={act.to}
              className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs hover:border-primary-red/40 hover:shadow-soft transition-all group flex flex-col justify-between gap-2"
            >
              <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-lg group-hover:scale-110 transition-transform">
                {act.icon}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 group-hover:text-primary-red transition-colors truncate">
                  {act.label}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{act.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* For computer students with multiple courses, show course timings cards */}
      {coursesList.length > 1 && (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-bold text-base text-slate-900">
                My Enrolled Courses &amp; Timings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Dual/multi-program schedule</p>
            </div>
            <span className="text-xs text-primary-red font-bold bg-primary-lightred px-3 py-1 rounded-full">
              Multi-Enrolled
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {coursesList.map((c, i) => (
              <div
                key={i}
                className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{c.courseName}</span>
                  <span className="text-[11px] text-slate-500 font-mono font-semibold">
                    Roll: #{student?.rollNumber || c.rollNumber}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-primary-red font-semibold">
                  <span>🕒 Batch Timing:</span>
                  <span className="text-slate-800">{c.timing || "Regular Slot"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Split Grid: Today's Schedule & Latest Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Today's Classes */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-heading font-bold text-base text-slate-900">Today's Lectures</h2>
              <p className="text-xs text-slate-500 mt-0.5">Scheduled periods for today</p>
            </div>
            <span className="text-xs text-slate-700 bg-slate-100 px-3 py-1 rounded-full font-bold">
              {new Date().toLocaleDateString("en-US", { weekday: "long" })}
            </span>
          </div>

          {todayClasses.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-xl">
              <span className="text-3xl block mb-2">🏖️</span>
              No scheduled classes for today. Relax or review study materials!
            </div>
          ) : (
            <div className="space-y-2.5">
              {todayClasses.map((c, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3 border border-slate-200/80"
                >
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900 text-xs sm:text-sm">{c.subject}</span>
                    <span className="text-[11px] text-slate-500">Interactive Lecture &amp; Lab</span>
                  </div>
                  <span className="bg-primary-lightred text-primary-red text-xs font-bold px-3 py-1 rounded-full">
                    {c.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Announcements */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-heading font-bold text-base text-slate-900">Campus Notices</h2>
              <p className="text-xs text-slate-500 mt-0.5">Official updates &amp; alerts</p>
            </div>
            <Link
              to="/student/announcements"
              className="text-xs font-bold text-primary-red hover:underline"
            >
              View All &rarr;
            </Link>
          </div>

          {announcements.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-xl">
              <span className="text-3xl block mb-2">📭</span>
              No announcements published yet.
            </div>
          ) : (
            <div className="space-y-3">
              {announcements.slice(0, 3).map((a, i) => (
                <div
                  key={i}
                  className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-primary-lightred text-primary-red">
                      {a.category || "Notice"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">{a.date}</span>
                  </div>
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">
                    {a.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {a.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
