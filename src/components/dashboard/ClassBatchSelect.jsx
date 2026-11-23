import React from "react";
import { getAllGroups, getGroupsForInstitute, getSectionsForClass } from "../../data/commerce.js";

// Two dependent dropdowns: pick a Class/Course, then a Batch (the
// sections/batches that exist within it). Used across the teacher portal —
// Students, Attendance, Marks, Timetable, Files, Announcements, Fees — for
// both the Commerce Institute (classes) and Computer Institute (courses).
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
  allOptionLabel, // e.g. "All Classes" or "All Courses" — defaults based on classLabel
  institute, // optional: "commerce" | "computer" — narrows the Class dropdown to just that institute's groups
  className = "",
}) {
  const hasClass = classValue && classValue !== "all";
  const sections = hasClass ? getSectionsForClass(students, classValue) : [];
  const groups = institute ? getGroupsForInstitute(institute) : getAllGroups();
  const allLabel =
    allOptionLabel ||
    (classLabel === "Course"
      ? "All Courses"
      : classLabel === "Class"
      ? "All Classes"
      : `All ${classLabel}es`);

  return (
    <div className={`flex gap-4 flex-wrap ${className}`}>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-text-heading">{classLabel}</span>
        <select
          value={classValue}
          onChange={(e) => {
            onClassChange(e.target.value);
            onBatchChange(allowAllBatches ? "all" : ""); // reset batch whenever class changes
          }}
          className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[180px] focus:outline-none focus:ring-2 focus:ring-primary-red/30"
        >
          {allowAllClasses ? (
            <option value="all">{allLabel}</option>
          ) : (
            <option value="">Select a {classLabel}...</option>
          )}
          {institute ? (
            groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))
          ) : (
            <>
              <optgroup label="Commerce Institute">
                {groups.filter((g) => g.institute === "commerce").map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Computer Institute">
                {groups.filter((g) => g.institute === "computer").map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </optgroup>
            </>
          )}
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
          {allowAllBatches ? (
            <option value="all">
              {hasClass ? `All ${batchLabel}es in this ${classLabel}` : `Select a ${classLabel.toLowerCase()} first`}
            </option>
          ) : (
            <>
              <option value="">
                {hasClass ? `Select a ${batchLabel.toLowerCase()}...` : `Select a ${classLabel.toLowerCase()} first`}
              </option>
              {hasClass && <option value="all">All {batchLabel}es</option>}
            </>
          )}
          {sections.map((s) => (
            <option key={s} value={s}>
              {s.startsWith("Morning") || s.startsWith("Afternoon") || s.startsWith("Evening") || s.startsWith("Batch")
                ? s
                : `${batchLabel} ${s}`}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
