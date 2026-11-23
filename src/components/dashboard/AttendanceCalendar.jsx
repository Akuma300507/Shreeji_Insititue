import React, { useState } from "react";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pad(n) {
  return String(n).padStart(2, "0");
}

/**
 * records: array of { date: "YYYY-MM-DD", status: "present" | "absent" }
 *
 * Can be used either uncontrolled (its own prev/next arrows manage state),
 * or controlled by a parent — pass `month` (0-indexed), `year`, and
 * `onMonthChange(month, year)` to drive it from an external dropdown, e.g.
 * a "Jump to month" selector elsewhere on the page. The built-in arrows keep
 * working either way.
 */
export default function AttendanceCalendar({
  records = [],
  month: controlledMonth,
  year: controlledYear,
  onMonthChange,
}) {
  const today = new Date();
  const [internalMonth, setInternalMonth] = useState(today.getMonth());
  const [internalYear, setInternalYear] = useState(today.getFullYear());

  const isControlled = controlledMonth !== undefined && controlledYear !== undefined;
  const month = isControlled ? controlledMonth : internalMonth;
  const year = isControlled ? controlledYear : internalYear;

  const goTo = (newMonth, newYear) => {
    if (isControlled) {
      onMonthChange?.(newMonth, newYear);
    } else {
      setInternalMonth(newMonth);
      setInternalYear(newYear);
    }
  };

  const recordMap = {};
  records.forEach((r) => {
    recordMap[r.date] = r.status;
  });

  const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const goPrev = () => {
    if (month === 0) goTo(11, year - 1);
    else goTo(month - 1, year);
  };
  const goNext = () => {
    if (month === 11) goTo(0, year + 1);
    else goTo(month + 1, year);
  };

  return (
    <div className="bg-white rounded-lg shadow-card p-6">
      <div className="flex items-center justify-between mb-4">
        <button onClick={goPrev} className="text-text-muted hover:text-primary-red px-2">
          ←
        </button>
        <span className="font-heading font-semibold text-text-heading">
          {MONTH_NAMES[month]} {year}
        </span>
        <button onClick={goNext} className="text-text-muted hover:text-primary-red px-2">
          →
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-text-muted mb-2">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
          const status = recordMap[dateStr];
          const bg =
            status === "present" || status === "P"
              ? "bg-status-success text-white"
              : status === "absent" || status === "A"
              ? "bg-primary-red text-white"
              : "bg-surface-soft text-text-body";
          return (
            <div
              key={i}
              className={`aspect-square rounded-md flex items-center justify-center text-[13px] font-medium ${bg}`}
            >
              {day}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-4 text-xs text-text-muted">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-status-success inline-block" /> Present
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-primary-red inline-block" /> Absent
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-surface-soft border border-surface-border inline-block" />{" "}
          No record
        </span>
      </div>
    </div>
  );
}
