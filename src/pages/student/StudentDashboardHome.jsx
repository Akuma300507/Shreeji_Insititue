import React, { useEffect, useState } from "react";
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

  useEffect(() => {
    if (!student?.batch) return;
    const keys = [student.batch, classBatchKey(student.batch, student.section)];
    const unsub = watchTimetableForKeys(keys, (data) => {
      const todayName = WEEKDAYS[new Date().getDay() - 1] || WEEKDAYS[0];
      setTodayClasses(data.days?.[todayName] || []);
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

  return (
    <div className="flex flex-col gap-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-heading font-bold text-2xl lg:text-3xl text-text-heading">
          {greeting}, {profile?.name || student?.name || "Student"} 👋
        </h1>
        <p className="text-text-muted mt-1">
          Here's what's happening with your classes today.
        </p>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📚" label="Classes Today" value={todayClasses.length} accent />
        <StatCard icon="✅" label="Attendance (This Month)" value={`${attendancePct}%`} />
        <StatCard icon="📢" label="Announcements" value={announcements.length} />
        <StatCard
          icon="🎯"
          label="Class / Batch"
          value={
            student?.batch
              ? `${getClassLabel(student.batch)}${student.section ? ` · ${student.section}` : ""}`
              : "—"
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's classes */}
        <div className="bg-white rounded-lg shadow-card p-6">
          <h2 className="font-heading font-semibold text-lg mb-4">Today's Classes</h2>
          {todayClasses.length === 0 ? (
            <p className="text-text-muted text-sm">No classes scheduled for today.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {todayClasses.map((c, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-surface-soft rounded-md px-4 py-3"
                >
                  <span className="font-medium text-text-heading text-sm">{c.subject}</span>
                  <span className="text-text-muted text-sm">{c.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest announcement */}
        <div className="bg-white rounded-lg shadow-card p-6">
          <h2 className="font-heading font-semibold text-lg mb-4">Latest Announcement</h2>
          {announcements.length === 0 ? (
            <p className="text-text-muted text-sm">No announcements yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              <span className="inline-block self-start bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1">
                {announcements[0].category}
              </span>
              <h3 className="font-semibold text-text-heading">{announcements[0].title}</h3>
              <p className="text-sm text-text-body leading-relaxed">
                {announcements[0].message}
              </p>
              <span className="text-xs text-text-muted">{announcements[0].date}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
