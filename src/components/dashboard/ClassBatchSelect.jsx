import React from "react";
import { commerceBatches, getSectionsForClass } from "../../data/commerce.js";

// Two dependent dropdowns: pick a Class (11th / 12th Commerce), then a Batch
// (the sections/batches that exist within that class). Used across the
// teacher portal — Students, Attendance, Marks, Timetable, Files, and
// Announcements — so batch-wise filtering works the same way everywhere.
export default function ClassBatchSelect({
  students = [],
  classValue,
  batchValue,
  onClassChange,
  onBatchChange,
  allowAllClasses = true,
  allowAllBatches = true,
  classLabel = "Class",
  batchLabel = "Batch",
  className = "",
}) {
  const hasClass = classValue && classValue !== "all";
  const sections = hasClass ? getSectionsForClass(students, classValue) : [];

  return (
    <div className={`flex gap-4 flex-wrap ${className}`}>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-text-heading">{classLabel}</span>
        <select
          value={classValue}
          onChange={(e) => {
            onClassChange(e.target.value);
            onBatchChange("all"); // reset batch whenever class changes
          }}
          className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[180px] focus:outline-none focus:ring-2 focus:ring-primary-red/30"
        >
          {allowAllClasses && <option value="all">All Classes (11th &amp; 12th)</option>}
          {commerceBatches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-text-heading">{batchLabel}</span>
        <select
          value={batchValue}
          onChange={(e) => onBatchChange(e.target.value)}
          disabled={!hasClass}
          className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[170px] focus:outline-none focus:ring-2 focus:ring-primary-red/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {allowAllBatches && (
            <option value="all">{hasClass ? "All Batches in this Class" : "Select a class first"}</option>
          )}
          {sections.map((s) => (
            <option key={s} value={s}>
              Batch {s}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
