import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import StatCard from "../../components/dashboard/StatCard.jsx";
import { watchAllStudents, watchAnnouncements, WEEKDAYS } from "../../services/localDataService.js";

export default function TeacherDashboardHome() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchAnnouncements(setAnnouncements), []);

  const todayName = WEEKDAYS[new Date().getDay() - 1] || WEEKDAYS[0];

  return (
    <div className="flex flex-col gap-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-heading font-bold text-2xl lg:text-3xl text-text-heading">
          Welcome back, {profile?.name || "Teacher"} 👋
        </h1>
        <p className="text-text-muted mt-1">Here's today's overview.</p>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎓" label="Total Students" value={students.length} accent />
        <StatCard icon="📅" label="Today" value={todayName} />
        <StatCard icon="📢" label="Announcements Live" value={announcements.length} />
        <StatCard icon="⏳" label="Pending Work" value="—" />
      </div>

      <div className="bg-white rounded-lg shadow-card p-6">
        <h2 className="font-heading font-semibold text-lg mb-4">Latest Announcement</h2>
        {announcements.length === 0 ? (
          <p className="text-text-muted text-sm">No announcements published yet.</p>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="inline-block self-start bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1">
              {announcements[0].category}
            </span>
            <h3 className="font-semibold text-text-heading mt-1">{announcements[0].title}</h3>
            <p className="text-sm text-text-body">{announcements[0].message}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-card p-6">
        <h2 className="font-heading font-semibold text-lg mb-4">Recently Added Students</h2>
        {students.length === 0 ? (
          <p className="text-text-muted text-sm">No students added yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {students.slice(0, 5).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between bg-surface-soft rounded-md px-4 py-3 text-sm"
              >
                <span className="font-medium text-text-heading">{s.name}</span>
                <span className="text-text-muted">
                  {s.class} · {s.batch}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
