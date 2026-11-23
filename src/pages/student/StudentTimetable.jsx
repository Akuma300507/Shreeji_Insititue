import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, watchTimetableForKeys, WEEKDAYS } from "../../services/localDataService.js";
import { classBatchKey, getClassLabel } from "../../data/commerce.js";

const courseColors = [
  { bg: "bg-blue-50", text: "text-brand-blue", border: "border-blue-200", badge: "bg-brand-blue text-white" },
  { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200", badge: "bg-purple-600 text-white" },
  { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", badge: "bg-emerald-600 text-white" },
  { bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200", badge: "bg-amber-600 text-white" },
];

export default function StudentTimetable() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [timetable, setTimetable] = useState({ days: {} });
  const [selectedCourseSlug, setSelectedCourseSlug] = useState("all");

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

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
    return watchTimetableForKeys(keys, setTimetable);
  }, [student]);

  const hasMultipleCourses = student?.courses && student.courses.length > 1;

  // Map each course slug to a visual color scheme
  const courseColorMap = useMemo(() => {
    const map = {};
    if (student?.courses) {
      student.courses.forEach((c, idx) => {
        map[c.courseSlug] = courseColors[idx % courseColors.length];
      });
    }
    return map;
  }, [student]);

  const filterDayEntries = (entries = []) => {
    if (selectedCourseSlug === "all") return entries;
    return entries.filter((e) => {
      if (!e.courseSlug) return true;
      const [classId] = e.courseSlug.split("::");
      return classId === selectedCourseSlug;
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Weekly Timetable</h1>
          <p className="text-text-muted mt-1">
            {hasMultipleCourses
              ? `Combined weekly schedule across all ${student.courses.length} enrolled courses.`
              : student?.batch
              ? `${getClassLabel(student.batch)}${student.section ? ` · Batch ${student.section}` : ""}`
              : "Loading your schedule..."}
          </p>
        </div>

        {/* Multi-Course Course Filter Selector */}
        {hasMultipleCourses && (
          <div className="flex items-center gap-1.5 bg-surface-soft p-1 rounded-md border border-surface-border self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCourseSlug("all")}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${
                selectedCourseSlug === "all"
                  ? "bg-white text-text-heading shadow-xs"
                  : "text-text-muted hover:text-text-heading"
              }`}
            >
              All Courses Schedule
            </button>
            {student.courses.map((c) => (
              <button
                key={c.courseSlug}
                type="button"
                onClick={() => setSelectedCourseSlug(c.courseSlug)}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${
                  selectedCourseSlug === c.courseSlug
                    ? "bg-brand-blue text-white shadow-xs"
                    : "text-text-muted hover:text-text-heading"
                }`}
              >
                {c.courseName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Enrolled Courses & Batch Schedule Cards */}
      {hasMultipleCourses && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {student.courses.map((c, idx) => {
            const scheme = courseColors[idx % courseColors.length];
            const isSelected = selectedCourseSlug === c.courseSlug;
            return (
              <div
                key={c.courseSlug}
                onClick={() => setSelectedCourseSlug(isSelected ? "all" : c.courseSlug)}
                className={`p-4 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? "bg-white border-brand-blue shadow-md ring-2 ring-brand-blue/20"
                    : "bg-white border-surface-border shadow-card hover:border-brand-blue/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm ${scheme.bg} ${scheme.text}`}
                  >
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-text-heading text-sm">{c.courseName}</h3>
                    <div className="text-xs text-text-muted mt-0.5">
                      🕒 Batch Timing: <strong className="text-text-heading">{c.timing}</strong>
                    </div>
                  </div>
                </div>
                {c.rollNumber && (
                  <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-surface-soft text-text-heading border border-surface-border">
                    #{c.rollNumber}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Weekly Schedule Table */}
      <div className="bg-white rounded-lg shadow-card overflow-hidden border border-surface-border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left border-b border-surface-border">
                <th className="px-5 py-3.5 font-semibold text-text-heading w-36">Day</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Classes &amp; Lab Sessions</th>
              </tr>
            </thead>
            <tbody>
              {WEEKDAYS.map((day) => {
                const rawEntries = timetable.days?.[day] || [];
                const dayEntries = filterDayEntries(rawEntries).slice().sort((a, b) => a.time.localeCompare(b.time));

                return (
                  <tr key={day} className="border-t border-surface-border hover:bg-surface-soft/20 transition-colors">
                    <td className="px-5 py-4 font-semibold text-text-heading align-top whitespace-nowrap">
                      {day}
                    </td>
                    <td className="px-5 py-4">
                      {dayEntries.length === 0 ? (
                        <span className="text-text-muted text-xs italic">No lectures or lab sessions scheduled</span>
                      ) : (
                        <div className="flex flex-wrap gap-2.5">
                          {dayEntries.map((entry, i) => {
                            const [baseCourse] = (entry.courseSlug || "").split("::");
                            const color = courseColorMap[baseCourse] || {
                              bg: "bg-primary-lightred",
                              text: "text-primary-red",
                              border: "border-primary-red/20",
                            };

                            return (
                              <div
                                key={i}
                                className={`rounded-lg px-3.5 py-2 border flex items-center gap-2.5 text-xs shadow-2xs ${color.bg} ${color.border}`}
                              >
                                <span className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] bg-white ${color.text} shadow-2xs`}>
                                  {entry.time}
                                </span>
                                <div className="flex flex-col">
                                  <span className="font-semibold text-text-heading">
                                    {entry.subject}
                                  </span>
                                  {entry.courseLabel && (
                                    <span className={`text-[10px] font-medium ${color.text}`}>
                                      {entry.courseLabel}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
