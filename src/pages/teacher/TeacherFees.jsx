import React, { useEffect, useState, useMemo } from "react";
import {
  watchAllStudents,
  watchAllFees,
  watchAdmittedStudents,
  watchAdmissions,
  addFeeRecord,
  updateFeeRecord,
  deleteFeeRecord,
  feeStatus,
  getFeeInstallments,
  logActivity,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import Button from "../../components/Button.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import { filterByClassBatch, filterStudentsByInstitute } from "../../data/commerce.js";
import { exportToExcelCSV, printReportAsPdf } from "../../utils/exportUtils.js";

const todayIso = () => new Date().toISOString().slice(0, 10);

function formatINR(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

function genPaymentId() {
  return `pay_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Match a fee record to its true student owner using primary ID first, then aliases
function findStudentForFee(fee, studentList) {
  if (!fee?.studentId || !Array.isArray(studentList)) return null;
  const fid = String(fee.studentId).trim();
  const fidLower = fid.toLowerCase();
  return (
    studentList.find((s) => s.id === fid) ||
    studentList.find((s) => s.uid === fid) ||
    studentList.find((s) => s.studentId === fid) ||
    studentList.find((s) => s.rollNumber === fid) ||
    studentList.find(
      (s) =>
        (s.studentId && String(s.studentId).trim().toLowerCase() === fidLower) ||
        (s.rollNumber && String(s.rollNumber).trim().toLowerCase() === fidLower)
    ) ||
    null
  );
}

function isCommerceStudentRecord(student, profileInstitute) {
  if (student) {
    if (student.institute === "commerce") return true;
    if (student.institute === "computer") return false;
    const cls = (student.class || "").toLowerCase();
    const batch = (student.batch || "").toLowerCase();
    if (cls.includes("commerce") || batch.includes("commerce")) return true;
    if (Array.isArray(student.courses) && student.courses.length > 0) return false;
  }
  return profileInstitute === "commerce";
}

function feeMatchesCourse(fee, course) {
  if (!fee || !course) return false;
  if (fee.courseSlug && course.courseSlug && fee.courseSlug === course.courseSlug) return true;
  const t = (fee.term || "").toLowerCase();
  const slug = (course.courseSlug || "").toLowerCase();
  const name = (course.courseName || "").toLowerCase();
  return (
    (slug && t.includes(slug)) ||
    (name && t.includes(name)) ||
    (slug.includes("web") && t.includes("web")) ||
    (slug.includes("python") && t.includes("python"))
  );
}

// Synchronize installment schedule breakdown against totalPaid so StudentFees stays accurate
function syncInstallmentsWithPaid(existingInstallments, totalAmount, totalPaid, paymentDate) {
  const total = Math.max(0, Number(totalAmount) || 0);
  let remainingToAllocate = Math.max(0, Number(totalPaid) || 0);

  let baseList =
    Array.isArray(existingInstallments) && existingInstallments.length > 0
      ? existingInstallments.map((inst) => ({ ...inst }))
      : [
          {
            id: "inst-1",
            name: "1st Installment",
            amount: Math.round(total / 2),
            paidAmount: 0,
            dueDate: todayIso(),
            paidDate: "",
            status: "Due",
          },
          {
            id: "inst-2",
            name: "2nd Installment",
            amount: Math.max(0, total - Math.round(total / 2)),
            paidAmount: 0,
            dueDate: todayIso(),
            paidDate: "",
            status: "Due",
          },
        ];

  // Keep installment amounts aligned if totalAmount changed after creation
  const currentSum = baseList.reduce((s, inst) => s + Math.max(0, Number(inst.amount) || 0), 0);
  if (total !== currentSum && baseList.length > 0) {
    const diff = total - currentSum;
    const lastIdx = baseList.length - 1;
    if (diff >= 0) {
      baseList[lastIdx].amount = Math.max(0, Number(baseList[lastIdx].amount || 0) + diff);
    } else {
      let toReduce = Math.abs(diff);
      for (let i = baseList.length - 1; i >= 0 && toReduce > 0; i--) {
        const curAmt = Math.max(0, Number(baseList[i].amount) || 0);
        const take = Math.min(curAmt, toReduce);
        baseList[i].amount = curAmt - take;
        toReduce -= take;
      }
    }
  }

  return baseList.map((inst) => {
    const instAmt = Math.max(0, Number(inst.amount) || 0);
    const allocated = instAmt > 0 ? Math.min(instAmt, remainingToAllocate) : 0;
    remainingToAllocate = Math.max(0, remainingToAllocate - allocated);

    const isPaid = instAmt > 0 && allocated >= instAmt;
    const isPartial = allocated > 0 && !isPaid;

    return {
      ...inst,
      amount: instAmt,
      paidAmount: allocated,
      paidDate: allocated > 0 ? inst.paidDate || paymentDate || todayIso() : "",
      status: isPaid ? "Paid" : isPartial ? "Partially Paid" : "Due",
    };
  });
}

const statusStyles = {
  Paid: "bg-status-success/10 text-status-success",
  "Partially Paid": "bg-status-gold/10 text-status-gold",
  Due: "bg-surface-soft text-text-body",
  Overdue: "bg-primary-lightred text-primary-red",
};

const modeBadgeStyles = {
  Cash: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cheque: "bg-amber-50 text-amber-800 border-amber-200",
  Online: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function TeacherFees() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();

  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [admittedStudents, setAdmittedStudents] = useState([]);
  const [admissions, setAdmissions] = useState([]);

  // Filter by Class & Batch
  const [filterClass, setFilterClass] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");

  // Fees Card selection state
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedCourseSlug, setSelectedCourseSlug] = useState("");
  const [totalInput, setTotalInput] = useState("");

  // "After clicking Pay Now" state
  const [showPayNow, setShowPayNow] = useState(false);
  const [payDate, setPayDate] = useState(todayIso());
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("Cash"); // "Cash" | "Cheque" | "Online"
  const [payRemark, setPayRemark] = useState("");
  const [payReferenceId, setPayReferenceId] = useState("");
  const [payChequeNo, setPayChequeNo] = useState("");
  const [payBankName, setPayBankName] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // History & Overview tabs below everything
  const [historyScope, setHistoryScope] = useState("selected"); // "selected" | "all"
  const [statusTab, setStatusTab] = useState("all"); // "all" | "pending" | "paid"

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchAllFees(setFees), []);
  useEffect(() => watchAdmittedStudents(setAdmittedStudents), []);
  useEffect(() => watchAdmissions(setAdmissions), []);

  const staffStudents = useMemo(() => {
    const instStudents = filterStudentsByInstitute(students, profile?.institute);
    if (selectedYear && selectedYear !== "all") {
      return instStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear));
    }
    return instStudents;
  }, [students, profile?.institute, selectedYear]);

  const visibleStudents = useMemo(() => {
    return filterByClassBatch(staffStudents, filterClass, filterBatch);
  }, [staffStudents, filterClass, filterBatch]);

  const visibleStudentIdSet = useMemo(() => {
    return new Set(visibleStudents.map((s) => s.id).filter(Boolean));
  }, [visibleStudents]);

  // Helper: resolve default admission fee when a student doesn't have a fee record yet
  const getAdmissionFeeForStudent = (student, specificCourseSlug) => {
    if (!student) return { fee: 0, source: null };

    if (specificCourseSlug && Array.isArray(student.courses)) {
      const courseObj = student.courses.find((c) => c.courseSlug === specificCourseSlug);
      if (courseObj && Number(courseObj.fee) > 0) {
        return { fee: Number(courseObj.fee), source: `${courseObj.courseName} Course Fee` };
      }
    }

    if (specificCourseSlug) {
      if (specificCourseSlug.includes("web")) return { fee: 25000, source: "Web Development Standard Fee" };
      if (specificCourseSlug.includes("python")) return { fee: 20000, source: "Python Standard Fee" };
      if (specificCourseSlug.includes("graphic")) return { fee: 18000, source: "Graphic Design Standard Fee" };
      if (specificCourseSlug.includes("tally")) return { fee: 15000, source: "Tally Prime Standard Fee" };
      if (specificCourseSlug.includes("ccc")) return { fee: 6000, source: "CCC Standard Fee" };
      if (specificCourseSlug.includes("react")) return { fee: 20000, source: "React JS Standard Fee" };
      if (specificCourseSlug.includes("java")) return { fee: 22000, source: "Java Standard Fee" };
      if (specificCourseSlug.includes("excel")) return { fee: 10000, source: "Advance Excel Standard Fee" };
    }

    const adm = admittedStudents.find(
      (a) =>
        (a.studentRecordId && a.studentRecordId === student.id) ||
        (a.studentId && (a.studentId === student.studentId || a.studentId === student.rollNumber)) ||
        (a.rollNumber && (a.rollNumber === student.rollNumber || a.rollNumber === student.studentId)) ||
        (a.email && student.email && a.email.toLowerCase() === student.email.toLowerCase()) ||
        (a.mobile && student.mobile && a.mobile === student.mobile)
    );
    if (adm) {
      const fee = Number(adm.courseTotalFees || adm.totalFee || adm.totalFees || 0);
      if (fee > 0) return { fee, source: `Admission Record` };
    }

    const reg = admissions.find(
      (a) =>
        a.admittedStudentId === student.id ||
        (a.email && student.email && a.email.toLowerCase() === student.email.toLowerCase()) ||
        (a.mobile && student.mobile && a.mobile === student.mobile)
    );
    if (reg) {
      const fee = Number(reg.courseTotalFees || reg.totalFee || reg.totalFees || 0);
      if (fee > 0) return { fee, source: `Registration Record` };
    }

    if (Number(student.courseTotalFees) > 0) {
      return { fee: Number(student.courseTotalFees), source: "Student Profile" };
    }
    if (student.fee?.total && Number(student.fee.total) > 0) {
      return { fee: Number(student.fee.total), source: "Student Profile" };
    }

    const cls = (student.class || student.batch || "").toLowerCase();
    if (cls.includes("web")) return { fee: 25000, source: "Standard Fee" };
    if (cls.includes("python")) return { fee: 20000, source: "Standard Fee" };
    if (cls.includes("graphic")) return { fee: 18000, source: "Standard Fee" };
    if (cls.includes("tally")) return { fee: 15000, source: "Standard Fee" };
    if (cls.includes("ccc")) return { fee: 6000, source: "Standard Fee" };
    if (cls.includes("12th")) return { fee: 22000, source: "12th Commerce Standard Fee" };
    if (cls.includes("11th")) return { fee: 20000, source: "11th Commerce Standard Fee" };
    if (student.institute === "computer") return { fee: 25000, source: "Computer Standard Fee" };
    return { fee: 22000, source: "Commerce Standard Fee" };
  };

  // Clear student selection if filters exclude them
  useEffect(() => {
    if (selectedStudentId && !visibleStudentIdSet.has(selectedStudentId)) {
      setSelectedStudentId("");
      setSelectedCourseSlug("");
      setTotalInput("");
      setShowPayNow(false);
    }
  }, [selectedStudentId, visibleStudentIdSet]);

  const selectedStudentObj = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  const isSelectedCommerce = useMemo(() => {
    return isCommerceStudentRecord(selectedStudentObj, profile?.institute);
  }, [selectedStudentObj, profile?.institute]);

  const activeCourseObj = useMemo(() => {
    if (!selectedStudentObj || isSelectedCommerce) return null;
    if (!Array.isArray(selectedStudentObj.courses) || selectedStudentObj.courses.length === 0) {
      return null;
    }
    return (
      selectedStudentObj.courses.find((c) => c.courseSlug === selectedCourseSlug) ||
      (filterClass !== "all" && selectedStudentObj.courses.find((c) => c.courseSlug === filterClass)) ||
      selectedStudentObj.courses[0]
    );
  }, [selectedStudentObj, isSelectedCommerce, selectedCourseSlug, filterClass]);

  // All fees owned by visible students
  const visibleFees = useMemo(() => {
    return fees.filter((f) => {
      const owner = findStudentForFee(f, students);
      return owner ? visibleStudentIdSet.has(owner.id) : false;
    });
  }, [fees, students, visibleStudentIdSet]);

  // Fees belonging to the currently selected student (and course if multi-course computer)
  const matchingFeesForSelection = useMemo(() => {
    if (!selectedStudentObj) return [];
    const studentOwnedFees = fees.filter((f) => {
      const owner = findStudentForFee(f, students);
      return owner?.id === selectedStudentObj.id;
    });

    if (isSelectedCommerce || !activeCourseObj) {
      return studentOwnedFees;
    }

    const courseMatched = studentOwnedFees.filter((f) => feeMatchesCourse(f, activeCourseObj));
    if (courseMatched.length > 0) return courseMatched;
    if (selectedStudentObj.courses?.length <= 1) return studentOwnedFees;
    return [];
  }, [fees, students, selectedStudentObj, isSelectedCommerce, activeCourseObj]);

  const activeFee = matchingFeesForSelection[0] || null;
  const hasDuplicateFeesForSelection = matchingFeesForSelection.length > 1;

  // Sync Total input whenever selected student / course / activeFee changes
  useEffect(() => {
    if (!selectedStudentObj) {
      setTotalInput("");
      return;
    }
    if (activeFee) {
      setTotalInput(String(Number(activeFee.totalAmount || 0)));
    } else {
      const { fee } = getAdmissionFeeForStudent(selectedStudentObj, activeCourseObj?.courseSlug);
      setTotalInput(String(fee || 0));
    }
  }, [selectedStudentObj?.id, activeCourseObj?.courseSlug, activeFee?.id, activeFee?.totalAmount]);

  const numericTotal = Math.max(0, Number(totalInput) || 0);
  const numericPaid = activeFee ? Math.max(0, Number(activeFee.amountPaid || 0)) : 0;
  const numericRemaining = Math.max(0, numericTotal - numericPaid);
  const isTotalModified = Boolean(
    selectedStudentObj &&
      (activeFee
        ? Number(totalInput || 0) !== Number(activeFee.totalAmount || 0)
        : Number(totalInput || 0) > 0)
  );

  // Student selection handler
  const handleSelectStudent = (newStudentId) => {
    setFeedback({ type: "", text: "" });
    setShowPayNow(false);
    setPayAmount("");
    setPayRemark("");
    setPayReferenceId("");
    setPayChequeNo("");
    setPayBankName("");
    setSelectedStudentId(newStudentId);

    if (!newStudentId) {
      setSelectedCourseSlug("");
      setTotalInput("");
      return;
    }

    const st = students.find((s) => s.id === newStudentId);
    if (st && !isCommerceStudentRecord(st, profile?.institute) && Array.isArray(st.courses) && st.courses.length > 0) {
      const preferredCourse =
        (filterClass !== "all" && st.courses.find((c) => c.courseSlug === filterClass)?.courseSlug) ||
        st.courses[0].courseSlug;
      setSelectedCourseSlug(preferredCourse);
    } else {
      setSelectedCourseSlug("");
    }
    setHistoryScope("selected");
  };

  const handleOpenPayNow = () => {
    if (!selectedStudentObj) {
      setFeedback({ type: "error", text: "Please select a student first." });
      return;
    }
    setFeedback({ type: "", text: "" });
    setPayDate(todayIso());
    setPayAmount(numericRemaining > 0 ? String(numericRemaining) : "");
    setPayMode("Cash");
    setPayRemark("");
    setPayReferenceId("");
    setPayChequeNo("");
    setPayBankName("");
    setShowPayNow(true);
  };

  // Save/update Total fee without recording a payment yet
  const handleSaveTotalOnly = async () => {
    if (!selectedStudentObj) return;
    if (numericTotal < numericPaid) {
      setFeedback({
        type: "error",
        text: `Total fee (${formatINR(numericTotal)}) cannot be less than already paid amount (${formatINR(numericPaid)}).`,
      });
      return;
    }
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const termName = isSelectedCommerce
        ? "Annual Tuition Fees"
        : activeCourseObj
        ? `${activeCourseObj.courseName} Course Fee`
        : `${selectedStudentObj.class || "Course"} Fee`;

      let savedFee = null;
      if (activeFee) {
        const updatedInstallments = syncInstallmentsWithPaid(
          activeFee.installments,
          numericTotal,
          numericPaid,
          todayIso()
        );
        savedFee = await updateFeeRecord(activeFee.id, {
          totalAmount: numericTotal,
          installments: updatedInstallments,
        });
      } else {
        const updatedInstallments = syncInstallmentsWithPaid([], numericTotal, 0, todayIso());
        savedFee = await addFeeRecord({
          studentId: selectedStudentObj.id,
          term: termName,
          courseSlug: activeCourseObj?.courseSlug || selectedStudentObj.batch,
          totalAmount: numericTotal,
          amountPaid: 0,
          dueDate: `${selectedYear !== "all" ? selectedYear : new Date().getFullYear()}-12-31`,
          installments: updatedInstallments,
          paymentHistory: [],
          academicYear:
            selectedYear !== "all" ? selectedYear : getRecordAcademicYear(selectedStudentObj),
        });
      }

      if (savedFee && Number(savedFee.totalAmount) !== numericTotal) {
        throw new Error(
          "Backend server did not save the updated Total fee (the live backend server may still be running an older deployment). Please redeploy/restart the backend server."
        );
      }

      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `updated total fee to ${formatINR(numericTotal)} for ${selectedStudentObj.name}`,
      });
      setFeedback({ type: "success", text: `Total fee updated to ${formatINR(numericTotal)} for ${selectedStudentObj.name}.` });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to update total fee." });
    } finally {
      setSaving(false);
    }
  };

  // Submit payment after clicking PAY NOW
  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!selectedStudentObj) return;

    const amt = Number(payAmount);
    if (!payDate) {
      setFeedback({ type: "error", text: "Please choose the payment Date." });
      return;
    }
    if (!amt || amt <= 0) {
      setFeedback({ type: "error", text: "Please enter a valid payment Amount greater than 0." });
      return;
    }
    if (numericTotal <= 0) {
      setFeedback({ type: "error", text: "Please enter a valid Total fee amount first." });
      return;
    }
    if (numericTotal < numericPaid) {
      setFeedback({
        type: "error",
        text: `Total fee (${formatINR(numericTotal)}) cannot be less than already paid amount (${formatINR(numericPaid)}).`,
      });
      return;
    }
    if (amt > numericRemaining) {
      setFeedback({
        type: "error",
        text: `Payment amount (${formatINR(amt)}) exceeds remaining fee balance (${formatINR(numericRemaining)}).`,
      });
      return;
    }
    if (payMode === "Online" && !payReferenceId.trim()) {
      setFeedback({ type: "error", text: "Please enter the Reference ID for Online payment." });
      return;
    }
    if (payMode === "Cheque" && (!payChequeNo.trim() || !payBankName.trim())) {
      setFeedback({ type: "error", text: "Please enter both Cheque No and Bank Name for Cheque payment." });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const paymentEntry = {
        id: genPaymentId(),
        date: payDate,
        amount: amt,
        mode: payMode,
        remark: payRemark.trim(),
        referenceId: payMode === "Online" ? payReferenceId.trim() : "",
        chequeNo: payMode === "Cheque" ? payChequeNo.trim() : "",
        bankName: payMode === "Cheque" ? payBankName.trim() : "",
        recordedBy: profile?.name || "Staff",
        recordedAt: Date.now(),
      };

      const newPaid = numericPaid + amt;
      const existingHistory = Array.isArray(activeFee?.paymentHistory) ? [...activeFee.paymentHistory] : [];

      // Preserve any historical paid amount recorded before paymentHistory tracking existed
      const recordedHistorySum = existingHistory.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      if (numericPaid > recordedHistorySum && existingHistory.length === 0) {
        existingHistory.push({
          id: genPaymentId(),
          date: activeFee?.createdAt ? new Date(activeFee.createdAt).toISOString().slice(0, 10) : payDate,
          amount: numericPaid,
          mode: "Cash",
          remark: "Previous / Opening paid balance",
          referenceId: "",
          chequeNo: "",
          bankName: "",
          recordedBy: "System",
          recordedAt: activeFee?.createdAt || Date.now() - 1000,
        });
      }

      const nextHistory = [...existingHistory, paymentEntry];
      const nextInstallments = syncInstallmentsWithPaid(
        activeFee?.installments,
        numericTotal,
        newPaid,
        payDate
      );

      const termName = isSelectedCommerce
        ? "Annual Tuition Fees"
        : activeCourseObj
        ? `${activeCourseObj.courseName} Course Fee`
        : activeFee?.term || `${selectedStudentObj.class || "Course"} Fee`;

      const modeInfo =
        payMode === "Online"
          ? `Online (Ref: ${payReferenceId.trim()})`
          : payMode === "Cheque"
          ? `Cheque (#${payChequeNo.trim()}, ${payBankName.trim()})`
          : "Cash";

      let savedFee = null;
      if (activeFee) {
        savedFee = await updateFeeRecord(activeFee.id, {
          totalAmount: numericTotal,
          amountPaid: newPaid,
          paymentHistory: nextHistory,
          installments: nextInstallments,
          notes: payRemark.trim()
            ? `Last payment (${payDate}): ${formatINR(amt)} via ${modeInfo} — ${payRemark.trim()}`
            : activeFee.notes,
        });
      } else {
        savedFee = await addFeeRecord({
          studentId: selectedStudentObj.id,
          term: termName,
          courseSlug: activeCourseObj?.courseSlug || selectedStudentObj.batch,
          totalAmount: numericTotal,
          amountPaid: newPaid,
          dueDate: `${selectedYear !== "all" ? selectedYear : new Date().getFullYear()}-12-31`,
          notes: payRemark.trim()
            ? `Payment (${payDate}): ${formatINR(amt)} via ${modeInfo} — ${payRemark.trim()}`
            : `Payment recorded via ${modeInfo}`,
          installments: nextInstallments,
          paymentHistory: nextHistory,
          academicYear:
            selectedYear !== "all" ? selectedYear : getRecordAcademicYear(selectedStudentObj),
        });
      }

      if (
        savedFee &&
        (Number(savedFee.totalAmount) !== numericTotal ||
          Number(savedFee.amountPaid) !== newPaid ||
          !Array.isArray(savedFee.paymentHistory) ||
          savedFee.paymentHistory.length < nextHistory.length)
      ) {
        throw new Error(
          "Backend server did not save this payment (the live backend server is still running an outdated version that ignores fee updates). Please redeploy/restart the backend server and try again."
        );
      }

      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `recorded ${formatINR(amt)} fee payment (${modeInfo}) for ${selectedStudentObj.name}`,
      });

      setShowPayNow(false);
      setPayAmount("");
      setPayRemark("");
      setPayReferenceId("");
      setPayChequeNo("");
      setPayBankName("");
      setFeedback({
        type: "success",
        text: `Payment of ${formatINR(amt)} recorded for ${selectedStudentObj.name} via ${modeInfo}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to save payment." });
    } finally {
      setSaving(false);
    }
  };

  // Merge legacy duplicate fee records if any exist from previous bug
  const handleMergeDuplicateFees = async () => {
    if (!selectedStudentObj || matchingFeesForSelection.length <= 1) return;
    if (
      !window.confirm(
        `Merge ${matchingFeesForSelection.length} duplicate fee entries for ${selectedStudentObj.name} into a single clean record?`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      const primary = matchingFeesForSelection[0];
      const extras = matchingFeesForSelection.slice(1);

      const mergedHistory = [];
      const seenIds = new Set();
      matchingFeesForSelection.forEach((f) => {
        const hist = Array.isArray(f.paymentHistory) ? f.paymentHistory : [];
        if (hist.length > 0) {
          hist.forEach((h) => {
            if (!seenIds.has(h.id)) {
              seenIds.add(h.id);
              mergedHistory.push(h);
            }
          });
        } else if (Number(f.amountPaid || 0) > 0) {
          mergedHistory.push({
            id: genPaymentId(),
            date: f.createdAt ? new Date(f.createdAt).toISOString().slice(0, 10) : todayIso(),
            amount: Number(f.amountPaid || 0),
            mode: "Cash",
            remark: f.notes || "Merged previous payment",
            recordedBy: "System",
            recordedAt: f.createdAt || Date.now(),
          });
        }
      });

      const mergedPaid = mergedHistory.reduce((s, h) => s + (Number(h.amount) || 0), 0);
      const mergedTotal = Math.max(
        ...matchingFeesForSelection.map((f) => Number(f.totalAmount) || 0),
        mergedPaid
      );
      const syncedInst = syncInstallmentsWithPaid(primary.installments, mergedTotal, mergedPaid, todayIso());

      await updateFeeRecord(primary.id, {
        totalAmount: mergedTotal,
        amountPaid: mergedPaid,
        paymentHistory: mergedHistory,
        installments: syncedInst,
      });

      for (const extra of extras) {
        await deleteFeeRecord(extra.id);
      }

      setFeedback({
        type: "success",
        text: `Merged ${matchingFeesForSelection.length} duplicate entries for ${selectedStudentObj.name} cleanly.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to merge duplicates." });
    } finally {
      setSaving(false);
    }
  };

  // Delete a specific payment transaction from payment history
  const handleDeletePaymentEntry = async (feeRecord, paymentId) => {
    const owner = findStudentForFee(feeRecord, students);
    if (
      !window.confirm(
        `Remove this payment entry for ${owner?.name || "this student"}? Paid and Remaining balances will recalculate automatically.`
      )
    ) {
      return;
    }
    try {
      const existingHistory = Array.isArray(feeRecord.paymentHistory) ? feeRecord.paymentHistory : [];
      const targetPayment = existingHistory.find((p) => p.id === paymentId);
      const updatedHistory = existingHistory.filter((p) => p.id !== paymentId);

      const newPaid =
        updatedHistory.length > 0
          ? updatedHistory.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
          : Math.max(0, Number(feeRecord.amountPaid || 0) - Number(targetPayment?.amount || 0));

      const updatedInstallments = syncInstallmentsWithPaid(
        feeRecord.installments,
        feeRecord.totalAmount,
        newPaid,
        todayIso()
      );

      const savedFee = await updateFeeRecord(feeRecord.id, {
        amountPaid: newPaid,
        paymentHistory: updatedHistory,
        installments: updatedInstallments,
      });

      if (savedFee && Number(savedFee.amountPaid) !== newPaid) {
        throw new Error(
          "Backend server did not save payment deletion. Please redeploy/restart the backend server."
        );
      }

      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `deleted a ${formatINR(targetPayment?.amount || 0)} payment history entry for ${owner?.name || "student"}`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: "Failed to delete payment entry: " + err.message });
    }
  };

  const handleDeleteFeeRecord = async (feeRecord) => {
    const owner = findStudentForFee(feeRecord, students);
    if (
      !window.confirm(
        `Delete the fee record "${feeRecord.term || "Fees"}" for ${owner?.name || "this student"}?`
      )
    ) {
      return;
    }
    await deleteFeeRecord(feeRecord.id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted fee record "${feeRecord.term || "Fees"}" for ${owner?.name || "student"}`,
    });
  };

  // Build flat chronological payment history rows
  const allPaymentHistoryRows = useMemo(() => {
    const sourceFees =
      selectedStudentObj && historyScope === "selected" ? matchingFeesForSelection : visibleFees;

    const rows = [];
    sourceFees.forEach((fee) => {
      const owner = findStudentForFee(fee, students);
      const hist = Array.isArray(fee.paymentHistory) ? fee.paymentHistory : [];
      const histSum = hist.reduce((s, p) => s + (Number(p.amount) || 0), 0);

      hist.forEach((p) => {
        rows.push({
          ...p,
          feeRecord: fee,
          student: owner,
          term: fee.term || "Annual Tuition Fees",
          canDelete: true,
        });
      });

      // Fallback row if amountPaid > recorded history (e.g. legacy fee records without paymentHistory array)
      const unaccountedPaid = Math.max(0, Number(fee.amountPaid || 0) - histSum);
      if (unaccountedPaid > 0) {
        const insts = getFeeInstallments(fee);
        const firstPaidInst = insts.find((i) => Number(i.paidAmount) > 0 && i.paidDate);
        rows.push({
          id: `legacy_${fee.id}`,
          date:
            firstPaidInst?.paidDate ||
            (fee.createdAt ? new Date(fee.createdAt).toISOString().slice(0, 10) : "—"),
          amount: unaccountedPaid,
          mode: "Cash",
          remark: fee.notes || "Recorded payment balance",
          referenceId: "",
          chequeNo: "",
          bankName: "",
          recordedBy: "Prior Record",
          recordedAt: fee.createdAt || 0,
          feeRecord: fee,
          student: owner,
          term: fee.term || "Annual Tuition Fees",
          canDelete: false,
        });
      }
    });

    return rows.sort((a, b) => {
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return (b.recordedAt || 0) - (a.recordedAt || 0);
    });
  }, [selectedStudentObj, historyScope, matchingFeesForSelection, visibleFees, students]);

  // Summary metrics across visibleFees
  const pendingFees = useMemo(() => visibleFees.filter((f) => feeStatus(f) !== "Paid"), [visibleFees]);
  const paidFees = useMemo(() => visibleFees.filter((f) => feeStatus(f) === "Paid"), [visibleFees]);
  const totalBilled = useMemo(
    () => visibleFees.reduce((sum, f) => sum + Number(f.totalAmount || 0), 0),
    [visibleFees]
  );
  const totalCollected = useMemo(
    () => visibleFees.reduce((sum, f) => sum + Number(f.amountPaid || 0), 0),
    [visibleFees]
  );
  const totalRemainingAll = Math.max(0, totalBilled - totalCollected);

  // Detect duplicate fee records per student+term for badge warning
  const duplicateFeeIds = useMemo(() => {
    const seen = new Map();
    const dupes = new Set();
    visibleFees.forEach((f) => {
      const owner = findStudentForFee(f, students);
      if (!owner) return;
      const isComm = isCommerceStudentRecord(owner, profile?.institute);
      const key = isComm
        ? `${owner.id}::commerce`
        : `${owner.id}::${(f.courseSlug || f.term || "course").toLowerCase()}`;
      if (seen.has(key)) {
        dupes.add(f.id);
      } else {
        seen.set(key, f.id);
      }
    });
    return dupes;
  }, [visibleFees, students, profile?.institute]);

  const handleExportFeesExcel = () => {
    const headers = [
      "Date",
      "Student Name",
      "Roll No",
      "Fee Particulars",
      "Amount Paid (₹)",
      "Mode",
      "Reference / Cheque Details",
      "Remark",
      "Recorded By",
    ];
    const rows = allPaymentHistoryRows.map((r) => [
      r.date || "—",
      r.student?.name || "Unknown",
      r.student?.rollNumber || r.student?.studentId || "—",
      r.term,
      r.amount,
      r.mode,
      r.mode === "Online"
        ? `Ref ID: ${r.referenceId || "—"}`
        : r.mode === "Cheque"
        ? `Cheque #${r.chequeNo || "—"} (${r.bankName || "—"})`
        : "Cash",
      r.remark || "—",
      r.recordedBy || "Staff",
    ]);
    exportToExcelCSV(`Shreeji_Payment_History_${Date.now()}`, headers, rows);
  };

  const handleExportFeesPdf = () => {
    const headers = [
      "Date",
      "Student",
      "Roll No",
      "Particulars",
      "Amount",
      "Mode",
      "Ref / Cheque Details",
      "Remark",
    ];
    const rows = allPaymentHistoryRows.map((r) => [
      r.date || "—",
      r.student?.name || "Unknown",
      r.student?.rollNumber || r.student?.studentId || "—",
      r.term,
      formatINR(r.amount),
      r.mode,
      r.mode === "Online"
        ? `Ref: ${r.referenceId || "—"}`
        : r.mode === "Cheque"
        ? `Chq #${r.chequeNo || "—"} (${r.bankName || "—"})`
        : "Cash",
      r.remark || "—",
    ]);
    printReportAsPdf({
      title: "Student Fees & Payment History",
      subtitle: `Session: ${selectedYear === "all" ? "All Sessions" : selectedYear}`,
      badge: `${allPaymentHistoryRows.length} Payments`,
      headers,
      rows,
      summaryKpis: [
        { label: "Total Billed", value: formatINR(totalBilled) },
        { label: "Total Collected", value: formatINR(totalCollected), color: "green" },
        { label: "Total Remaining Due", value: formatINR(totalRemainingAll), color: "red" },
        { label: "Pending Accounts", value: pendingFees.length, color: "red" },
      ],
    });
  };

  const displayedOverviewFees =
    statusTab === "pending" ? pendingFees : statusTab === "paid" ? paidFees : visibleFees;

  return (
    <div className="flex flex-col gap-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
              Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
              {visibleStudents.length} Students
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Fees Management</h1>
          <p className="text-text-muted mt-0.5 text-sm">
            Filter by class &amp; batch, collect student fees by Cash, Cheque, or Online, and view payment history.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportFeesExcel}
            className="px-3.5 py-2 rounded-md bg-white border border-surface-border hover:bg-surface-soft text-text-heading font-semibold text-xs shadow-2xs transition-colors flex items-center gap-1.5"
          >
            <span>📊</span>
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportFeesPdf}
            className="px-3.5 py-2 rounded-md bg-white border border-surface-border hover:bg-surface-soft text-text-heading font-semibold text-xs shadow-2xs transition-colors flex items-center gap-1.5"
          >
            <span>📄</span>
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-primary-red"
          }`}
        >
          <span>
            {feedback.type === "success" ? "✅ " : "⚠️ "}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            className="text-xs font-bold hover:opacity-75"
          >
            ✕
          </button>
        </div>
      )}

      {/* =========================================================================
          1. FILTER BY CLASS AND BATCH
          ========================================================================= */}
      <div className="bg-white rounded-lg shadow-card p-6 border border-surface-border flex flex-col gap-3">
        <h2 className="font-heading font-semibold text-lg text-text-heading">
          Filter by Class and Batch
        </h2>
        <ClassBatchSelect
          students={staffStudents}
          classValue={filterClass}
          batchValue={filterBatch}
          onClassChange={setFilterClass}
          onBatchChange={setFilterBatch}
          institute={profile?.institute !== "all" ? profile?.institute : undefined}
          classLabel={profile?.institute === "computer" ? "Course" : "Class"}
          batchLabel="Batch"
          allOptionLabel={profile?.institute === "computer" ? "All Courses" : "All Classes"}
        />
      </div>

      {/* =========================================================================
          2. FEES & PAY NOW CARD (Matches uploaded sketch layout)
          ========================================================================= */}
      <div className="bg-white rounded-lg shadow-card p-6 border border-surface-border flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-heading font-semibold text-lg text-text-heading">Fees</h2>
          {selectedStudentObj && (
            <span className="text-xs font-semibold px-3 py-1 rounded-pill bg-primary-lightred text-primary-red">
              {isSelectedCommerce
                ? "Annual Tuition Fees"
                : activeCourseObj
                ? `${activeCourseObj.courseName} Course Fee`
                : activeFee?.term || "Course Fee"}
            </span>
          )}
        </div>

        {/* Multi-Course selector if Computer student has 2+ courses */}
        {selectedStudentObj && !isSelectedCommerce && selectedStudentObj.courses?.length > 1 && (
          <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-md flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-text-heading">
              🎓 Select Course ({selectedStudentObj.courses.length} Enrolled):
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {selectedStudentObj.courses.map((c) => {
                const isActive = activeCourseObj?.courseSlug === c.courseSlug;
                return (
                  <button
                    key={c.courseSlug}
                    type="button"
                    onClick={() => {
                      setSelectedCourseSlug(c.courseSlug);
                      setShowPayNow(false);
                    }}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-pill transition-all ${
                      isActive
                        ? "bg-brand-blue text-white shadow-xs"
                        : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
                    }`}
                  >
                    {c.courseName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Duplicate warning & 1-click merge for any legacy glitched records */}
        {hasDuplicateFeesForSelection && (
          <div className="p-3.5 rounded-md bg-amber-50 border border-amber-300 flex items-center justify-between flex-wrap gap-3 text-xs text-amber-900">
            <span>
              ⚠️ Found <strong>{matchingFeesForSelection.length}</strong> duplicate fee entries for{" "}
              <strong>{selectedStudentObj?.name}</strong> from earlier edits.
            </span>
            <button
              type="button"
              onClick={handleMergeDuplicateFees}
              disabled={saving}
              className="px-3 py-1.5 rounded bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs cursor-pointer"
            >
              Merge Duplicate Entries
            </button>
          </div>
        )}

        {/* 4-Column Row: Student | Total | Paid | Remaining */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-text-heading">Student</span>
            <select
              value={selectedStudentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            >
              <option value="">Select student...</option>
              {visibleStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.rollNumber || s.studentId || "—"})
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-text-heading">Total</span>
              {isTotalModified && (
                <button
                  type="button"
                  onClick={handleSaveTotalOnly}
                  disabled={saving}
                  className="text-[11px] font-bold text-primary-red hover:underline cursor-pointer"
                >
                  Save Total
                </button>
              )}
            </div>
            <input
              type="number"
              min="0"
              disabled={!selectedStudentObj}
              value={totalInput}
              onChange={(e) => setTotalInput(e.target.value)}
              placeholder="0"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm font-bold text-text-heading bg-white focus:outline-none focus:ring-2 focus:ring-primary-red/30 disabled:bg-surface-soft disabled:text-text-muted"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-text-heading">Paid</span>
            <div className="rounded-sm border border-surface-border bg-emerald-50/50 px-3.5 py-2.5 text-sm font-bold text-status-success">
              {selectedStudentObj ? formatINR(numericPaid) : "₹0"}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-text-heading">Remaining</span>
            <div
              className={`rounded-sm border px-3.5 py-2.5 text-sm font-bold ${
                !selectedStudentObj
                  ? "border-surface-border bg-surface-soft text-text-muted"
                  : numericRemaining > 0
                  ? "border-red-200 bg-red-50 text-primary-red"
                  : "border-emerald-200 bg-emerald-50 text-status-success"
              }`}
            >
              {selectedStudentObj ? formatINR(numericRemaining) : "₹0"}
            </div>
          </div>
        </div>

        {/* PAY NOW Button Row (right-aligned under Remaining, per sketch) */}
        <div className="flex items-center justify-end gap-3">
          {selectedStudentObj && numericTotal > 0 && numericRemaining === 0 && (
            <span className="text-xs font-bold px-3 py-1.5 rounded-pill bg-emerald-50 text-status-success border border-emerald-200">
              ✅ Fully Paid
            </span>
          )}
          <Button
            type="button"
            variant="primary"
            onClick={handleOpenPayNow}
            disabled={!selectedStudentObj || (numericTotal > 0 && numericRemaining === 0)}
            className="px-7 py-2.5 font-bold tracking-wide uppercase shadow-sm"
          >
            PAY NOW
          </Button>
        </div>

        {/* =====================================================================
            "After clicking Pay Now" Divider & Payment Entry Section
            ===================================================================== */}
        {showPayNow && selectedStudentObj && (
          <>
            <div className="border-t-2 border-slate-200 pt-5 mt-1" />

            <form onSubmit={handleConfirmPayment} className="flex flex-col gap-5 bg-surface-soft/50 p-5 rounded-lg border border-surface-border">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-heading font-bold text-base text-text-heading">
                    Payment Details — {selectedStudentObj.name}
                  </h3>
                  <p className="text-xs text-text-muted">
                    Remaining balance: <strong className="text-primary-red">{formatINR(numericRemaining)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPayNow(false)}
                  className="text-xs font-semibold text-text-muted hover:text-text-heading px-2.5 py-1 rounded hover:bg-white"
                >
                  ✕ Close
                </button>
              </div>

              {/* Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-text-heading">Date *</span>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                {/* Amount */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-text-heading">Amount (₹) *</span>
                  <input
                    type="number"
                    min="1"
                    max={numericRemaining > 0 ? numericRemaining : undefined}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm font-bold text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                {/* Mode: Cash | Cheque | Online */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-text-heading">Mode *</span>
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value)}
                    className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm font-semibold text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online">Online</option>
                  </select>
                </label>
              </div>

              {/* Conditional Mode Fields per Sketch */}
              {payMode === "Cash" && (
                <div className="grid grid-cols-1 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-text-heading">Remark</span>
                    <input
                      type="text"
                      value={payRemark}
                      onChange={(e) => setPayRemark(e.target.value)}
                      placeholder="Enter cash payment remark (optional)"
                      className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                </div>
              )}

              {payMode === "Online" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-text-heading">Remark</span>
                    <input
                      type="text"
                      value={payRemark}
                      onChange={(e) => setPayRemark(e.target.value)}
                      placeholder="e.g. GPay / PhonePe / NEFT remark"
                      className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-text-heading">Reference ID *</span>
                    <input
                      type="text"
                      required
                      value={payReferenceId}
                      onChange={(e) => setPayReferenceId(e.target.value)}
                      placeholder="Enter UPI / Transaction Reference ID"
                      className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                </div>
              )}

              {payMode === "Cheque" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-text-heading">Cheque No *</span>
                    <input
                      type="text"
                      required
                      value={payChequeNo}
                      onChange={(e) => setPayChequeNo(e.target.value)}
                      placeholder="Enter Cheque Number"
                      className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-text-heading">Bank Name *</span>
                    <input
                      type="text"
                      required
                      value={payBankName}
                      onChange={(e) => setPayBankName(e.target.value)}
                      placeholder="Enter Bank Name"
                      className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-text-heading">Remark</span>
                    <input
                      type="text"
                      value={payRemark}
                      onChange={(e) => setPayRemark(e.target.value)}
                      placeholder="Enter cheque remark (optional)"
                      className="rounded-sm border border-surface-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Recording Payment..." : "Confirm Payment"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPayNow(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* =========================================================================
          3. BELOW EVERYTHING: HISTORY OF STUDENT PAYMENT
          ========================================================================= */}
      <div className="bg-white rounded-lg shadow-card border border-surface-border overflow-hidden">
        <div className="px-6 py-4 bg-surface-soft border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-lg text-text-heading">
              History of Student Payment
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              {selectedStudentObj && historyScope === "selected"
                ? `Showing all payments recorded for ${selectedStudentObj.name}`
                : `Showing all payments across filtered students (${allPaymentHistoryRows.length} entries)`}
            </p>
          </div>

          {selectedStudentObj && (
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-surface-border">
              <button
                type="button"
                onClick={() => setHistoryScope("selected")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  historyScope === "selected"
                    ? "bg-primary-red text-white shadow-2xs"
                    : "text-text-muted hover:text-text-heading"
                }`}
              >
                {selectedStudentObj.name}
              </button>
              <button
                type="button"
                onClick={() => setHistoryScope("all")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  historyScope === "all"
                    ? "bg-primary-red text-white shadow-2xs"
                    : "text-text-muted hover:text-text-heading"
                }`}
              >
                All Students
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft/60 text-left text-xs font-semibold text-text-muted uppercase tracking-wider border-b border-surface-border">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Course / Fee</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3">Reference / Cheque &amp; Remark</th>
                <th className="px-5 py-3">Recorded By</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {allPaymentHistoryRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-text-muted text-sm">
                    {selectedStudentObj && historyScope === "selected"
                      ? `No payment transactions recorded yet for ${selectedStudentObj.name}. Click "PAY NOW" above to record a payment.`
                      : "No payment transactions recorded yet for this class/batch."}
                  </td>
                </tr>
              ) : (
                allPaymentHistoryRows.map((row) => (
                  <tr key={`${row.feeRecord?.id}_${row.id}`} className="hover:bg-surface-soft/40 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs text-text-heading">
                      {row.date || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-text-heading">
                        {row.student?.name || "Unknown"}
                      </div>
                      <div className="text-[11px] font-mono text-text-muted">
                        Roll: {row.student?.rollNumber || row.student?.studentId || "—"}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-text-body">
                      {row.term}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-status-success whitespace-nowrap">
                      {formatINR(row.amount)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          modeBadgeStyles[row.mode] || "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {row.mode || "Cash"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-text-body">
                      {row.mode === "Online" && row.referenceId && (
                        <div className="font-mono font-semibold text-blue-800">
                          Ref ID: {row.referenceId}
                        </div>
                      )}
                      {row.mode === "Cheque" && (
                        <div className="font-mono font-semibold text-amber-900">
                          Cheque #{row.chequeNo || "—"} {row.bankName ? `· ${row.bankName}` : ""}
                        </div>
                      )}
                      <div className="text-text-muted">
                        {row.remark ? row.remark : row.mode === "Cash" ? "—" : ""}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-text-muted whitespace-nowrap">
                      {row.recordedBy || "Staff"}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {row.canDelete ? (
                        <button
                          type="button"
                          onClick={() => handleDeletePaymentEntry(row.feeRecord, row.id)}
                          className="text-xs font-semibold text-primary-red hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      ) : (
                        <span className="text-[11px] text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
          4. STUDENT FEE BALANCES OVERVIEW (Quick Select & Status Summary)
          ========================================================================= */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-heading font-bold text-lg text-text-heading">
              Student Fee Balances ({visibleFees.length})
            </h2>
            <p className="text-xs text-text-muted">
              Total Billed: <strong className="text-text-heading">{formatINR(totalBilled)}</strong> &bull; Collected:{" "}
              <strong className="text-status-success">{formatINR(totalCollected)}</strong> &bull; Remaining:{" "}
              <strong className="text-primary-red">{formatINR(totalRemainingAll)}</strong>
            </p>
          </div>

          <div className="flex border-b border-surface-border gap-2">
            <button
              type="button"
              onClick={() => setStatusTab("all")}
              className={`px-3.5 py-1.5 text-xs font-semibold border-b-2 transition-colors ${
                statusTab === "all"
                  ? "border-primary-red text-primary-red font-bold"
                  : "border-transparent text-text-muted hover:text-text-heading"
              }`}
            >
              All ({visibleFees.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusTab("pending")}
              className={`px-3.5 py-1.5 text-xs font-semibold border-b-2 transition-colors ${
                statusTab === "pending"
                  ? "border-primary-red text-primary-red font-bold"
                  : "border-transparent text-text-muted hover:text-text-heading"
              }`}
            >
              Pending ({pendingFees.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusTab("paid")}
              className={`px-3.5 py-1.5 text-xs font-semibold border-b-2 transition-colors ${
                statusTab === "paid"
                  ? "border-emerald-600 text-emerald-700 font-bold"
                  : "border-transparent text-text-muted hover:text-text-heading"
              }`}
            >
              Paid ({paidFees.length})
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-card overflow-hidden border border-surface-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-soft text-left text-xs font-semibold text-text-heading uppercase tracking-wider">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Roll No.</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Paid</th>
                  <th className="px-5 py-3">Remaining</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {displayedOverviewFees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-text-muted text-sm">
                      No fee records in this category. Select a student above to configure or pay fees.
                    </td>
                  </tr>
                ) : (
                  displayedOverviewFees.map((f) => {
                    const owner = findStudentForFee(f, students);
                    const status = feeStatus(f);
                    const remaining = Math.max(0, Number(f.totalAmount || 0) - Number(f.amountPaid || 0));
                    const isDupe = duplicateFeeIds.has(f.id);

                    return (
                      <tr key={f.id} className="hover:bg-surface-soft/40 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-text-heading flex items-center gap-2 flex-wrap">
                            <span>{owner?.name || "Unknown"}</span>
                            {isDupe && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                                Duplicate
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-primary-red font-medium">
                            {f.term || "Annual Tuition Fees"}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-text-muted">
                          {owner?.rollNumber || owner?.studentId || "—"}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-text-heading">
                          {formatINR(f.totalAmount)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-status-success">
                          {formatINR(f.amountPaid)}
                        </td>
                        <td className="px-5 py-3.5 font-bold">
                          <span
                            className={`px-2.5 py-0.5 rounded text-xs ${
                              remaining > 0
                                ? "bg-red-50 text-primary-red border border-red-200"
                                : "bg-emerald-50 text-status-success border border-emerald-200"
                            }`}
                          >
                            {formatINR(remaining)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`text-xs font-semibold rounded-pill px-3 py-1 ${statusStyles[status]}`}>
                            {status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {owner && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectStudent(owner.id);
                                if (f.courseSlug) setSelectedCourseSlug(f.courseSlug);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="text-primary-red font-semibold hover:underline mr-3 text-xs cursor-pointer"
                            >
                              Select
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteFeeRecord(f)}
                            className="text-text-muted font-medium hover:text-primary-red hover:underline text-xs cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
