import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getStudentByUid,
  watchAnnouncements,
  announcementAppliesToStudent,
} from "../../services/localDataService.js";

const categoryColors = {
  Holiday: "bg-status-success/10 text-status-success",
  Exam: "bg-primary-lightred text-primary-red",
  Test: "bg-primary-lightred text-primary-red",
  Event: "bg-status-gold/10 text-status-gold",
  Circular: "bg-surface-soft text-text-body",
};

export default function StudentAnnouncements() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [allAnnouncements, setAllAnnouncements] = useState([]);

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => watchAnnouncements(setAllAnnouncements), []);

  // Only show announcements that are for everyone, or specifically targeted
  // at this student's class/batch.
  const announcements = allAnnouncements.filter((a) => announcementAppliesToStudent(a, student));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Announcements</h1>
        <p className="text-text-muted mt-1">
          Holiday notices, exam schedules, test info, events, and circulars.
        </p>
      </div>

      {announcements.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          No announcements yet.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {announcements.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span
                  className={`text-xs font-semibold rounded-pill px-3 py-1 ${
                    categoryColors[a.category] || "bg-surface-soft text-text-body"
                  }`}
                >
                  {a.category}
                </span>
                <span className="text-xs text-text-muted">{a.date}</span>
              </div>
              <h3 className="font-heading font-semibold text-lg text-text-heading">{a.title}</h3>
              <p className="text-sm text-text-body leading-relaxed">{a.message}</p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
