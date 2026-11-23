import React, { useEffect, useMemo, useState } from "react";
import {
  watchAllStudents,
  setAttendance,
  watchAllAttendance,
  logActivity,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import {
  getClassLabel,
  filterByClassBatch,
  filterStudentsByInstitute,
} from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import Button from "../../components/Button.jsx";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function TeacherAttendance() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const [students, setStudents] = useState([]);
  const [allAttendance, setAllAttendance] = useState([]);
  const [date, setDate] = useState(today());
  const [statusMap, setStatusMap] = useState({}); // studentId -> "P" | "A"
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [activeClass, setActiveClass] = useState(""); // initially empty: user must choose course/class
  const [activeBatch, setActiveBatch] = useState(""); // initially empty: user must choose batch
  const [search, setSearch] = useState("");

  const isComputer = profile?.institute === "computer";
  const classTerm = isComputer ? "Course" : "Class";
  const batchTerm = "Batch";

  useEffect(() => {
    const unsubStudents = watchAllStudents(setStudents);
    const unsubAttendance = watchAllAttendance(setAllAttendance);
    return () => {
      unsubStudents();
      unsubAttendance();
    };
  }, []);

  const staffStudents = useMemo(() => {
    const instStudents = filterStudentsByInstitute(students, profile?.institute);
    if (selectedYear && selectedYear !== "all") {
      return instStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear));
    }
    return instStudents;
  }, [students, profile?.institute, selectedYear]);

  const hasSelection = Boolean(activeClass && activeBatch);

  const filteredStudents = useMemo(() => {
    if (!hasSelection) return [];
    const byClassBatch = filterByClassBatch(staffStudents, activeClass, activeBatch);
    return byClassBatch.filter((s) =>
      `${s.name} ${s.rollNumber || ""}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [staffStudents, activeClass, activeBatch, search, hasSelection]);

  // When date, class, batch, or attendance records change, pre-populate statusMap:
  // If a student already has a record on this date, use it ("P" or "A").
  // Otherwise, DEFAULT TO "P" (Present) for all students!
  useEffect(() => {
    if (!hasSelection || filteredStudents.length === 0) return;

    const recordsOnDate = allAttendance.filter((a) => {
      if (a.date !== date) return false;
      if (activeClass && a.courseSlug) {
        return a.courseSlug === activeClass;
      }
      return true;
    });
    const existingMap = {};
    recordsOnDate.forEach((r) => {
      existingMap[r.studentId] = r.status === "absent" || r.status === "A" ? "A" : "P";
    });

    setStatusMap((prev) => {
      const next = {};
      filteredStudents.forEach((s) => {
        if (existingMap[s.id] !== undefined) {
          next[s.id] = existingMap[s.id];
        } else if (prev[s.id] !== undefined) {
          next[s.id] = prev[s.id] === "absent" || prev[s.id] === "A" ? "A" : "P";
        } else {
          // Default all to "P" (Present)
          next[s.id] = "P";
        }
      });
      return next;
    });
  }, [date, activeClass, activeBatch, allAttendance, filteredStudents, hasSelection]);

  const setStatus = (studentId, status) => {
    setStatusMap((prev) => ({ ...prev, [studentId]: status }));
    setSaveMessage("");
  };

  const markAll = (status) => {
    setStatusMap((prev) => {
      const next = { ...prev };
      filteredStudents.forEach((s) => {
        next[s.id] = status;
      });
      return next;
    });
    setSaveMessage("");
  };

  const presentCount = filteredStudents.filter(
    (s) => statusMap[s.id] === "P" || statusMap[s.id] === "present"
  ).length;
  const absentCount = filteredStudents.filter(
    (s) => statusMap[s.id] === "A" || statusMap[s.id] === "absent"
  ).length;

  const handleSaveAll = async () => {
    if (filteredStudents.length === 0) {
      alert("No students to save attendance for.");
      return;
    }
    setSaving(true);
    setSaveMessage("");
    try {
      // Save attendance for every student in the filtered list (defaults to "P" if not set)
      const promises = filteredStudents.map((s) => {
        const val = statusMap[s.id] || "P";
        return setAttendance(s.id, date, val, activeClass);
      });

      await Promise.all(promises);

      const count = filteredStudents.length;
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `marked attendance (${presentCount} P / ${absentCount} A) for ${count} student(s) in ${getClassLabel(
          activeClass
        )} (${activeBatch}) on ${date}`,
      });

      setSaveMessage(
        `Attendance successfully saved for ${count} student(s) on ${date}: ${presentCount} Present (P), ${absentCount} Absent (A).`
      );
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
            Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
          </span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
            {staffStudents.length} Students in Roster
          </span>
        </div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          Attendance Management
        </h1>
        <p className="text-text-muted mt-1 text-sm">
          Select a {classTerm.toLowerCase()} and {batchTerm.toLowerCase()}. All students default to{" "}
          <strong className="text-status-success">P (Present)</strong> — toggle to{" "}
          <strong className="text-primary-red">A (Absent)</strong> for absent students and save.
        </p>
      </div>

      {saveMessage && (
        <div className="bg-status-success/10 border border-status-success/30 text-status-success px-4 py-3 rounded-md text-sm font-medium flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span>✓</span>
            <span>{saveMessage}</span>
          </div>
          <button
            onClick={() => setSaveMessage("")}
            className="text-status-success font-bold text-sm hover:opacity-75"
          >
            ✕
          </button>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-6 border border-surface-border">
        {/* Top Controls: Date & Course/Batch Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end border-b border-surface-border pb-6">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Attendance Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setSaveMessage("");
              }}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            />
          </label>

          <ClassBatchSelect
            students={staffStudents}
            classValue={activeClass}
            batchValue={activeBatch}
            onClassChange={(val) => {
              setActiveClass(val);
              setSaveMessage("");
            }}
            onBatchChange={(val) => {
              setActiveBatch(val);
              setSaveMessage("");
            }}
            allowAllClasses={false}
            allowAllBatches={false}
            institute={profile?.institute !== "all" ? profile?.institute : undefined}
            classLabel={classTerm}
            batchLabel={batchTerm}
            className="col-span-1 md:col-span-2 lg:col-span-2"
          />
        </div>

        {/* Content Area: prompt vs student list */}
        {!hasSelection ? (
          <div className="py-12 px-4 text-center flex flex-col items-center justify-center border-2 border-dashed border-surface-border rounded-lg bg-surface-soft/50">
            <div className="w-14 h-14 rounded-full bg-primary-red/10 text-primary-red flex items-center justify-center text-2xl mb-3">
              📋
            </div>
            <h3 className="font-heading font-semibold text-lg text-text-heading">
              Select {classTerm} and {batchTerm}
            </h3>
            <p className="text-text-muted text-sm max-w-md mt-1">
              Please choose a {classTerm.toLowerCase()} and {batchTerm.toLowerCase()} from the dropdowns above to load the enrolled students and mark attendance.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Header with Search and Summary counters */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-soft p-4 rounded-md border border-surface-border">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-semibold text-sm text-text-heading">
                  {getClassLabel(activeClass)} ·{" "}
                  {activeBatch === "all"
                    ? `All ${batchTerm}es`
                    : activeBatch.startsWith("Morning") ||
                      activeBatch.startsWith("Afternoon") ||
                      activeBatch.startsWith("Evening") ||
                      activeBatch.startsWith("Batch")
                    ? activeBatch
                    : `${batchTerm} ${activeBatch}`}
                </span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-white border border-surface-border text-text-body font-semibold">
                  Total: {filteredStudents.length}
                </span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-status-success/15 text-status-success font-bold flex items-center gap-1 border border-status-success/30">
                  <span className="w-2 h-2 rounded-full bg-status-success inline-block"></span>
                  P (Present): {presentCount}
                </span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-primary-red/15 text-primary-red font-bold flex items-center gap-1 border border-primary-red/30">
                  <span className="w-2 h-2 rounded-full bg-primary-red inline-block"></span>
                  A (Absent): {absentCount}
                </span>
              </div>

              {/* Quick bulk actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAll("P")}
                  className="px-3 py-1.5 rounded-sm text-xs font-bold bg-status-success/15 text-status-success hover:bg-status-success/25 transition-colors border border-status-success/30 flex items-center gap-1"
                >
                  <span>✓</span>
                  <span>All P</span>
                </button>
                <button
                  type="button"
                  onClick={() => markAll("A")}
                  className="px-3 py-1.5 rounded-sm text-xs font-bold bg-primary-red/15 text-primary-red hover:bg-primary-red/25 transition-colors border border-primary-red/30 flex items-center gap-1"
                >
                  <span>✕</span>
                  <span>All A</span>
                </button>
              </div>
            </div>

            {/* Filter Search & Save Action */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <input
                type="text"
                placeholder="Search by student name or roll number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-sm border border-surface-border px-4 py-2 text-sm w-full sm:max-w-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
              <Button
                variant="primary"
                onClick={handleSaveAll}
                disabled={saving || filteredStudents.length === 0}
                className="shadow-sm"
              >
                {saving ? "Saving..." : "Save Attendance"}
              </Button>
            </div>

            {/* Students Table */}
            {filteredStudents.length === 0 ? (
              <div className="py-8 text-center text-text-muted text-sm border border-surface-border rounded-md">
                No students found enrolled in this {classTerm.toLowerCase()} and {batchTerm.toLowerCase()}.
              </div>
            ) : (
              <div className="overflow-x-auto border border-surface-border rounded-md">
                <table className="w-full text-sm">
                  <thead className="bg-surface-soft border-b border-surface-border text-left">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-text-heading w-20">Roll No</th>
                      <th className="px-4 py-3 font-semibold text-text-heading">Student Name</th>
                      <th className="px-4 py-3 font-semibold text-text-heading">Batch / Timing</th>
                      <th className="px-4 py-3 font-semibold text-text-heading text-center w-64">
                        Attendance (P / A)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((s, idx) => {
                      const currentStatus = statusMap[s.id] || "P";
                      const isP = currentStatus === "P" || currentStatus === "present";
                      const isA = currentStatus === "A" || currentStatus === "absent";
                      const timingLabel =
                        Array.isArray(s.courses) && s.courses.length > 0
                          ? s.courses.find((c) => c.courseSlug === activeClass)?.timing ||
                            s.courses.map((c) => c.timing).join(", ")
                          : s.section
                          ? `Batch ${s.section}`
                          : "Regular";

                      return (
                        <tr
                          key={s.id}
                          className={`border-b border-surface-border last:border-0 transition-colors ${
                            idx % 2 === 0 ? "bg-white" : "bg-surface-soft/30"
                          } hover:bg-surface-soft/60`}
                        >
                          <td className="px-4 py-3.5 font-mono text-xs text-text-muted">
                            {s.rollNumber || "—"}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-text-heading">
                            {s.name}
                          </td>
                          <td className="px-4 py-3.5 text-text-muted text-xs">
                            {timingLabel}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-center gap-3">
                              {/* Present (P) button */}
                              <button
                                type="button"
                                onClick={() => setStatus(s.id, "P")}
                                className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                                  isP
                                    ? "bg-status-success text-white ring-2 ring-status-success/30 scale-105"
                                    : "bg-surface-soft border border-surface-border text-text-muted hover:border-status-success hover:text-status-success hover:bg-status-success/5"
                                }`}
                                title="Mark Present (P)"
                              >
                                <span className="font-extrabold text-sm">P</span>
                                <span>Present</span>
                              </button>

                              {/* Absent (A) button */}
                              <button
                                type="button"
                                onClick={() => setStatus(s.id, "A")}
                                className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                                  isA
                                    ? "bg-primary-red text-white ring-2 ring-primary-red/30 scale-105"
                                    : "bg-surface-soft border border-surface-border text-text-muted hover:border-primary-red hover:text-primary-red hover:bg-primary-red/5"
                                }`}
                                title="Mark Absent (A)"
                              >
                                <span className="font-extrabold text-sm">A</span>
                                <span>Absent</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
