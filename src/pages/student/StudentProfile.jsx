import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid } from "../../services/localDataService.js";

const Row = ({ label, value }) => (
  <div className="flex justify-between py-3.5 border-b border-surface-border last:border-0">
    <span className="text-text-muted text-sm">{label}</span>
    <span className="font-medium text-text-heading text-sm">{value || "—"}</span>
  </div>
);

export default function StudentProfile() {
  const { user, profile } = useAuth();
  const [student, setStudent] = useState(null);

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
          <div className="text-text-muted text-sm">
            Roll No: {student?.rollNumber || "—"} · {student?.class || "—"}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6">
        <Row label="Full Name" value={student?.name} />
        <Row label="Roll Number" value={student?.rollNumber} />
        <Row label="Class" value={student?.class} />
        <Row label="Batch" value={student?.batch} />
        <Row label="Parent Name" value={student?.parentName} />
        <Row label="Mobile Number" value={student?.mobile} />
        <Row label="Email" value={student?.email || user?.email} />
      </div>

      <p className="text-xs text-text-muted">
        Need to update any of these details? Contact the institute office directly.
      </p>
    </div>
  );
}
