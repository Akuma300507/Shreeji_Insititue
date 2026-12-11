import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getStudentByUid,
  watchFeesForStudent,
  feeStatus,
  getFeeInstallments,
} from "../../services/localDataService.js";

const statusStyles = {
  Paid: "bg-status-success/10 text-status-success",
  "Partially Paid": "bg-status-gold/10 text-status-gold",
  Due: "bg-surface-soft text-text-body",
  Overdue: "bg-primary-lightred text-primary-red",
};

function formatINR(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

export default function StudentFees() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState([]);
  const [selectedCourseSlug, setSelectedCourseSlug] = useState("all");

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    if (!student?.id) return;
    return watchFeesForStudent(student.id, setFees);
  }, [student]);

  const findCourseForFee = (f) => {
    if (!student?.courses || student.courses.length === 0) return null;
    if (f.courseSlug) {
      const bySlug = student.courses.find((c) => c.courseSlug === f.courseSlug);
      if (bySlug) return bySlug;
    }
    const termLower = (f.term || "").toLowerCase();
    return (
      student.courses.find(
        (c) =>
          termLower.includes(c.courseName.toLowerCase()) ||
          c.courseName.toLowerCase().includes(termLower) ||
          (termLower.includes("web") && c.courseSlug.includes("web")) ||
          (termLower.includes("python") && c.courseSlug.includes("python"))
      ) || null
    );
  };

  const hasMultipleCourses = student?.courses && student.courses.length > 1;
  const isCommerceStudent =
    student?.institute === "commerce" ||
    (student?.class && student.class.toLowerCase().includes("commerce")) ||
    (student?.batch && student.batch.toLowerCase().includes("commerce"));

  const displayedFees = fees.filter((f) => {
    if (selectedCourseSlug === "all") return true;
    const matched = findCourseForFee(f);
    return matched?.courseSlug === selectedCourseSlug;
  });

  const totalAmount = displayedFees.reduce((sum, f) => sum + Number(f.totalAmount || 0), 0);
  const totalPaid = displayedFees.reduce((sum, f) => sum + Number(f.amountPaid || 0), 0);
  const totalDue = Math.max(0, totalAmount - totalPaid);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          {isCommerceStudent ? "Annual Tuition Fees & Installment Plan" : "Fee & Installment Details"}
        </h1>
        <p className="text-text-muted mt-1">
          {isCommerceStudent
            ? "Your complete Annual Tuition Fees structure, installment schedule, and payment history."
            : "Your complete fee structure, installment breakdown, and payment history."}
        </p>
      </div>

      {/* Multi-course informative notice */}
      {hasMultipleCourses && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <div className="font-semibold text-text-heading text-sm">
                Multi-Course Enrollment ({student.courses.length} Active Courses)
              </div>
              <div className="text-xs text-text-body mt-0.5">
                Fees for both{" "}
                <span className="font-semibold text-brand-blue">
                  {student.courses.map((c) => c.courseName).join(" & ")}
                </span>{" "}
                are tracked individually with dedicated installment plans below.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCourseSlug("all")}
              className={`text-xs font-semibold px-3 py-1.5 rounded-pill transition-colors ${
                selectedCourseSlug === "all"
                  ? "bg-brand-blue text-white"
                  : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
              }`}
            >
              All Courses ({fees.length})
            </button>
            {student.courses.map((c) => (
              <button
                key={c.courseSlug}
                type="button"
                onClick={() => setSelectedCourseSlug(c.courseSlug)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-pill transition-colors ${
                  selectedCourseSlug === c.courseSlug
                    ? "bg-brand-blue text-white"
                    : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
                }`}
              >
                {c.courseName}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow-card p-5">
          <div className="text-xs text-text-muted mb-1">
            {isCommerceStudent
              ? "Annual Tuition Fees"
              : selectedCourseSlug === "all"
              ? "Total Course Fees (All Courses)"
              : "Course Fee"}
          </div>
          <div className="font-heading font-bold text-2xl text-text-heading">
            {formatINR(totalAmount)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-card p-5">
          <div className="text-xs text-text-muted mb-1">
            {isCommerceStudent ? "Annual Tuition Fees Paid" : "Total Amount Paid"}
          </div>
          <div className="font-heading font-bold text-2xl text-status-success">
            {formatINR(totalPaid)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-card p-5">
          <div className="text-xs text-text-muted mb-1">
            {isCommerceStudent ? "Remaining Tuition Fees Due" : "Total Balance Due"}
          </div>
          <div className={`font-heading font-bold text-2xl ${totalDue > 0 ? "text-primary-red" : "text-status-success"}`}>
            {formatINR(totalDue)}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {displayedFees.length === 0 ? (
          <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
            No fee records found for this selection. Please contact the institute office.
          </div>
        ) : (
          displayedFees.map((f) => {
            const status = feeStatus(f);
            const due = Math.max(0, f.totalAmount - f.amountPaid);
            const pct = f.totalAmount > 0 ? Math.min(100, Math.round((f.amountPaid / f.totalAmount) * 100)) : 0;
            const installments = getFeeInstallments(f);
            const paidInstCount = installments.filter(
              (inst) => inst.status === "Paid" || (inst.paidAmount >= inst.amount && inst.amount > 0)
            ).length;
            const matchedCourse = findCourseForFee(f);
            const termDisplay = isCommerceStudent ? "Annual Tuition Fees" : (f.term || "Course Fee");

            return (
              <div key={f.id} className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4 border border-surface-border">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-heading font-semibold text-lg text-text-heading">{termDisplay}</h3>
                      {installments.length > 0 && (
                        <span className="text-xs font-semibold bg-surface-soft px-2.5 py-1 rounded-pill text-text-muted">
                          {installments.length} {installments.length === 1 ? "Installment" : "Installments"} Paid
                        </span>
                      )}
                      {isCommerceStudent && (
                        <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-pill">
                          GSEB Commerce Unified Fee
                        </span>
                      )}
                    </div>
                    {matchedCourse && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-brand-blue border border-blue-200">
                          💻 {matchedCourse.courseName}
                        </span>
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-pill bg-surface-soft text-text-body border border-surface-border">
                          ⏰ {matchedCourse.timing}
                        </span>
                        {matchedCourse.rollNumber && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-soft text-text-muted">
                            Roll: {matchedCourse.rollNumber}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-semibold rounded-pill px-3 py-1 ${statusStyles[status]}`}>
                    {status}
                  </span>
                </div>

                <div className="w-full bg-surface-soft rounded-pill h-2.5 overflow-hidden">
                  <div
                    className="h-full bg-status-success rounded-pill transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-surface-soft/60 p-4 rounded-md">
                  <div>
                    <div className="text-text-muted text-xs">Total Fee</div>
                    <div className="font-semibold text-text-heading">{formatINR(f.totalAmount)}</div>
                  </div>
                  <div>
                    <div className="text-text-muted text-xs">Paid So Far</div>
                    <div className="font-semibold text-status-success">{formatINR(f.amountPaid)}</div>
                  </div>
                  <div>
                    <div className="text-text-muted text-xs">Remaining Balance</div>
                    <div className="font-semibold text-primary-red">{formatINR(due)}</div>
                  </div>
                  <div>
                    <div className="text-text-muted text-xs">Next Due Date</div>
                    <div className="font-semibold text-text-heading">{f.dueDate || "—"}</div>
                  </div>
                </div>

                {/* Installments Breakdown Section */}
                <div className="mt-2 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-semibold text-sm text-text-heading">
                      {installments.length > 0
                        ? `Installment Schedule (${paidInstCount} ${paidInstCount === 1 ? "Payment" : "Payments"} Cleared)`
                        : "Installment Schedule"}
                    </span>
                    <span className="text-xs text-text-muted">
                      Payable via UPI / Cash / Net Banking
                    </span>
                  </div>

                  {installments.length === 0 ? (
                    <div className="p-4 rounded-lg border border-dashed border-surface-border bg-surface-soft/50 text-xs text-text-muted">
                      No payments or installments recorded yet. Once a payment is made, your installment breakdown will appear here.
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {installments.map((inst, idx) => {
                      const isPaid = inst.status === "Paid" || (inst.paidAmount >= inst.amount && inst.amount > 0);
                      const isPartial = !isPaid && (inst.paidAmount || 0) > 0;
                      const isOverdue = !isPaid && !isPartial && inst.dueDate && new Date(inst.dueDate) < new Date();
                      const instDue = Math.max(0, inst.amount - (inst.paidAmount || 0));

                      return (
                        <div
                          key={inst.id || idx}
                          className={`p-4 rounded-lg border flex flex-col gap-2 ${
                            isPaid
                              ? "bg-status-success/5 border-status-success/30"
                              : isOverdue
                              ? "bg-primary-lightred/30 border-primary-red/30"
                              : "bg-surface-soft/80 border-surface-border"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-text-heading text-sm">
                              {inst.name || `Installment ${idx + 1}`}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-pill ${
                                isPaid
                                  ? "bg-status-success/10 text-status-success"
                                  : isPartial
                                  ? "bg-status-gold/10 text-status-gold"
                                  : isOverdue
                                  ? "bg-primary-lightred text-primary-red"
                                  : "bg-surface-border text-text-body"
                              }`}
                            >
                              {isPaid ? "Paid" : isPartial ? "Partially Paid" : isOverdue ? "Overdue" : "Due"}
                            </span>
                          </div>

                          <div className="flex justify-between items-baseline text-sm mt-1">
                            <span className="text-text-muted text-xs">Installment:</span>
                            <span className="font-bold text-text-heading">{formatINR(inst.amount)}</span>
                          </div>

                          <div className="flex justify-between items-baseline text-xs">
                            <span className="text-text-muted">Paid:</span>
                            <span className="font-medium text-status-success">{formatINR(inst.paidAmount)}</span>
                          </div>

                          {instDue > 0 && (
                            <div className="flex justify-between items-baseline text-xs">
                              <span className="text-text-muted">Due:</span>
                              <span className="font-medium text-primary-red">{formatINR(instDue)}</span>
                            </div>
                          )}

                          <div className="flex justify-between items-baseline text-xs text-text-muted pt-2 border-t border-surface-border">
                            <span>Due Date:</span>
                            <span className="font-medium text-text-heading">{inst.dueDate || "—"}</span>
                          </div>

                          {inst.paidDate && isPaid && (
                            <span className="text-[11px] text-status-success font-medium mt-0.5">
                              ✓ Paid on {inst.paidDate}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>

                {Array.isArray(f.paymentHistory) && f.paymentHistory.length > 0 && (
                  <div className="mt-2 flex flex-col gap-2">
                    <span className="font-heading font-semibold text-sm text-text-heading">
                      Payment History ({f.paymentHistory.length})
                    </span>
                    <div className="overflow-x-auto border border-surface-border rounded-md">
                      <table className="w-full text-xs">
                        <thead className="bg-surface-soft border-b border-surface-border text-left text-text-muted">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Date</th>
                            <th className="px-3 py-2 font-semibold">Amount</th>
                            <th className="px-3 py-2 font-semibold">Mode</th>
                            <th className="px-3 py-2 font-semibold">Details / Remark</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-border">
                          {[...f.paymentHistory].reverse().map((p, idx) => (
                            <tr key={p.id || idx}>
                              <td className="px-3 py-2 font-mono text-text-heading whitespace-nowrap">
                                {p.date || "—"}
                              </td>
                              <td className="px-3 py-2 font-bold text-status-success whitespace-nowrap">
                                {formatINR(p.amount)}
                              </td>
                              <td className="px-3 py-2 font-semibold text-text-heading whitespace-nowrap">
                                {p.mode || "Cash"}
                              </td>
                              <td className="px-3 py-2 text-text-muted">
                                {p.mode === "Online" && p.referenceId && (
                                  <span className="font-mono text-blue-700 mr-2">Ref: {p.referenceId}</span>
                                )}
                                {p.mode === "Cheque" && p.chequeNo && (
                                  <span className="font-mono text-amber-800 mr-2">
                                    Cheque #{p.chequeNo} ({p.bankName || "—"})
                                  </span>
                                )}
                                {p.remark || (p.mode === "Cash" ? "—" : "")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {f.notes && <p className="text-xs text-text-muted mt-1 italic">{f.notes}</p>}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
