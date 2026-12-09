import React, { useEffect, useState } from "react";
import {
  watchActivityLog,
  clearActivityLog,
  deleteActivityLogEntry,
  isAdminActivityEntry,
} from "../../services/localDataService.js";
import { getInstituteLabel } from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";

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
  const { profile } = useAuth();
  const [log, setLog] = useState([]);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => watchActivityLog(setLog), []);

  const isAdminViewer = profile?.role === "admin";

  const visibleLog = log.filter((entry) => {
    if (!isAdminViewer) {
      if (isAdminActivityEntry(entry)) return false;
      if (profile?.institute && profile.institute !== "all") {
        if (entry.institute && entry.institute !== profile.institute) return false;
      }
    }
    return true;
  });

  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to clear the activity log? This cannot be undone.")) {
      return;
    }
    setClearing(true);
    try {
      await clearActivityLog(profile?.institute);
      setNotice("Activity log cleared successfully.");
      setTimeout(() => setNotice(""), 4000);
    } catch (err) {
      alert("Failed to clear log: " + err.message);
    } finally {
      setClearing(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await deleteActivityLogEntry(id);
    } catch (err) {
      alert("Failed to delete entry: " + err.message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Activity Log</h1>
          <p className="text-text-muted mt-1">
            A running record of changes made across the Staff Portal, and who made them.
          </p>
        </div>

        {visibleLog.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            disabled={clearing}
            className="px-4 py-2 rounded-sm border border-primary-red/40 text-primary-red hover:bg-primary-lightred text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <span>🗑️</span>
            <span>{clearing ? "Clearing..." : "Clear Activity Log"}</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="bg-status-success/10 border border-status-success/30 text-status-success px-4 py-3 rounded-md text-sm font-medium flex items-center justify-between">
          <span>✓ {notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-status-success font-bold hover:opacity-75"
          >
            ✕
          </button>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-card overflow-hidden">
        {visibleLog.length === 0 ? (
          <div className="px-6 py-12 text-center text-text-muted">
            <div className="text-3xl mb-2">📝</div>
            <p className="font-medium text-text-heading text-sm">No activity recorded yet</p>
            <p className="text-xs text-text-muted mt-1">
              Changes you make elsewhere in the portal (attendance, marks, timetable, files, announcements, fees) will show up here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-surface-border">
            {visibleLog.map((entry) => (
              <li key={entry.id} className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-surface-soft/40 transition-colors group">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-text-heading">
                    <span className="font-semibold">{entry.staffName || "Staff"}</span>{" "}
                    {entry.message}
                  </p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {isAdminViewer && (
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider rounded-pill px-2 py-0.5 border ${
                          isAdminActivityEntry(entry)
                            ? "bg-red-50 text-primary-red border-red-200"
                            : entry.actorRole === "system" || entry.staffId === "system"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {isAdminActivityEntry(entry)
                          ? "Admin"
                          : entry.actorRole === "system" || entry.staffId === "system"
                          ? "System"
                          : "Staff"}
                      </span>
                    )}
                    <span className="text-xs bg-surface-soft text-text-muted rounded-pill px-2.5 py-0.5">
                      {entry.institute === "all" ? "All Institutes" : getInstituteLabel(entry.institute)}
                    </span>
                    <span className="text-xs text-text-muted">{timeAgo(entry.createdAt)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteEntry(entry.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted hover:text-primary-red p-1 rounded text-xs"
                  title="Delete this log entry"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
