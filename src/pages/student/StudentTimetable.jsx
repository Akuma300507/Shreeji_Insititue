import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, watchTimetableForKeys, WEEKDAYS } from "../../services/localDataService.js";
import { classBatchKey, getClassLabel } from "../../data/commerce.js";

export default function StudentTimetable() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [timetable, setTimetable] = useState({ days: {} });

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    if (!student?.batch) return;
    // Merge the whole-class schedule with anything scheduled just for this
    // student's specific batch.
    const keys = [student.batch, classBatchKey(student.batch, student.section)];
    return watchTimetableForKeys(keys, setTimetable);
  }, [student]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Weekly Timetable</h1>
        <p className="text-text-muted mt-1">
          {student?.batch
            ? `${getClassLabel(student.batch)}${student.section ? ` · Batch ${student.section}` : ""}`
            : "Loading your batch..."}
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left">
                <th className="px-5 py-3.5 font-semibold text-text-heading">Day</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Schedule</th>
              </tr>
            </thead>
            <tbody>
              {WEEKDAYS.map((day) => (
                <tr key={day} className="border-t border-surface-border">
                  <td className="px-5 py-4 font-medium text-text-heading align-top whitespace-nowrap">
                    {day}
                  </td>
                  <td className="px-5 py-4">
                    {(timetable.days?.[day] || []).length === 0 ? (
                      <span className="text-text-muted">No classes scheduled</span>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {timetable.days[day]
                          .slice()
                          .sort((a, b) => a.time.localeCompare(b.time))
                          .map((entry, i) => (
                            <span
                              key={i}
                              className="bg-primary-lightred text-primary-red rounded-pill px-3 py-1.5 text-xs font-medium"
                            >
                              {entry.time} — {entry.subject}
                            </span>
                          ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
