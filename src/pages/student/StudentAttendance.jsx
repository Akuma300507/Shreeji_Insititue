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

  const monthly = summarizeAttendance(records, {
    month: selectedMonth + 1,
    year: selectedYear,
  });
  const yearly = summarizeAttendance(records, { year: selectedYear });

  const handleMonthSelect = (e) => {
    const [m, y] = e.target.value.split("-").map(Number);
    setSelectedMonth(m);
    setSelectedYear(y);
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-card p-6 flex flex-col items-center gap-4">
          <h2 className="font-heading font-semibold text-lg self-start">
            {MONTH_NAMES[selectedMonth]} {selectedYear}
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
        <h2 className="font-heading font-semibold text-lg mb-4">Calendar View</h2>
        <AttendanceCalendar
          records={records}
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
