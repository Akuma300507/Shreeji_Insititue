import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, watchFeesForStudent, feeStatus } from "../../services/localDataService.js";

const statusStyles = {
  Paid: "bg-status-success/10 text-status-success",
  "Partially Paid": "bg-status-gold/10 text-status-gold",
  Due: "bg-surface-soft text-text-body",
  Overdue: "bg-primary-lightred text-primary-red",
};

function formatINR(n) {
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

export default function StudentFees() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState([]);

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    if (!student?.id) return;
    return watchFeesForStudent(student.id, setFees);
  }, [student]);

  const totalAmount = fees.reduce((sum, f) => sum + f.totalAmount, 0);
  const totalPaid = fees.reduce((sum, f) => sum + f.amountPaid, 0);
  const totalDue = Math.max(0, totalAmount - totalPaid);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Fee Details</h1>
        <p className="text-text-muted mt-1">
          Your fee structure and payment status, updated by the institute office.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow-card p-5">
          <div className="text-xs text-text-muted mb-1">Total Fees</div>
          <div className="font-heading font-bold text-2xl text-text-heading">
            {formatINR(totalAmount)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-card p-5">
          <div className="text-xs text-text-muted mb-1">Amount Paid</div>
          <div className="font-heading font-bold text-2xl text-status-success">
            {formatINR(totalPaid)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-card p-5">
          <div className="text-xs text-text-muted mb-1">Balance Due</div>
          <div className={`font-heading font-bold text-2xl ${totalDue > 0 ? "text-primary-red" : "text-status-success"}`}>
            {formatINR(totalDue)}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {fees.length === 0 ? (
          <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
            No fee records added yet. Please check back later or contact the institute office.
          </div>
        ) : (
          fees.map((f) => {
            const status = feeStatus(f);
            const due = Math.max(0, f.totalAmount - f.amountPaid);
            const pct = f.totalAmount > 0 ? Math.min(100, Math.round((f.amountPaid / f.totalAmount) * 100)) : 0;
            return (
              <div key={f.id} className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-heading font-semibold text-lg text-text-heading">{f.term}</h3>
                  <span className={`text-xs font-semibold rounded-pill px-3 py-1 ${statusStyles[status]}`}>
                    {status}
                  </span>
                </div>

                <div className="w-full bg-surface-soft rounded-pill h-2 overflow-hidden">
                  <div
                    className="h-full bg-status-success rounded-pill transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-text-muted text-xs">Total</div>
                    <div className="font-medium text-text-heading">{formatINR(f.totalAmount)}</div>
                  </div>
                  <div>
                    <div className="text-text-muted text-xs">Paid</div>
                    <div className="font-medium text-status-success">{formatINR(f.amountPaid)}</div>
                  </div>
                  <div>
                    <div className="text-text-muted text-xs">Due</div>
                    <div className="font-medium text-primary-red">{formatINR(due)}</div>
                  </div>
                  <div>
                    <div className="text-text-muted text-xs">Due Date</div>
                    <div className="font-medium text-text-heading">{f.dueDate || "—"}</div>
                  </div>
                </div>

                {f.notes && <p className="text-xs text-text-muted">{f.notes}</p>}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
