import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, watchFiles } from "../../services/localDataService.js";
import { classBatchKey, getClassLabel, fileAppliesToInstitute, getStudentInstitute } from "../../data/commerce.js";

function fileScopeLabel(batchKey) {
  if (!batchKey || batchKey === "general") return "General (All Batches)";
  const [classId, section] = batchKey.split("::");
  return section ? `${getClassLabel(classId)} · Batch ${section}` : `${getClassLabel(classId)} (whole class)`;
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function StudentFiles() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [allFiles, setAllFiles] = useState([]);
  const [filterType, setFilterType] = useState("all"); // "all" | "notes" | "assignment"
  const [selectedCourseSlug, setSelectedCourseSlug] = useState("all");

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => watchFiles(setAllFiles), []);

  const studentInst = getStudentInstitute(student);
  const hasMultipleCourses = student?.courses && student.courses.length > 1;

  const applicableKeys = useMemo(() => {
    const keys = new Set(["general"]);
    if (student?.batch) {
      keys.add(student.batch);
      if (student?.section) keys.add(classBatchKey(student.batch, student.section));
    }
    if (Array.isArray(student?.courses)) {
      student.courses.forEach((c) => {
        if (c.courseSlug) keys.add(c.courseSlug);
        if (c.batch) keys.add(classBatchKey(c.courseSlug, c.batch));
      });
    }
    return keys;
  }, [student]);

  const baseFiles = useMemo(() => {
    return allFiles.filter((f) => {
      if (!applicableKeys.has(f.batch)) return false;
      return fileAppliesToInstitute(f, studentInst);
    });
  }, [allFiles, applicableKeys, studentInst]);

  const displayedFiles = useMemo(() => {
    return baseFiles.filter((f) => {
      // 1. File Type filter ("notes" vs "assignment")
      const cat = f.fileType || "notes";
      if (filterType !== "all" && cat !== filterType) return false;

      // 2. Course filter
      if (selectedCourseSlug !== "all") {
        if (f.batch === "general") return true;
        const [classId] = (f.batch || "").split("::");
        if (classId !== selectedCourseSlug) return false;
      }
      return true;
    });
  }, [baseFiles, filterType, selectedCourseSlug]);

  const notesCount = baseFiles.filter((f) => (f.fileType || "notes") === "notes").length;
  const assignmentCount = baseFiles.filter((f) => f.fileType === "assignment").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Notes &amp; Study Files</h1>
          <p className="text-text-muted mt-1">Download class notes, practical assignments, and PDFs shared by teachers.</p>
        </div>

        {/* Notes vs Assignment Category Tabs */}
        <div className="flex items-center gap-1.5 bg-surface-soft p-1 rounded-md border border-surface-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilterType("all")}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-all ${
              filterType === "all"
                ? "bg-white text-text-heading shadow-xs"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            All Files ({baseFiles.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("notes")}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-all flex items-center gap-1.5 ${
              filterType === "notes"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>📚 Notes</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100/60 font-bold">
              {notesCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType("assignment")}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-all flex items-center gap-1.5 ${
              filterType === "assignment"
                ? "bg-white text-primary-red shadow-xs"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>📝 Assignments</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-red-100/60 font-bold">
              {assignmentCount}
            </span>
          </button>
        </div>
      </div>

      {/* Multi-Course Course Filter Selector */}
      {hasMultipleCourses && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <div className="font-semibold text-text-heading text-sm">
                Multi-Course Resources ({student.courses.length} Active Courses)
              </div>
              <div className="text-xs text-text-muted mt-0.5">
                Notes and assignments are organized by course. Filter to show files for a specific course or view all.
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

      {/* Files List */}
      {displayedFiles.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card p-12 text-center text-text-muted flex flex-col items-center justify-center gap-2">
          <span className="text-4xl">📂</span>
          <span className="font-semibold text-text-heading">No files found</span>
          <span className="text-xs">
            {filterType !== "all"
              ? `There are no ${filterType === "notes" ? "study notes" : "assignments"} uploaded for this course yet.`
              : "No study materials have been uploaded for your enrolled batch yet."}
          </span>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-card divide-y divide-surface-border overflow-hidden">
          {displayedFiles.map((f) => {
            const isAssignment = f.fileType === "assignment";
            return (
              <div
                key={f.id}
                className="flex items-center justify-between p-4 sm:px-6 hover:bg-surface-soft/40 transition-colors gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg flex-shrink-0 ${
                      isAssignment ? "bg-red-50 text-primary-red" : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {isAssignment ? "📝" : "📚"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-text-heading text-sm truncate">
                        {f.title}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          isAssignment
                            ? "bg-red-100/70 text-primary-red border border-red-200"
                            : "bg-emerald-100/70 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {isAssignment ? "Assignment" : "Notes"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-text-muted mt-1 flex-wrap">
                      <span>{fileScopeLabel(f.batch)}</span>
                      {f.size > 0 && <span>• {formatBytes(f.size)}</span>}
                      {f.uploadedAt && (
                        <span>
                          • {new Date(f.uploadedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <a
                  href={f.url}
                  download={f.title}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-sm bg-primary-red hover:bg-red-600 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 flex-shrink-0"
                >
                  <span>⬇</span>
                  <span>Download</span>
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
