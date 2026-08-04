import React, { useEffect, useState } from "react";
import {
  watchAllStudents,
  getAllResults,
  getAllTestNames,
  addResult,
  updateResult,
  deleteResult,
  gradeFor,
  logActivity,
} from "../../services/localDataService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/Button.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import { filterByClassBatch } from "../../data/commerce.js";

const emptyForm = {
  studentId: "",
  testName: "",
  subject: "",
  marksObtained: "",
  totalMarks: "100",
  testDate: "",
};

export default function TeacherMarks() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [testNames, setTestNames] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filterClass, setFilterClass] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");

  useEffect(() => watchAllStudents(setStudents), []);

  const refreshResults = () => {
    getAllResults().then(setResults);
    getAllTestNames().then(setTestNames);
  };
  useEffect(() => {
    refreshResults();
  }, []);

  const studentName = (id) => students.find((s) => s.id === id)?.name || "Unknown";

  // Class -> Batch selection narrows down which students appear in the
  // "Student" dropdown and which results show in the table below.
  const visibleStudents = filterByClassBatch(students, filterClass, filterBatch);
  const visibleStudentIds = new Set(visibleStudents.map((s) => s.id));
  const visibleResults = results.filter((r) => visibleStudentIds.has(r.studentId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateResult(editingId, form);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated ${form.subject} marks for ${studentName(form.studentId)} (${form.testName || "test"})`,
        });
      } else {
        await addResult(form);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `added ${form.subject} marks for ${studentName(form.studentId)} (${form.testName || "test"})`,
        });
      }
      setForm(emptyForm);
      setEditingId(null);
      refreshResults();
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (r) => {
    setForm({
      studentId: r.studentId,
      testName: r.testName || "",
      subject: r.subject,
      marksObtained: r.marksObtained,
      totalMarks: r.totalMarks,
      testDate: r.testDate,
    });
    setEditingId(r.id);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this result?")) return;
    const r = results.find((res) => res.id === id);
    await deleteResult(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted ${r?.subject || "a"} result for ${studentName(r?.studentId)}`,
    });
    refreshResults();
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Marks Management</h1>
        <p className="text-text-muted mt-1">
          Add a test result — students see it in their dashboard immediately.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-3">
        <h2 className="font-heading font-semibold text-lg">Filter by Class &amp; Batch</h2>
        <ClassBatchSelect
          students={students}
          classValue={filterClass}
          batchValue={filterBatch}
          onClassChange={setFilterClass}
          onBatchChange={setFilterBatch}
        />
        <p className="text-xs text-text-muted">
          Narrows the student list below and the "Student" dropdown to this class/batch.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4"
      >
        <h2 className="font-heading font-semibold text-lg">
          {editingId ? "Edit Result" : "Add Test Result"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-[13px] font-medium text-text-heading">Test Name</span>
            <input
              value={form.testName}
              onChange={(e) => setForm({ ...form, testName: e.target.value })}
              list="existing-test-names"
              placeholder="e.g. Unit Test 1, Mid Term, Final Exam"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
            <datalist id="existing-test-names">
              {testNames.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <span className="text-xs text-text-muted">
              Use the same test name for every subject in this test (e.g. "Unit Test 1") so
              students see them grouped together as one test.
            </span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Student</span>
            <select
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            >
              <option value="">Select student...</option>
              {visibleStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.class}
                  {s.section ? ` · Batch ${s.section}` : ""})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Subject</span>
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
              placeholder="e.g. Accounts"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Marks Obtained</span>
            <input
              type="number"
              value={form.marksObtained}
              onChange={(e) => setForm({ ...form, marksObtained: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Total Marks</span>
            <input
              type="number"
              value={form.totalMarks}
              onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-[13px] font-medium text-text-heading">Test Date</span>
            <input
              type="date"
              value={form.testDate}
              onChange={(e) => setForm({ ...form, testDate: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm max-w-xs"
            />
          </label>
        </div>
        {form.marksObtained && form.totalMarks && (
          <p className="text-sm text-text-muted">
            Grade preview:{" "}
            <span className="font-semibold text-text-heading">
              {gradeFor(Number(form.marksObtained), Number(form.totalMarks))}
            </span>
          </p>
        )}
        <div className="flex gap-3">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Result" : "Add Result"}
          </Button>
          {editingId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(emptyForm);
                setEditingId(null);
              }}
            >
              Cancel Edit
            </Button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-lg shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left">
                <th className="px-5 py-3.5 font-semibold text-text-heading">Student</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Test</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Subject</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Marks</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Grade</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Date</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleResults.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-text-muted">
                    No results for this class/batch yet.
                  </td>
                </tr>
              ) : (
                visibleResults.map((r) => (
                  <tr key={r.id} className="border-t border-surface-border">
                    <td className="px-5 py-3.5 font-medium text-text-heading">
                      {studentName(r.studentId)}
                    </td>
                    <td className="px-5 py-3.5 text-text-body">{r.testName || "—"}</td>
                    <td className="px-5 py-3.5 text-text-body">{r.subject}</td>
                    <td className="px-5 py-3.5 text-text-body">
                      {r.marksObtained}/{r.totalMarks}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-text-heading">{r.grade}</td>
                    <td className="px-5 py-3.5 text-text-muted">{r.testDate}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => startEdit(r)}
                        className="text-primary-red font-medium hover:underline mr-4"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="text-text-muted font-medium hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
