import React, { useEffect, useRef, useState } from "react";
import { watchAllStudents, watchFiles, uploadFile, deleteFile, logActivity } from "../../services/localDataService.js";
import { getAllGroups, classBatchKey, getClassLabel, getSectionsForClass } from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/Button.jsx";

function fileScopeLabel(batchKey) {
  if (!batchKey || batchKey === "general") return "General (All Batches)";
  const [classId, section] = batchKey.split("::");
  return section ? `${getClassLabel(classId)} · Batch ${section}` : `${getClassLabel(classId)} (whole class)`;
}

export default function TeacherFiles() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [files, setFiles] = useState([]);
  const [audience, setAudience] = useState("general"); // "general" | class id
  const [section, setSection] = useState("all"); // "all" = whole class, or a specific batch
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchFiles(setFiles), []);

  const batchKey = audience === "general" ? "general" : classBatchKey(audience, section) || audience;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProgress(`Uploading ${file.name}...`);
    try {
      await uploadFile(file, { batch: batchKey });
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `uploaded "${file.name}" for ${fileScopeLabel(batchKey)}`,
      });
      setProgress("Upload complete.");
    } catch (err) {
      setProgress("Upload failed: " + err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => setProgress(""), 3000);
    }
  };

  const handleDelete = async (f) => {
    if (!confirm(`Delete "${f.title}"?`)) return;
    await deleteFile(f);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted the file "${f.title}"`,
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          Notes & Assignment Uploads
        </h1>
        <p className="text-text-muted mt-1">
          Upload notes, assignments, or PDFs — students can download them instantly.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4">
        <div className="flex gap-4 flex-wrap items-end">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Audience</span>
            <select
              value={audience}
              onChange={(e) => {
                setAudience(e.target.value);
                setSection("all");
              }}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[180px]"
            >
              <option value="general">General (All Batches)</option>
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
          {audience !== "general" && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-text-heading">Batch</span>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[170px]"
              >
                <option value="all">All Batches in this Class</option>
                {getSectionsForClass(students, audience).map((s) => (
                  <option key={s} value={s}>
                    Batch {s}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">File</span>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              disabled={uploading}
              accept=".pdf,.doc,.docx,.jpg,.png"
              className="text-sm"
            />
          </label>
        </div>
        <p className="text-xs text-text-muted">
          This upload will be visible to: <span className="font-medium text-text-heading">{fileScopeLabel(batchKey)}</span>
        </p>
        {progress && <p className="text-sm text-text-muted">{progress}</p>}
      </div>

      <div className="bg-white rounded-lg shadow-card divide-y divide-surface-border">
        {files.length === 0 ? (
          <div className="px-6 py-8 text-center text-text-muted">No files uploaded yet.</div>
        ) : (
          files.map((f) => (
            <div key={f.id} className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="text-xl">📄</span>
                <div>
                  <div className="font-medium text-text-heading text-sm">{f.title}</div>
                  <div className="text-xs text-text-muted">{fileScopeLabel(f.batch)}</div>
                </div>
              </div>
              <div className="flex gap-4">
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-primary-red hover:underline"
                >
                  View
                </a>
                <button
                  onClick={() => handleDelete(f)}
                  className="text-sm font-medium text-text-muted hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
