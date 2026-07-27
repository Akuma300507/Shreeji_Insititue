import React, { useEffect, useState } from "react";
import { watchFiles } from "../../services/localDataService.js";

export default function StudentFiles() {
  const [files, setFiles] = useState([]);

  useEffect(() => watchFiles(setFiles), []);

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
                  <div className="text-xs text-text-muted">{f.batch}</div>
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
