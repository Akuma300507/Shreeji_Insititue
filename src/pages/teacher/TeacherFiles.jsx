import React, { useEffect, useRef, useState } from "react";
import { watchAllStudents, watchFiles, uploadFile, deleteFile, logActivity } from "../../services/localDataService.js";
import {
  getAllGroups,
  getGroupsForInstitute,
  classBatchKey,
  getClassLabel,
  getSectionsForClass,
  filterStudentsByInstitute,
  fileAppliesToInstitute,
  getInstituteLabel,
} from "../../data/commerce.js";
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
  const [uploadCategory, setUploadCategory] = useState("notes"); // "notes" | "assignment"
  const [filterCategory, setFilterCategory] = useState("all"); // "all" | "notes" | "assignment"
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchFiles(setFiles), []);

  const staffStudents = React.useMemo(() => {
    return filterStudentsByInstitute(students, profile?.institute);
  }, [students, profile?.institute]);

  const targetGroups = React.useMemo(() => {
    return profile?.institute && profile?.institute !== "all"
      ? getGroupsForInstitute(profile.institute)
      : getAllGroups();
  }, [profile?.institute]);

  const visibleFiles = files.filter((f) =>
    fileAppliesToInstitute(f, profile?.institute)
  );

  const filteredFiles = visibleFiles.filter((f) => {
    if (filterCategory === "all") return true;
    const cat = f.fileType || "notes";
    return cat === filterCategory;
  });

  const notesCount = visibleFiles.filter((f) => (f.fileType || "notes") === "notes").length;
  const assignmentCount = visibleFiles.filter((f) => f.fileType === "assignment").length;

  const batchKey = audience === "general" ? "general" : classBatchKey(audience, section) || audience;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProgress(`Uploading ${file.name}...`);
    try {
      await uploadFile(file, {
        batch: batchKey,
        institute: profile?.institute,
        fileType: uploadCategory,
      });
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `uploaded ${uploadCategory === "assignment" ? "assignment" : "notes"} "${file.name}" for ${fileScopeLabel(batchKey)}`,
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
              <option value="general">
                {profile?.institute === "computer"
                  ? "General (All Computer Courses)"
                  : profile?.institute === "commerce"
                  ? "General (All Commerce Classes)"
                  : "General (All Batches)"}
              </option>
              {profile?.institute && profile?.institute !== "all" ? (
                targetGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))
              ) : (
                <>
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
                </>
              )}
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
                {getSectionsForClass(staffStudents, audience).map((s) => (
                  <option key={s} value={s}>
                    Batch {s}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Upload Format / Type</span>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[200px] font-semibold text-text-heading"
            >
              <option value="notes">📘 Notes &amp; Study Material</option>
              <option value="assignment">📝 Assignment &amp; Homework</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">File Upload</span>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              disabled={uploading}
              accept=".pdf,.doc,.docx,.jpg,.png,.zip"
              className="text-sm pt-1"
            />
          </label>
        </div>
        <p className="text-xs text-text-muted">
          Uploading as: <span className="font-semibold text-primary-red">{uploadCategory === "assignment" ? "Assignment & Homework" : "Notes & Study Material"}</span> &bull; Visible to: <span className="font-medium text-text-heading">{fileScopeLabel(batchKey)}</span>
        </p>
        {progress && <p className="text-sm font-semibold text-emerald-600">{progress}</p>}
      </div>

      {/* Filter Tabs between All, Notes, and Assignments */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex border-b border-surface-border gap-2">
            <button
              type="button"
              onClick={() => setFilterCategory("all")}
              className={`px-4 py-2 text-xs font-semibold rounded-t-md transition-colors border-b-2 ${
                filterCategory === "all"
                  ? "border-primary-red text-primary-red bg-primary-red/5"
                  : "border-transparent text-text-muted hover:text-text-heading"
              }`}
            >
              All Uploads ({visibleFiles.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterCategory("notes")}
              className={`px-4 py-2 text-xs font-semibold rounded-t-md transition-colors border-b-2 ${
                filterCategory === "notes"
                  ? "border-primary-red text-primary-red bg-primary-red/5"
                  : "border-transparent text-text-muted hover:text-text-heading"
              }`}
            >
              📘 Notes &amp; Study Material ({notesCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterCategory("assignment")}
              className={`px-4 py-2 text-xs font-semibold rounded-t-md transition-colors border-b-2 ${
                filterCategory === "assignment"
                  ? "border-primary-red text-primary-red bg-primary-red/5"
                  : "border-transparent text-text-muted hover:text-text-heading"
              }`}
            >
              📝 Assignments ({assignmentCount})
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-card divide-y divide-surface-border">
          {filteredFiles.length === 0 ? (
            <div className="px-6 py-8 text-center text-text-muted">
              No {filterCategory === "all" ? "files" : filterCategory === "notes" ? "notes" : "assignments"} uploaded yet.
            </div>
          ) : (
            filteredFiles.map((f) => {
              const isAssignment = f.fileType === "assignment";
              return (
                <div key={f.id} className="flex items-center justify-between px-6 py-4 hover:bg-surface-soft/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{isAssignment ? "📝" : "📘"}</span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-text-heading text-sm">{f.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isAssignment
                              ? "bg-purple-100 text-purple-700 border border-purple-200"
                              : "bg-blue-100 text-blue-700 border border-blue-200"
                          }`}
                        >
                          {isAssignment ? "Assignment" : "Notes"}
                        </span>
                      </div>
                      <div className="text-xs text-text-muted mt-0.5">
                        {fileScopeLabel(f.batch)} &bull; Uploaded {new Date(f.uploadedAt || Date.now()).toLocaleDateString("en-GB")}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <a
                      href={f.url}
                      download={f.title}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold px-3 py-1.5 rounded bg-surface-soft hover:bg-primary-lightred text-primary-red border border-surface-border transition-colors"
                    >
                      ↓ Download
                    </a>
                    <button
                      onClick={() => handleDelete(f)}
                      className="text-xs font-medium text-text-muted hover:text-primary-red hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
