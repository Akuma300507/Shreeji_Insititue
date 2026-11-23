import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getStudentByUid,
  watchAttendanceForStudent,
  summarizeAttendance,
} from "../../services/localDataService.js";
import ProgressCircle from "../../components/dashboard/ProgressCircle.jsx";
import ProgressBar from "../../components/dashboard/ProgressBar.jsx";
import AttendanceCalendar from "../../components/dashboard/AttendanceCalendar.jsx";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function StudentAttendance() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [records, setRecords] = useState([]);
  const [selectedCourseSlug, setSelectedCourseSlug] = useState("all");

  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    if (!student?.id) return;
    return watchAttendanceForStudent(student.id, setRecords);
  }, [student]);

  const hasMultipleCourses = student?.courses && student.courses.length > 1;

  // Build a "last 12 months" dropdown list (always includes the current month,
  // even if there are no records for it yet)
  const monthOptions = useMemo(() => {
    const opts = [];
    const cursor = new Date(today.getFullYear(), today.getMonth(), 1);
    for (let i = 0; i < 12; i++) {
      opts.push({ month: cursor.getMonth(), year: cursor.getFullYear() });
      cursor.setMonth(cursor.getMonth() - 1);
    }
    return opts;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredRecords = useMemo(() => {
    if (selectedCourseSlug === "all") return records;
    return records.filter((r) => r.courseSlug === selectedCourseSlug || !r.courseSlug);
  }, [records, selectedCourseSlug]);

  const monthly = summarizeAttendance(filteredRecords, {
    month: selectedMonth + 1,
    year: selectedYear,
  });
  const yearly = summarizeAttendance(filteredRecords, { year: selectedYear });

  const handleMonthSelect = (e) => {
    const [m, y] = e.target.value.split("-").map(Number);
    setSelectedMonth(m);
    setSelectedYear(y);
  };

  const getCourseAttendance = (courseSlug) => {
    const courseRecs = records.filter((r) => r.courseSlug === courseSlug);
    const mSum = summarizeAttendance(courseRecs, {
      month: selectedMonth + 1,
      year: selectedYear,
    });
    return mSum;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Attendance</h1>
          <p className="text-text-muted mt-1">Your presence record, month by month.</p>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-text-heading">Jump to Month</span>
          <select
            value={`${selectedMonth}-${selectedYear}`}
            onChange={handleMonthSelect}
            className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
          >
            {monthOptions.map(({ month, year }) => (
              <option key={`${month}-${year}`} value={`${month}-${year}`}>
                {MONTH_NAMES[month]} {year}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Multi-Course Course Filter Selector */}
      {hasMultipleCourses && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <div className="font-semibold text-text-heading text-sm">
                Enrolled in {student.courses.length} Active Courses
              </div>
              <div className="text-xs text-text-muted mt-0.5">
                Attendance is tracked separately for each course batch. Select a course to filter calendar & stats.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCourseSlug("all")}
              className={`text-xs font-semibold px-3 py-1.5 rounded-pill transition-colors ${
                selectedCourseSlug === "all"
                  ? "bg-brand-blue text-white"
                  : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
              }`}
            >
              All Courses
            </button>
            {student.courses.map((c) => (
              <button
                key={c.courseSlug}
                type="button"
                onClick={() => setSelectedCourseSlug(c.courseSlug)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-pill transition-colors ${
                  selectedCourseSlug === c.courseSlug
                    ? "bg-brand-blue text-white"
                    : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
                }`}
              >
                {c.courseName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Course Individual Breakdown Cards */}
      {hasMultipleCourses && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {student.courses.map((c) => {
            const cSum = getCourseAttendance(c.courseSlug);
            const isSelected = selectedCourseSlug === c.courseSlug;
            return (
              <div
                key={c.courseSlug}
                onClick={() => setSelectedCourseSlug(c.courseSlug)}
                className={`p-5 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-white border-brand-blue shadow-md ring-2 ring-brand-blue/20"
                    : "bg-white border-surface-border shadow-card hover:border-brand-blue/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-text-heading text-base">{c.courseName}</h3>
                    <p className="text-xs text-text-muted mt-0.5">🕒 {c.timing || "Scheduled batch"}</p>
                  </div>
                  <span
                    className={`font-heading font-bold text-lg px-2.5 py-0.5 rounded ${
                      cSum.percentage >= 75 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-primary-red"
                    }`}
                  >
                    {cSum.percentage}%
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
                  <span>
                    <strong className="text-status-success">{cSum.present}</strong> Present /{" "}
                    <strong className="text-primary-red">{cSum.absent}</strong> Absent
                  </span>
                  <span>{MONTH_NAMES[selectedMonth]} {selectedYear}</span>
                </div>

                <div className="w-full bg-surface-border/50 rounded-full h-2 mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      cSum.percentage >= 75 ? "bg-status-success" : "bg-primary-red"
                    }`}
                    style={{ width: `${cSum.percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-card p-6 flex flex-col items-center gap-4">
          <h2 className="font-heading font-semibold text-lg self-start">
            {MONTH_NAMES[selectedMonth]} {selectedYear}{" "}
            {selectedCourseSlug !== "all" && (
              <span className="text-xs font-normal text-text-muted ml-1">
                ({student?.courses?.find((c) => c.courseSlug === selectedCourseSlug)?.courseName || selectedCourseSlug})
              </span>
            )}
          </h2>
          <ProgressCircle percentage={monthly.percentage} />
          <div className="flex gap-6 text-sm">
            <span className="text-status-success font-medium">{monthly.present} Present</span>
            <span className="text-primary-red font-medium">{monthly.absent} Absent</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-card p-6 flex flex-col justify-center gap-6">
          <h2 className="font-heading font-semibold text-lg">Yearly Summary ({selectedYear})</h2>
          <ProgressBar
            percentage={yearly.percentage}
            label="Overall Attendance"
            sublabel={`${yearly.percentage}%`}
          />
          <div className="grid grid-cols-2 gap-4 mt-2">
            <div className="bg-surface-soft rounded-md p-4 text-center">
              <div className="font-heading font-bold text-2xl text-status-success">
                {yearly.present}
              </div>
              <div className="text-xs text-text-muted mt-1">Present Days</div>
            </div>
            <div className="bg-surface-soft rounded-md p-4 text-center">
              <div className="font-heading font-bold text-2xl text-primary-red">
                {yearly.absent}
              </div>
              <div className="text-xs text-text-muted mt-1">Absent Days</div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="font-heading font-semibold text-lg">Calendar View</h2>
          {selectedCourseSlug !== "all" && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-brand-blue border border-blue-200">
              Showing: {student?.courses?.find((c) => c.courseSlug === selectedCourseSlug)?.courseName}
            </span>
          )}
        </div>
        <AttendanceCalendar
          records={filteredRecords}
          month={selectedMonth}
          year={selectedYear}
          onMonthChange={(m, y) => {
            setSelectedMonth(m);
            setSelectedYear(y);
          }}
        />
      </div>
    </div>
  );
}
