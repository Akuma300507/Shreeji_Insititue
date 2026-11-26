import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid } from "../../services/localDataService.js";
import { useDeviceSession } from "../../context/DeviceSessionContext.jsx";

const Row = ({ label, value }) => (
  <div className="flex justify-between py-3.5 border-b border-surface-border last:border-0">
    <span className="text-text-muted text-sm">{label}</span>
    <span className="font-medium text-text-heading text-sm">{value || "—"}</span>
  </div>
);

export default function StudentProfile() {
  const { user, profile } = useAuth();
  const [student, setStudent] = useState(null);
  const [copied, setCopied] = useState(false);
  const { sessionId, deviceId, physicalDevice, regenerateSession } = useDeviceSession();

  const handleCopy = (text) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">My Profile</h1>
        <p className="text-text-muted mt-1">Your registered details on file with the institute.</p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-primary-lightred flex items-center justify-center text-primary-red font-heading font-bold text-2xl flex-shrink-0">
          {(student?.name || profile?.name || "S").charAt(0)}
        </div>
        <div>
          <div className="font-heading font-semibold text-xl text-text-heading">
            {student?.name || profile?.name || "Student"}
          </div>
          <div className="text-text-muted text-sm mt-0.5">
            <span className="font-semibold text-primary-red">ID: {student?.studentId || profile?.studentId || "—"}</span> &bull; Roll No: {student?.rollNumber || "—"} &bull; {student?.class || "—"}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6">
        <Row label="Full Name" value={student?.name || profile?.name} />
        <Row label="Student ID" value={student?.studentId || profile?.studentId} />
        <Row label="Roll Number" value={student?.rollNumber || profile?.rollNumber} />
        {student?.courses && student.courses.length > 0 ? (
          <div className="py-3.5 border-b border-surface-border">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-text-muted text-sm font-semibold">
                Enrolled Courses &amp; Batch Timings ({student.courses.length} Active Courses)
              </span>
              <span className="text-[11px] font-bold text-primary-red bg-primary-lightred px-2.5 py-0.5 rounded-full">
                Multi-Course
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {student.courses.map((c, i) => (
                <div key={i} className="flex justify-between items-center text-sm bg-surface-soft p-3 rounded-md border border-surface-border flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text-heading">💻 {c.courseName}</span>
                    <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-white text-text-heading border border-surface-border">
                      Roll: #{student?.rollNumber || c.rollNumber}
                    </span>
                  </div>
                  <span className="text-primary-red font-semibold text-xs bg-primary-lightred px-2.5 py-1 rounded-pill">
                    🕒 {c.timing}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <Row label="Class" value={student?.class} />
            <Row label="Batch" value={student?.section || student?.batch} />
          </>
        )}
        <Row label="Parent Name" value={student?.parentName} />
        <Row label="Mobile Number" value={student?.mobile} />
        <Row label="Email" value={student?.email || user?.email} />
      </div>

      {/* Unique Session & Device Security Card */}
      <div className="bg-white rounded-lg shadow-card p-6 border border-surface-border">
        <div className="flex items-center gap-2.5 mb-4">
          <span className="text-xl">🔐</span>
          <div>
            <h2 className="font-heading font-semibold text-base text-text-heading">
              Unique Session &amp; Device Identity
            </h2>
            <p className="text-xs text-text-muted">
              Unique identifier assigned to your active browser session and hardware device.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
          <div className="bg-surface-soft p-3.5 rounded-lg border border-surface-border">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block mb-1">
              Active Session Token
            </span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                <span className="font-mono text-sm font-bold text-text-heading truncate">
                  {sessionId}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(sessionId)}
                className="text-xs font-semibold px-2 py-1 rounded bg-white border border-surface-border hover:bg-slate-50 text-text-muted hover:text-text-heading flex-shrink-0"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <div className="bg-surface-soft p-3.5 rounded-lg border border-surface-border">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block mb-1">
              Registered Device ID
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-text-heading truncate">
                {deviceId}
              </span>
              <span className="text-xs font-semibold px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase text-[10px] flex-shrink-0">
                Verified
              </span>
            </div>
          </div>
        </div>

        <div className="bg-surface-soft/60 p-3 rounded-lg flex items-center justify-between flex-wrap gap-2 text-xs text-text-muted border border-surface-border/60">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Device: <strong className="text-text-heading capitalize">{physicalDevice.type}</strong>
            </span>
            <span>&bull;</span>
            <span>
              OS: <strong className="text-text-heading">{physicalDevice.os}</strong>
            </span>
            <span>&bull;</span>
            <span>
              Screen: <strong className="text-text-heading">{physicalDevice.width} &times; {physicalDevice.height}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => regenerateSession()}
            className="text-xs font-semibold text-primary-red hover:underline"
          >
            Refresh Session Token
          </button>
        </div>
      </div>

      <p className="text-xs text-text-muted">
        Need to update any of these details? Contact the institute office directly.
      </p>
    </div>
  );
}
