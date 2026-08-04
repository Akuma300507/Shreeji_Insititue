import React, { useEffect, useState } from "react";
import {
  watchAnnouncements,
  addAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  watchAllStudents,
  logActivity,
} from "../../services/localDataService.js";
import { getAllGroups, getClassLabel, getSectionsForClass } from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/Button.jsx";

const categories = ["Holiday", "Exam", "Test", "Event", "Circular"];
const emptyForm = {
  title: "",
  message: "",
  category: "Circular",
  date: "",
  targetClass: "",
  targetBatch: "",
};

function audienceLabel(a) {
  if (!a.targetClass) return "All Students";
  return a.targetBatch
    ? `${getClassLabel(a.targetClass)} · Batch ${a.targetBatch}`
    : `${getClassLabel(a.targetClass)} (whole class)`;
}

export default function TeacherAnnouncements() {
  const { profile } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => watchAnnouncements(setAnnouncements), []);
  useEffect(() => watchAllStudents(setStudents), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateAnnouncement(editingId, form);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated the announcement "${form.title}"`,
        });
      } else {
        await addAnnouncement(form);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `published a new announcement "${form.title}" for ${audienceLabel(form)}`,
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

  const startEdit = (a) => {
    setForm({
      title: a.title,
      message: a.message,
      category: a.category,
      date: a.date,
      targetClass: a.targetClass || "",
      targetBatch: a.targetBatch || "",
    });
    setEditingId(a.id);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this announcement?")) return;
    const a = announcements.find((an) => an.id === id);
    await deleteAnnouncement(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted the announcement "${a?.title || "an announcement"}"`,
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          Announcement Management
        </h1>
        <p className="text-text-muted mt-1">
          Students see published announcements immediately in their portal.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4"
      >
        <h2 className="font-heading font-semibold text-lg">
          {editingId ? "Edit Announcement" : "Publish New Announcement"}
        </h2>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-text-heading">Title</span>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Category</span>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-text-heading">Message</span>
          <textarea
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
            className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
          />
        </label>

        <div className="h-px bg-surface-border my-1" />
        <span className="text-[13px] font-semibold text-text-heading">
          Audience (optional — leave as "All Students" to publish to everyone)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Class / Course</span>
            <select
              value={form.targetClass}
              onChange={(e) => setForm({ ...form, targetClass: e.target.value, targetBatch: "" })}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            >
              <option value="">All Students</option>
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
            <span className="text-[13px] font-medium text-text-heading">Batch</span>
            <select
              value={form.targetBatch}
              onChange={(e) => setForm({ ...form, targetBatch: e.target.value })}
              disabled={!form.targetClass}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Whole Class</option>
              {getSectionsForClass(students, form.targetClass).map((s) => (
                <option key={s} value={s}>
                  Batch {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex gap-3">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Publishing..." : editingId ? "Update" : "Publish"}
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

      <div className="flex flex-col gap-3">
        {announcements.map((a) => (
          <div key={a.id} className="bg-white rounded-lg shadow-card p-5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1">
                  {a.category}
                </span>
                <span className="bg-surface-soft text-text-muted text-xs font-medium rounded-pill px-3 py-1">
                  {audienceLabel(a)}
                </span>
              </div>
              <div className="flex gap-4 text-sm">
                <button
                  onClick={() => startEdit(a)}
                  className="text-primary-red font-medium hover:underline"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="text-text-muted font-medium hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
            <h3 className="font-semibold text-text-heading">{a.title}</h3>
            <p className="text-sm text-text-body">{a.message}</p>
            <span className="text-xs text-text-muted">{a.date}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
