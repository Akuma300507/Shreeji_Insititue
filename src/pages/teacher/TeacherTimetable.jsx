import React, { useEffect, useState } from "react";
import { watchAllStudents, watchTimetable, saveTimetableDay, logActivity, WEEKDAYS } from "../../services/localDataService.js";
import {
  getAllGroups,
  getGroupsForInstitute,
  classBatchKey,
  getClassLabel,
  filterStudentsByInstitute,
} from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import Button from "../../components/Button.jsx";

export default function TeacherTimetable() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);

  const availableGroups = React.useMemo(() => {
    return profile?.institute && profile?.institute !== "all"
      ? getGroupsForInstitute(profile.institute)
      : getAllGroups();
  }, [profile?.institute]);

  const [klass, setKlass] = useState(() => availableGroups[0]?.id || "11th-commerce");
  const [section, setSection] = useState("all"); // "all" = whole class, or a specific batch
  const [timetable, setTimetable] = useState({ days: {} });
  const [day, setDay] = useState("Monday");
  const [entries, setEntries] = useState([]);
  const [newTime, setNewTime] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (availableGroups.length > 0 && (!klass || !availableGroups.some((g) => g.id === klass))) {
      setKlass(availableGroups[0].id);
    }
  }, [availableGroups, klass]);

  const staffStudents = React.useMemo(() => {
    return filterStudentsByInstitute(students, profile?.institute);
  }, [students, profile?.institute]);

  // The storage key: plain class id for "whole class", or "class::batch" for
  // a specific batch's own schedule.
  const storageKey = classBatchKey(klass, section) || klass;

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchTimetable(storageKey, setTimetable), [storageKey]);

  useEffect(() => {
    setEntries(timetable.days?.[day] || []);
  }, [timetable, day]);

  const addEntry = () => {
    if (!newTime || !newSubject) return;
    setEntries([...entries, { time: newTime, subject: newSubject }]);
    setNewTime("");
    setNewSubject("");
  };

  const removeEntry = (i) => {
    setEntries(entries.filter((_, idx) => idx !== i));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveTimetableDay(storageKey, day, entries);
      const scopeLabel =
        section !== "all" ? `${getClassLabel(klass)} · Batch ${section}` : `${getClassLabel(klass)} (whole class)`;
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `updated the ${day} timetable for ${scopeLabel}`,
      });
      alert(`Timetable saved for ${day} (${scopeLabel})`);
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          Timetable Management
        </h1>
        <p className="text-text-muted mt-1">
          Changes appear instantly in the student portal for the selected class/batch.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-5">
        <div className="flex gap-4 flex-wrap items-end">
          <ClassBatchSelect
            students={staffStudents}
            classValue={klass}
            batchValue={section}
            onClassChange={setKlass}
            onBatchChange={setSection}
            allowAllClasses={false}
            institute={profile?.institute !== "all" ? profile?.institute : undefined}
            classLabel={profile?.institute === "computer" ? "Course" : "Class"}
          />
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Day</span>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            >
              {WEEKDAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-text-muted -mt-2">
          {section !== "all"
            ? `Editing the schedule for Batch ${section} only.`
            : "Editing the whole class's schedule (all batches see this)."}
        </p>

        <div className="flex flex-col gap-2">
          {entries.length === 0 ? (
            <p className="text-text-muted text-sm">No classes added for {day} yet.</p>
          ) : (
            entries
              .slice()
              .sort((a, b) => a.time.localeCompare(b.time))
              .map((e, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-surface-soft rounded-md px-4 py-3"
                >
                  <span className="text-sm font-medium text-text-heading">
                    {e.time} — {e.subject}
                  </span>
                  <button
                    onClick={() => removeEntry(i)}
                    className="text-xs text-primary-red font-medium hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))
          )}
        </div>

        <div className="flex gap-3 items-end flex-wrap">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Time</span>
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Subject</span>
            <input
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="e.g. Accounts"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            />
          </label>
          <Button type="button" variant="outline" onClick={addEntry}>
            + Add to List
          </Button>
        </div>

        <Button variant="primary" onClick={handleSave} disabled={saving} className="self-start">
          {saving ? "Saving..." : `Save ${day}'s Timetable`}
        </Button>
      </div>
    </div>
  );
}
