import React, { useEffect, useState } from "react";
import {
  watchAnnouncements,
  addAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from "../../services/localDataService.js";
import Button from "../../components/Button.jsx";

const categories = ["Holiday", "Exam", "Test", "Event", "Circular"];
const emptyForm = { title: "", message: "", category: "Circular", date: "" };

export default function TeacherAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => watchAnnouncements(setAnnouncements), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateAnnouncement(editingId, form);
      } else {
        await addAnnouncement(form);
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
    setForm({ title: a.title, message: a.message, category: a.category, date: a.date });
    setEditingId(a.id);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this announcement?")) return;
    await deleteAnnouncement(id);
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
              <span className="bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1">
                {a.category}
              </span>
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
