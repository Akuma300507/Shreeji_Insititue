import React, { useEffect, useRef, useState } from "react";
import { watchFiles, uploadFile, deleteFile } from "../../services/localDataService.js";
import { commerceBatches } from "../../data/commerce.js";
import Button from "../../components/Button.jsx";

const BATCH_OPTIONS = [...commerceBatches.map((b) => ({ id: b.id, name: b.name })), { id: "general", name: "General (All Batches)" }];

export default function TeacherFiles() {
  const [files, setFiles] = useState([]);
  const [batch, setBatch] = useState("general");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => watchFiles(setFiles), []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProgress(`Uploading ${file.name}...`);
    try {
      await uploadFile(file, { batch });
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
            <span className="text-[13px] font-medium text-text-heading">Batch</span>
            <select
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm"
            >
              {BATCH_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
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
                  <div className="text-xs text-text-muted">{f.batch}</div>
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
