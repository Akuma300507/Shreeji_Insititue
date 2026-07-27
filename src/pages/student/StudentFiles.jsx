import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, watchFiles } from "../../services/localDataService.js";
import { classBatchKey, getClassLabel } from "../../data/commerce.js";

function fileScopeLabel(batchKey) {
  if (!batchKey || batchKey === "general") return "General (All Batches)";
  const [classId, section] = batchKey.split("::");
  return section ? `${getClassLabel(classId)} · Batch ${section}` : `${getClassLabel(classId)} (whole class)`;
}

export default function StudentFiles() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [allFiles, setAllFiles] = useState([]);

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => watchFiles(setAllFiles), []);

  // Only show files that were uploaded generally, to this student's whole
  // class, or to this student's specific batch within that class.
  const applicableKeys = new Set(
    ["general", student?.batch, classBatchKey(student?.batch, student?.section)].filter(Boolean)
  );
  const files = allFiles.filter((f) => applicableKeys.has(f.batch));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Notes & Files</h1>
        <p className="text-text-muted mt-1">Download notes, assignments, and PDFs shared by teachers.</p>
      </div>

      {files.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          No files have been uploaded yet.
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-card divide-y divide-surface-border">
          {files.map((f) => (
            <div key={f.id} className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="text-xl">📄</span>
                <div>
                  <div className="font-medium text-text-heading text-sm">{f.title}</div>
                  <div className="text-xs text-text-muted">{fileScopeLabel(f.batch)}</div>
                </div>
              </div>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-primary-red hover:underline"
              >
                Download
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
