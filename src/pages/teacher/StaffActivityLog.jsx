import React, { useEffect, useState } from "react";
import { watchActivityLog } from "../../services/localDataService.js";
import { getInstituteLabel } from "../../data/commerce.js";

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function StaffActivityLog() {
  const [log, setLog] = useState([]);

  useEffect(() => watchActivityLog(setLog), []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Activity Log</h1>
        <p className="text-text-muted mt-1">
          A running record of changes made across the Staff Portal, and who made them.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card overflow-hidden">
        {log.length === 0 ? (
          <div className="px-6 py-10 text-center text-text-muted">
            No activity recorded yet. Changes you make elsewhere in the portal will show up
            here.
          </div>
        ) : (
          <ul className="divide-y divide-surface-border">
            {log.map((entry) => (
              <li key={entry.id} className="px-6 py-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-text-heading">
                    <span className="font-semibold">{entry.staffName || "Staff"}</span>{" "}
                    {entry.message}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs bg-surface-soft text-text-muted rounded-pill px-2.5 py-0.5">
                      {getInstituteLabel(entry.institute)}
                    </span>
                    <span className="text-xs text-text-muted">{timeAgo(entry.createdAt)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
