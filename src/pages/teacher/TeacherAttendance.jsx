import React, { useEffect, useMemo, useState } from "react";
import {
  watchAllStudents,
  setAttendance,
  getAttendanceForStudent,
  summarizeAttendance,
  logActivity,
} from "../../services/localDataService.js";
import { getClassLabel, filterByClassBatch } from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import Button from "../../components/Button.jsx";

function today() {
  return new Date().toISOString().slice(0, 10);
}

const batchName = (id) => getClassLabel(id);

export default function TeacherAttendance() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(today());
  const [statusMap, setStatusMap] = useState({}); // studentId -> "present"|"absent"
  const [saving, setSaving] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [summary, setSummary] = useState(null);
  const [activeClass, setActiveClass] = useState("all"); // "all" | class id (11th/12th)
  const [activeBatch, setActiveBatch] = useState("all"); // "all" | batch/section within the class
  const [search, setSearch] = useState("");

  useEffect(() => watchAllStudents(setStudents), []);

  const setStatus = (studentId, status) => {
    setStatusMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const filteredStudents = useMemo(() => {
    const byClassBatch = filterByClassBatch(students, activeClass, activeBatch);
    return byClassBatch.filter((s) =>
      `${s.name} ${s.rollNumber}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [students, activeClass, activeBatch, search]);

  // Group the filtered list by class/batch for easier visual sorting and
  // per-group "mark all" actions.
  const grouped = useMemo(() => {
    const groups = {};
    for (const s of filteredStudents) {
      const key = s.section ? `${s.class || batchName(s.batch)} · Batch ${s.section}` : s.class || batchName(s.batch);
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredStudents]);

  const markAllInGroup = (groupStudents, status) => {
    setStatusMap((prev) => {
      const next = { ...prev };
      groupStudents.forEach((s) => {
        next[s.id] = status;
      });
      return next;
    });
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await Promise.all(
        Object.entries(statusMap).map(([studentId, status]) =>
          setAttendance(studentId, date, status)
        )
      );
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `marked attendance for ${Object.keys(statusMap).length} student(s) on ${date}`,
      });
      alert("Attendance saved for " + date);
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const loadStudentSummary = async (studentId) => {
    setSelectedStudentId(studentId);
    if (!studentId) {
      setSummary(null);
      return;
    }
    const records = await getAttendanceForStudent(studentId);
    const now = new Date();
    setSummary({
      monthly: summarizeAttendance(records, { month: now.getMonth() + 1, year: now.getFullYear() }),
      yearly: summarizeAttendance(records, { year: now.getFullYear() }),
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          Attendance Management
        </h1>
        <p className="text-text-muted mt-1">
          Mark or update attendance — reflects instantly for students.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-5">
        {/* Date + Save */}
        <div className="flex items-center gap-4 flex-wrap justify-between">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <Button variant="primary" onClick={handleSaveAll} disabled={saving} className="mt-6">
            {saving ? "Saving..." : "Save Attendance for This Date"}
          </Button>
        </div>

        {/* Class -> Batch selection */}
        <div className="border-b border-surface-border pb-5">
          <ClassBatchSelect
            students={students}
            classValue={activeClass}
            batchValue={activeBatch}
            onClassChange={setActiveClass}
            onBatchChange={setActiveBatch}
          />
          <p className="text-xs text-text-muted mt-2">
            Showing {filteredStudents.length} student{filteredStudents.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search by name or roll number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-sm border border-surface-border px-4 py-2.5 text-sm max-w-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
        />

        {/* Grouped student lists */}
        {grouped.length === 0 ? (
          <p className="text-text-muted text-sm py-6 text-center">
            No students match this batch/search.
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {grouped.map(([groupName, groupStudents]) => (
              <div key={groupName} className="flex flex-col gap-2">
                <div className="flex items-center justify-between flex-wrap gap-2 bg-surface-soft rounded-md px-4 py-2.5">
                  <span className="font-semibold text-sm text-text-heading">
                    {groupName}{" "}
                    <span className="text-text-muted font-normal">
                      ({groupStudents.length} student{groupStudents.length !== 1 ? "s" : ""})
                    </span>
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => markAllInGroup(groupStudents, "present")}
                      className="text-xs font-semibold text-status-success hover:underline"
                    >
                      Mark All Present
                    </button>
                    <span className="text-text-muted">·</span>
                    <button
                      onClick={() => markAllInGroup(groupStudents, "absent")}
                      className="text-xs font-semibold text-primary-red hover:underline"
                    >
                      Mark All Absent
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody>
                      {groupStudents.map((s) => (
                        <tr key={s.id} className="border-b border-surface-border last:border-0">
                          <td className="px-4 py-3 font-medium text-text-heading w-1/2">
                            {s.name}
                            <span className="text-text-muted font-normal ml-2">
                              ({s.rollNumber || "—"})
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button
                                onClick={() => setStatus(s.id, "present")}
                                className={`px-3 py-1.5 rounded-pill text-xs font-semibold ${
                                  statusMap[s.id] === "present"
                                    ? "bg-status-success text-white"
                                    : "bg-surface-soft text-text-body"
                                }`}
                              >
                                Present
                              </button>
                              <button
                                onClick={() => setStatus(s.id, "absent")}
                                className={`px-3 py-1.5 rounded-pill text-xs font-semibold ${
                                  statusMap[s.id] === "absent"
                                    ? "bg-primary-red text-white"
                                    : "bg-surface-soft text-text-body"
                                }`}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4">
        <h2 className="font-heading font-semibold text-lg">View Student Summary</h2>
        <select
          value={selectedStudentId}
          onChange={(e) => loadStudentSummary(e.target.value)}
          className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm max-w-sm"
        >
          <option value="">Select a student...</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.class || batchName(s.batch)})
            </option>
          ))}
        </select>
        {summary && (
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div className="bg-surface-soft rounded-md p-4">
              <div className="text-xs text-text-muted mb-1">This Month</div>
              <div className="font-heading font-bold text-xl">{summary.monthly.percentage}%</div>
              <div className="text-xs text-text-muted">
                {summary.monthly.present} present / {summary.monthly.absent} absent
              </div>
            </div>
            <div className="bg-surface-soft rounded-md p-4">
              <div className="text-xs text-text-muted mb-1">This Year</div>
              <div className="font-heading font-bold text-xl">{summary.yearly.percentage}%</div>
              <div className="text-xs text-text-muted">
                {summary.yearly.present} present / {summary.yearly.absent} absent
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
