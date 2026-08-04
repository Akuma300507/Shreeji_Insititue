import React, { useEffect, useState } from "react";
import {
  watchAllStudents,
  watchAllFees,
  addFeeRecord,
  updateFeeRecord,
  deleteFeeRecord,
  feeStatus,
  logActivity,
} from "../../services/localDataService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/Button.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import { filterByClassBatch } from "../../data/commerce.js";

const emptyForm = {
  studentId: "",
  term: "",
  totalAmount: "",
  amountPaid: "0",
  dueDate: "",
  notes: "",
};

const statusStyles = {
  Paid: "bg-status-success/10 text-status-success",
  "Partially Paid": "bg-status-gold/10 text-status-gold",
  Due: "bg-surface-soft text-text-body",
  Overdue: "bg-primary-lightred text-primary-red",
};

function formatINR(n) {
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

export default function TeacherFees() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filterClass, setFilterClass] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchAllFees(setFees), []);

  const studentName = (id) => students.find((s) => s.id === id)?.name || "Unknown";

  const visibleStudents = filterByClassBatch(students, filterClass, filterBatch);
  const visibleStudentIds = new Set(visibleStudents.map((s) => s.id));
  const visibleFees = fees.filter((f) => visibleStudentIds.has(f.studentId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateFeeRecord(editingId, form);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated the fee record "${form.term}" for ${studentName(form.studentId)}`,
        });
      } else {
        await addFeeRecord(form);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `added a fee record "${form.term}" for ${studentName(form.studentId)}`,
        });
      }
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (f) => {
    setForm({
      studentId: f.studentId,
      term: f.term,
      totalAmount: f.totalAmount,
      amountPaid: f.amountPaid,
      dueDate: f.dueDate,
      notes: f.notes || "",
    });
    setEditingId(f.id);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this fee record?")) return;
    const f = fees.find((fee) => fee.id === id);
    await deleteFeeRecord(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted the fee record "${f?.term || "a fee record"}" for ${studentName(f?.studentId)}`,
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Fees Management</h1>
        <p className="text-text-muted mt-1">
          Add or update a student's fee record — they'll see it in their portal immediately.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-3">
        <h2 className="font-heading font-semibold text-lg">Filter by Class/Course &amp; Batch</h2>
        <ClassBatchSelect
          students={students}
          classValue={filterClass}
          batchValue={filterBatch}
          onClassChange={setFilterClass}
          onBatchChange={setFilterBatch}
          classLabel="Class/Course"
          allOptionLabel="All Classes/Courses"
        />
        <p className="text-xs text-text-muted">
          Narrows the "Student" dropdown and the fee records table below.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4"
      >
        <h2 className="font-heading font-semibold text-lg">
          {editingId ? "Edit Fee Record" : "Add Fee Record"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <span className="text-[13px] font-medium text-text-heading">Term / Particulars</span>
            <input
              value={form.term}
              onChange={(e) => setForm({ ...form, term: e.target.value })}
              required
              placeholder="e.g. Annual Tuition Fee 2026"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Total Amount (₹)</span>
            <input
              type="number"
              min="0"
              value={form.totalAmount}
              onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Amount Paid (₹)</span>
            <input
              type="number"
              min="0"
              value={form.amountPaid}
              onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Due Date</span>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Notes (optional)</span>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Payable in 2 installments"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
        </div>
        <div className="flex gap-3">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Record" : "Add Record"}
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
                <th className="px-5 py-3.5 font-semibold text-text-heading">Term</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Total</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Paid</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Status</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Due Date</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleFees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-text-muted">
                    No fee records for this class/batch yet.
                  </td>
                </tr>
              ) : (
                visibleFees.map((f) => {
                  const status = feeStatus(f);
                  return (
                    <tr key={f.id} className="border-t border-surface-border">
                      <td className="px-5 py-3.5 font-medium text-text-heading">
                        {studentName(f.studentId)}
                      </td>
                      <td className="px-5 py-3.5 text-text-body">{f.term}</td>
                      <td className="px-5 py-3.5 text-text-body">{formatINR(f.totalAmount)}</td>
                      <td className="px-5 py-3.5 text-text-body">{formatINR(f.amountPaid)}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold rounded-pill px-3 py-1 ${statusStyles[status]}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-text-muted">{f.dueDate}</td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => startEdit(f)}
                          className="text-primary-red font-medium hover:underline mr-4"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(f.id)}
                          className="text-text-muted font-medium hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
