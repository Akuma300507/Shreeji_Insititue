import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  watchAllStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  upsertUser,
  logActivity,
} from "../../services/localDataService.js";
import { getAllGroups, getInstituteForGroup, getClassLabel, sortStudentsByClassAndBatch } from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/Button.jsx";

const emptyForm = {
  name: "",
  rollNumber: "",
  class: "",
  batch: "",
  section: "",
  parentName: "",
  mobile: "",
  email: "",
  loginPassword: "",
  uid: "", // internal link to the student's login account, set automatically on save
};

export default function TeacherStudents() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => watchAllStudents(setStudents), []);

  const filtered = sortStudentsByClassAndBatch(
    students.filter((s) =>
      `${s.name} ${s.rollNumber} ${s.class} ${s.batch}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  // A little group header ("12th Commerce · Batch A") whenever the class or
  // batch changes as we walk down the class-wise, batch-wise sorted list.
  const groupLabel = (s) =>
    `${getClassLabel(s.batch) || "Unassigned Class"}${s.section ? ` · Batch ${s.section}` : ""}`;

  const openAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (s) => {
    setForm({ ...emptyForm, ...s, loginPassword: "" });
    setEditingId(s.id);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Create or update the student's login account whenever an email is
      // provided. Password is only required the first time (new login).
      let uid = form.uid;
      if (form.email) {
        if (!uid && !form.loginPassword) {
          alert("Please set a login password to create this student's account.");
          setSaving(false);
          return;
        }
        uid = await upsertUser({
          id: uid || undefined,
          email: form.email,
          password: form.loginPassword || undefined, // keep existing password if blank on edit
          role: "student",
          name: form.name,
          institute: getInstituteForGroup(form.batch) || undefined,
        });
      }

      const { loginPassword, ...studentData } = form;
      const payload = { ...studentData, uid, institute: getInstituteForGroup(form.batch) || form.institute };

      if (editingId) {
        await updateStudent(editingId, payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated student record for "${form.name}"`,
        });
      } else {
        await addStudent(payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `added a new student "${form.name}"`,
        });
      }
      setShowForm(false);
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this student record? This cannot be undone.")) return;
    const s = students.find((st) => st.id === id);
    await deleteStudent(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted student record for "${s?.name || "a student"}"`,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Student Management</h1>
          <p className="text-text-muted mt-1">Search, add, edit, or remove student records.</p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          + Add Student
        </Button>
      </div>

      <input
        type="text"
        placeholder="Search by name, roll number, class, or batch..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 max-w-md"
      />

      <div className="bg-white rounded-lg shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left">
                <th className="px-5 py-3.5 font-semibold text-text-heading">Name</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Roll No.</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Class</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Batch</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Mobile</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-text-muted">
                    No students found.
                  </td>
                </tr>
              ) : (
                filtered.map((s, i) => {
                  const showGroupHeader = i === 0 || groupLabel(s) !== groupLabel(filtered[i - 1]);
                  return (
                    <React.Fragment key={s.id}>
                      {showGroupHeader && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-2 bg-primary-lightred/40 text-primary-red text-xs font-semibold uppercase tracking-wide"
                          >
                            {groupLabel(s)}
                          </td>
                        </tr>
                      )}
                      <tr className="border-t border-surface-border">
                        <td className="px-5 py-3.5 font-medium text-text-heading">{s.name}</td>
                        <td className="px-5 py-3.5 text-text-body">{s.rollNumber}</td>
                        <td className="px-5 py-3.5 text-text-body">{s.class}</td>
                        <td className="px-5 py-3.5 text-text-body">
                          {getClassLabel(s.batch)}
                          {s.section ? ` · Batch ${s.section}` : ""}
                        </td>
                        <td className="px-5 py-3.5 text-text-body">{s.mobile}</td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => openEdit(s)}
                            className="text-primary-red font-medium hover:underline mr-4"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(s.id)}
                            className="text-text-muted font-medium hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4"
            onClick={() => setShowForm(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSave}
              className="bg-white rounded-lg shadow-elevated p-8 max-w-lg w-full flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            >
              <h2 className="font-heading font-semibold text-xl">
                {editingId ? "Edit Student" : "Add Student"}
              </h2>
              {[
                ["name", "Full Name"],
                ["rollNumber", "Roll Number"],
              ].map(([field, label]) => (
                <label key={field} className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">{label}</span>
                  <input
                    value={form[field] || ""}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    required={field === "name"}
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
              ))}

              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">Class / Course</span>
                  <select
                    value={form.batch || ""}
                    onChange={(e) => {
                      const selected = getAllGroups().find((g) => g.id === e.target.value);
                      setForm({
                        ...form,
                        batch: e.target.value,
                        class: selected ? selected.name : form.class,
                      });
                    }}
                    required
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  >
                    <option value="">Select class / course</option>
                    <optgroup label="Commerce Institute">
                      {getAllGroups()
                        .filter((g) => g.institute === "commerce")
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Computer Institute">
                      {getAllGroups()
                        .filter((g) => g.institute === "computer")
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">
                    Batch (optional)
                  </span>
                  <select
                    value={form.section || ""}
                    onChange={(e) => setForm({ ...form, section: e.target.value })}
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  >
                    <option value="">No batch</option>
                    <option value="A">Batch A</option>
                    <option value="B">Batch B</option>
                    <option value="C">Batch C</option>
                  </select>
                </label>
              </div>

              {[
                ["parentName", "Parent Name"],
                ["mobile", "Mobile Number"],
              ].map(([field, label]) => (
                <label key={field} className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">{label}</span>
                  <input
                    value={form[field] || ""}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
              ))}

              <div className="h-px bg-surface-border my-1" />
              <span className="text-[13px] font-semibold text-text-heading">
                Portal Login (optional — lets this student sign in)
              </span>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-heading">Login Email</span>
                <input
                  type="email"
                  value={form.email || ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-heading">
                  {editingId ? "New Password (leave blank to keep current)" : "Password"}
                </span>
                <input
                  type="text"
                  value={form.loginPassword || ""}
                  onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
                  placeholder={editingId ? "••••••••" : "Set a password"}
                  className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
              </label>

              <div className="flex gap-3 mt-2">
                <Button type="submit" variant="primary" disabled={saving} className="flex-1">
                  {saving ? "Saving..." : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
