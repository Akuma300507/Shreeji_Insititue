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

function getOrdinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const defaultInstallments = (count = 2, total = 0, baseDueDate = "") => {
  const c = Math.max(1, Number(count) || 2);
  const tot = Number(total) || 0;
  const part = tot > 0 ? Math.round(tot / c) : "";
  const now = new Date();

  return Array.from({ length: c }, (_, i) => {
    let due = baseDueDate;
    if (!due) {
      const d = new Date(now.getFullYear(), now.getMonth() + (i + 1) * 2, 15);
      due = d.toISOString().slice(0, 10);
    }
    const amt = i === c - 1 && tot > 0 ? tot - part * (c - 1) : part;
    return {
      id: `inst-${i + 1}`,
      name: `${getOrdinal(i + 1)} Installment`,
      amount: amt,
      paidAmount: "0",
      dueDate: due,
      paidDate: "",
      status: "Due",
    };
  });
};

const emptyForm = {
  studentId: "",
  term: "Annual Tuition Fees",
  totalAmount: "",
  amountPaid: "0",
  dueDate: "",
  paidDate: todayIso(),
  payNowInstallment: "none", // "none" | "inst-1" | "inst-2" ... | "all"
  notes: "",
  installmentCount: 2,
  installments: defaultInstallments(2, 0),
  admissionFeeSource: null,
};

const statusStyles = {
  Paid: "bg-status-success/10 text-status-success",
  "Partially Paid": "bg-status-gold/10 text-status-gold",
  Due: "bg-surface-soft text-text-body",
  Overdue: "bg-primary-lightred text-primary-red",
};

function formatINR(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

export default function TeacherFees() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [admittedStudents, setAdmittedStudents] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filterClass, setFilterClass] = useState("all");
  const [filterBatch, setFilterBatch] = useState("all");
  const [statusTab, setStatusTab] = useState("all"); // "all" | "pending" | "paid"
  const [expandedFeeId, setExpandedFeeId] = useState(null);

  useEffect(() => watchAllStudents(setStudents), []);
  useEffect(() => watchAllFees(setFees), []);
  useEffect(() => watchAdmittedStudents(setAdmittedStudents), []);
  useEffect(() => watchAdmissions(setAdmissions), []);

  const staffStudents = React.useMemo(() => {
    const instStudents = filterStudentsByInstitute(students, profile?.institute);
    if (selectedYear && selectedYear !== "all") {
      return instStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear));
    }
    return instStudents;
  }, [students, profile?.institute, selectedYear]);

  const studentName = (id) =>
    students.find((s) => s.id === id || s.uid === id || s.studentId === id)?.name || "Unknown";
  const studentRoll = (id) => {
    const s = students.find((st) => st.id === id || st.uid === id || st.studentId === id);
    return s?.studentId || s?.rollNumber || "—";
  };

  const visibleStudents = filterByClassBatch(staffStudents, filterClass, filterBatch);
  const visibleStudentIds = useMemo(() => {
    const set = new Set();
    visibleStudents.forEach((s) => {
      if (s.id) set.add(s.id);
      if (s.uid) set.add(s.uid);
      if (s.studentId) set.add(s.studentId);
    });
    return set;
  }, [visibleStudents]);
  const visibleFees = fees.filter((f) => visibleStudentIds.has(f.studentId));

  const pendingFees = useMemo(() => {
    return visibleFees.filter((f) => feeStatus(f) !== "Paid");
  }, [visibleFees]);

  const paidFees = useMemo(() => {
    return visibleFees.filter((f) => feeStatus(f) === "Paid");
  }, [visibleFees]);

  const totalBilled = useMemo(() => {
    return visibleFees.reduce((sum, f) => sum + Number(f.totalAmount || 0), 0);
  }, [visibleFees]);

  const totalCollected = useMemo(() => {
    return visibleFees.reduce((sum, f) => sum + Number(f.amountPaid || 0), 0);
  }, [visibleFees]);

  const totalRemaining = useMemo(() => {
    return Math.max(0, totalBilled - totalCollected);
  }, [totalBilled, totalCollected]);

  // Helper to resolve admission fees for student
  const getAdmissionFeeForStudent = (student, specificCourseSlug) => {
    if (!student) return { fee: 0, source: null };

    if (specificCourseSlug) {
      if (specificCourseSlug.includes("web")) return { fee: 25000, source: "Web Development Standard Course Fee" };
      if (specificCourseSlug.includes("python")) return { fee: 20000, source: "Python Programming Standard Course Fee" };
      if (specificCourseSlug.includes("graphic")) return { fee: 18000, source: "Graphic Design Standard Course Fee" };
      if (specificCourseSlug.includes("tally")) return { fee: 15000, source: "Tally Prime Standard Course Fee" };
      if (specificCourseSlug.includes("ccc")) return { fee: 6000, source: "CCC Standard Course Fee" };
      if (specificCourseSlug.includes("react")) return { fee: 20000, source: "React JS Standard Course Fee" };
      if (specificCourseSlug.includes("java")) return { fee: 22000, source: "Java Programming Standard Course Fee" };
      if (specificCourseSlug.includes("excel")) return { fee: 10000, source: "Advance Excel Standard Course Fee" };
    }

    // 1. Search in admittedStudents collection
    const adm = admittedStudents.find(
      (a) =>
        (a.studentId && (a.studentId === student.studentId || a.studentId === student.rollNumber)) ||
        (a.rollNumber && (a.rollNumber === student.rollNumber || a.rollNumber === student.studentId)) ||
        (a.email && (a.email || "").toLowerCase() === (student.email || "").toLowerCase()) ||
        (a.mobile && a.mobile === student.mobile) ||
        (a.fullName && (a.fullName || "").toLowerCase() === (student.name || "").toLowerCase())
    );

    if (adm) {
      const fee = Number(adm.courseTotalFees || adm.totalFee || adm.totalFees || 0);
      if (fee > 0) {
        return { fee, source: `Admission Record (${adm.programName || adm.rollNumber || "Enrolled"})` };
      }
    }

    // 2. Search in online registrations/admissions
    const reg = admissions.find(
      (a) =>
        (a.email && (a.email || "").toLowerCase() === (student.email || "").toLowerCase()) ||
        (a.mobile && a.mobile === student.mobile) ||
        (a.fullName && (a.fullName || "").toLowerCase() === (student.name || "").toLowerCase())
    );

    if (reg) {
      const fee = Number(reg.courseTotalFees || reg.totalFee || reg.totalFees || 0);
      if (fee > 0) {
        return { fee, source: `Registration Record (${reg.programName || "Application"})` };
      }
    }

    // 3. Check student's own fee record
    if (student.fee?.total && Number(student.fee.total) > 0) {
      return { fee: Number(student.fee.total), source: "Student Profile Default" };
    }

    // 4. Default by course / institute
    const cls = (student.class || student.batch || "").toLowerCase();
    if (cls.includes("web")) return { fee: 25000, source: "Web Development Standard Course Fee" };
    if (cls.includes("python")) return { fee: 20000, source: "Python Programming Standard Course Fee" };
    if (cls.includes("graphic")) return { fee: 18000, source: "Graphic Design Standard Course Fee" };
    if (cls.includes("tally")) return { fee: 15000, source: "Tally Prime Standard Course Fee" };
    if (cls.includes("ccc")) return { fee: 6000, source: "CCC Standard Course Fee" };
    if (cls.includes("12th")) return { fee: 22000, source: "12th Commerce Annual Standard Fee" };
    if (cls.includes("11th")) return { fee: 20000, source: "11th Commerce Annual Standard Fee" };
    if (student.institute === "computer") return { fee: 25000, source: "Computer Institute Standard Fee" };
    return { fee: 22000, source: "Commerce Institute Standard Fee" };
  };

  // Student selection handler — auto-populates Total Amount from Admission Fees
  const handleStudentSelect = (studentId, requestedCourseSlug) => {
    if (!studentId) {
      setForm(emptyForm);
      setEditingId(null);
      return;
    }

    const sel = students.find((s) => s.id === studentId || s.uid === studentId || s.studentId === studentId);
    if (!sel) return;

    const isCommerce =
      sel.institute === "commerce" ||
      (sel.class && sel.class.toLowerCase().includes("commerce")) ||
      (sel.batch && sel.batch.toLowerCase().includes("commerce")) ||
      sel.email === "student@shreeji.com" ||
      sel.name === "Aarav Patel" ||
      profile?.institute === "commerce";

    // For Commerce students, check for an existing fee using all alias IDs
    const selAliases = new Set([sel.id, sel.uid, sel.studentId, sel.rollNumber].filter(Boolean));
    if (isCommerce) {
      selAliases.add("demo-student-1");
      selAliases.add("demo-std-1");
      selAliases.add("STU-COMM-2026-001");
      selAliases.add("12C-014");
      const existingFee = fees.find((f) => selAliases.has(f.studentId));
      if (existingFee && !editingId) {
        startEdit(existingFee);
        return;
      }
    }

    // For Computer students with multiple courses:
    let feeTerm = isCommerce ? "Annual Tuition Fees" : `${sel.class || "Course"} Course Fee`;
    let activeCourse = null;
    if (!isCommerce && Array.isArray(sel.courses) && sel.courses.length > 0) {
      activeCourse =
        sel.courses.find((c) => c.courseSlug === requestedCourseSlug) ||
        (filterClass !== "all" && sel.courses.find((c) => c.courseSlug === filterClass)) ||
        sel.courses[0];
      feeTerm = `${activeCourse.courseName} Course Fee`;

      // Check if a fee for THIS specific course already exists
      const existingCourseFee = fees.find((f) => {
        if (!selAliases.has(f.studentId)) return false;
        const t = (f.term || "").toLowerCase();
        return (
          t.includes(activeCourse.courseSlug) ||
          t.includes(activeCourse.courseName.toLowerCase()) ||
          (activeCourse.courseSlug.includes("web") && t.includes("web")) ||
          (activeCourse.courseSlug.includes("python") && t.includes("python"))
        );
      });

      if (existingCourseFee && (!editingId || editingId !== existingCourseFee.id)) {
        startEdit(existingCourseFee);
        return;
      }
    }

    const { fee, source } = getAdmissionFeeForStudent(sel, activeCourse?.courseSlug);
    const count = form.installmentCount || 2;
    const insts = defaultInstallments(count, fee);
    const finalDue = insts[insts.length - 1]?.dueDate || "";

    setForm({
      ...form,
      studentId: sel.id || studentId,
      selectedCourseSlug: activeCourse?.courseSlug || "",
      term: feeTerm,
      totalAmount: String(fee),
      amountPaid: "0",
      dueDate: finalDue,
      paidDate: todayIso(),
      payNowInstallment: "none",
      installmentCount: count,
      installments: insts,
      admissionFeeSource: source,
    });
  };

  const handleTotalAmountChange = (newTotal) => {
    setForm((prev) => ({
      ...prev,
      totalAmount: newTotal,
      admissionFeeSource: null, // manual override
    }));
  };

  const handleDivideEqually = () => {
    const tot = Number(form.totalAmount) || 0;
    const c = Math.max(1, form.installments.length || 1);
    const part = tot > 0 ? Math.floor(tot / c) : 0;

    const updated = form.installments.map((inst, i) => {
      const amt = i === c - 1 && tot > 0 ? tot - part * (c - 1) : part;
      const isPaid = inst.status === "Paid";
      return {
        ...inst,
        amount: amt,
        paidAmount: isPaid ? amt : inst.paidAmount,
      };
    });

    const newPaid = updated.reduce((sum, item) => sum + (Number(item.paidAmount) || 0), 0);
    setForm((prev) => ({
      ...prev,
      installments: updated,
      amountPaid: String(newPaid),
    }));
  };

  const handleInstallmentCountChange = (count) => {
    const c = Math.max(1, Number(count) || 1);
    let newInst = [...form.installments];

    if (c < newInst.length) {
      newInst = newInst.slice(0, c);
    } else if (c > newInst.length) {
      for (let i = newInst.length; i < c; i++) {
        const id = `inst-${i + 1}`;
        newInst.push({
          id,
          name: `${getOrdinal(i + 1)} Installment`,
          amount: "",
          paidAmount: 0,
          dueDate: form.dueDate || "",
          paidDate: "",
          status: "Due",
        });
      }
    }

    const newPaid = newInst.reduce((sum, item) => sum + (Number(item.paidAmount) || 0), 0);

    setForm({
      ...form,
      installmentCount: c,
      installments: newInst,
      amountPaid: String(newPaid),
    });
  };

  // Selector for "Which installment has to pay now"
  const handlePayNowSelect = (selectedOption) => {
    const pDate = form.paidDate || todayIso();

    const updated = form.installments.map((inst) => {
      if (selectedOption === "all") {
        return {
          ...inst,
          paidAmount: inst.amount,
          paidDate: inst.paidDate || pDate,
          status: "Paid",
        };
      }
      if (selectedOption === inst.id) {
        return {
          ...inst,
          paidAmount: inst.amount,
          paidDate: pDate,
          status: "Paid",
        };
      }
      if (selectedOption === "none") {
        // Reset to due
        return {
          ...inst,
          paidAmount: 0,
          paidDate: "",
          status: "Due",
        };
      }
      return inst;
    });

    const newPaid = updated.reduce((sum, item) => sum + (Number(item.paidAmount) || 0), 0);

    setForm({
      ...form,
      payNowInstallment: selectedOption,
      installments: updated,
      amountPaid: String(newPaid),
    });
  };

  const handlePaidDateChange = (newPaidDate) => {
    const updated = form.installments.map((inst) => {
      if (form.payNowInstallment === "all" || form.payNowInstallment === inst.id) {
        return { ...inst, paidDate: newPaidDate };
      }
      return inst;
    });

    setForm({
      ...form,
      paidDate: newPaidDate,
      installments: updated,
    });
  };

  const handleDueDateChange = (newDueDate) => {
    const updated = form.installments.map((inst) => {
      if (form.payNowInstallment === inst.id || !inst.dueDate) {
        return { ...inst, dueDate: newDueDate };
      }
      return inst;
    });

    setForm({
      ...form,
      dueDate: newDueDate,
      installments: updated,
    });
  };

  const handleInstallmentFieldChange = (idx, field, val) => {
    const updated = [...form.installments];
    const current = { ...updated[idx], [field]: val };

    if (field === "paidAmount") {
      const p = Number(val) || 0;
      const a = Number(current.amount) || 0;
      if (p >= a && a > 0) {
        current.status = "Paid";
        current.paidDate = current.paidDate || form.paidDate || todayIso();
      } else if (p > 0) {
        current.status = "Partially Paid";
      } else {
        current.status = "Due";
      }
    } else if (field === "amount") {
      const a = Number(val) || 0;
      const p = Number(current.paidAmount) || 0;
      if (p >= a && a > 0) {
        current.status = "Paid";
      } else if (p > 0) {
        current.status = "Partially Paid";
      }
    }

    updated[idx] = current;
    const newPaid = updated.reduce((sum, item) => sum + (Number(item.paidAmount) || 0), 0);

    setForm({
      ...form,
      installments: updated,
      // Retain the user-defined total fee without overwriting!
      amountPaid: String(newPaid),
    });
  };

  const handleAddInstallment = () => {
    const nextIdx = form.installments.length + 1;
    const currentSum = form.installments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
    const remaining = Math.max(0, (Number(form.totalAmount) || 0) - currentSum);

    const newInst = {
      id: `inst-${nextIdx}`,
      name: `${getOrdinal(nextIdx)} Installment`,
      amount: remaining > 0 ? remaining : "",
      paidAmount: "0",
      dueDate: form.dueDate || "",
      paidDate: "",
      status: "Due",
    };
    setForm((prev) => ({
      ...prev,
      installmentCount: prev.installments.length + 1,
      installments: [...prev.installments, newInst],
    }));
  };

  const handleRemoveInstallment = (idxToRemove) => {
    if (form.installments.length <= 1) return;
    const updated = form.installments.filter((_, idx) => idx !== idxToRemove);
    const newPaid = updated.reduce((sum, item) => sum + (Number(item.paidAmount) || 0), 0);
    setForm((prev) => ({
      ...prev,
      installmentCount: updated.length,
      installments: updated,
      amountPaid: String(newPaid),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanInstallments = form.installments.map((inst, i) => {
        const amt = Number(inst.amount) || 0;
        const paid = Number(inst.paidAmount) || 0;
        const isPaid = paid >= amt && amt > 0;
        return {
          id: inst.id || `inst-${i + 1}`,
          name: inst.name || `Installment ${i + 1}`,
          amount: amt,
          paidAmount: paid,
          dueDate: inst.dueDate || form.dueDate,
          paidDate: inst.paidDate || (isPaid ? form.paidDate || todayIso() : ""),
          status: isPaid ? "Paid" : paid > 0 ? "Partially Paid" : "Due",
        };
      });

      const totalAmt = Number(form.totalAmount) > 0 ? Number(form.totalAmount) : cleanInstallments.reduce((sum, i) => sum + i.amount, 0);
      const totalPd = cleanInstallments.reduce((sum, i) => sum + i.paidAmount, 0) || Number(form.amountPaid) || 0;

      const selStudent = students.find((s) => s.id === form.studentId || s.uid === form.studentId || s.studentId === form.studentId);
      const isCommerce =
        selStudent?.institute === "commerce" ||
        (selStudent?.class && selStudent.class.toLowerCase().includes("commerce")) ||
        (selStudent?.batch && selStudent.batch.toLowerCase().includes("commerce")) ||
        selStudent?.email === "student@shreeji.com" ||
        selStudent?.name === "Aarav Patel" ||
        profile?.institute === "commerce";

      const finalTerm = isCommerce ? "Annual Tuition Fees" : (form.term || "Course Fee");

      const payload = {
        studentId: form.studentId,
        term: finalTerm,
        totalAmount: totalAmt,
        amountPaid: totalPd,
        dueDate: form.dueDate,
        notes: form.notes,
        installments: cleanInstallments,
        academicYear: selectedYear !== "all" ? selectedYear : "2026",
      };

      // For Commerce students, ensure there's only ONE fee record per student
      const existingCommerceFee = isCommerce && !editingId
        ? fees.find((f) => f.studentId === form.studentId || (selStudent && (f.studentId === selStudent.id || f.studentId === selStudent.uid || f.studentId === selStudent.studentId)))
        : null;

      if (editingId) {
        await updateFeeRecord(editingId, payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated fee record (${finalTerm}) with installments for ${studentName(form.studentId)}`,
        });
      } else if (existingCommerceFee) {
        await updateFeeRecord(existingCommerceFee.id, payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated fee record (${finalTerm}) with installments for ${studentName(form.studentId)}`,
        });
      } else {
        await addFeeRecord(payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `added fee record (${finalTerm}) with installments for ${studentName(form.studentId)}`,
        });
      }
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (f) => {
    const insts = getFeeInstallments(f);
    const selStudent = students.find((s) => s.id === f.studentId || s.uid === f.studentId || s.studentId === f.studentId);
    const feeInfo = getAdmissionFeeForStudent(selStudent);

    const isCommerce =
      selStudent?.institute === "commerce" ||
      (selStudent?.class && selStudent.class.toLowerCase().includes("commerce")) ||
      (selStudent?.batch && selStudent.batch.toLowerCase().includes("commerce")) ||
      selStudent?.email === "student@shreeji.com" ||
      selStudent?.name === "Aarav Patel" ||
      profile?.institute === "commerce" ||
      (f.term && f.term.toLowerCase().includes("tuition"));

    const finalTerm = isCommerce ? "Annual Tuition Fees" : (f.term || "Course Fee");

    // Look for next due installment
    const nextDue = insts.find((i) => i.status !== "Paid" && Number(i.paidAmount || 0) < Number(i.amount));

    const targetCourse = selStudent?.courses?.find(
      (c) =>
        (f.term || "").toLowerCase().includes(c.courseSlug) ||
        (f.term || "").toLowerCase().includes(c.courseName.toLowerCase()) ||
        (c.courseSlug.includes("web") && (f.term || "").toLowerCase().includes("web")) ||
        (c.courseSlug.includes("python") && (f.term || "").toLowerCase().includes("python"))
    );

    setForm({
      studentId: f.studentId,
      selectedCourseSlug: targetCourse?.courseSlug || "",
      term: finalTerm,
      totalAmount: String(f.totalAmount),
      amountPaid: String(f.amountPaid),
      dueDate: f.dueDate || "",
      paidDate: todayIso(),
      payNowInstallment: nextDue ? nextDue.id : "none",
      notes: f.notes || "",
      installmentCount: insts.length || 2,
      admissionFeeSource: feeInfo.source,
      installments: insts.map((i) => ({
        id: i.id,
        name: i.name,
        amount: String(i.amount),
        paidAmount: String(i.paidAmount || 0),
        dueDate: i.dueDate || "",
        paidDate: i.paidDate || "",
        status: i.status || "Due",
      })),
    });
    setEditingId(f.id);
    window.scrollTo({ top: 300, behavior: "smooth" });
  };

  const handleMarkInstallmentPaid = async (fee, instId) => {
    const installments = getFeeInstallments(fee).map((inst) => {
      if (inst.id === instId) {
        return {
          ...inst,
          paidAmount: inst.amount,
          status: "Paid",
          paidDate: todayIso(),
        };
      }
      return inst;
    });
    const newPaid = installments.reduce((sum, i) => sum + Number(i.paidAmount || 0), 0);
    await updateFeeRecord(fee.id, {
      installments,
      amountPaid: newPaid,
    });
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `marked an installment paid for ${studentName(fee.studentId)}`,
    });
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this fee record?")) return;
    const f = fees.find((fee) => fee.id === id);
    await deleteFeeRecord(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted the fee record "${f?.term || "a fee record"}" for ${studentName(f?.studentId)}`,
    });
  };

  const handleExportFeesExcel = () => {
    const headers = [
      "Roll No",
      "Student Name",
      "Fee Particulars",
      "Class / Course",
      "Batch",
      "Installment Amount (₹)",
      "Amount Paid (₹)",
      "Remaining Fees (₹)",
      "Payment Status",
      "Installments (Paid/Total)",
      "Final Due Date",
      "Academic Session",
    ];
    const rows = visibleFees.map((f) => {
      const st = students.find((s) => s.id === f.studentId);
      const insts = getFeeInstallments(f);
      const paidCount = insts.filter((i) => i.status === "Paid" || (i.paidAmount >= i.amount && i.amount > 0)).length;
      const remaining = Math.max(0, Number(f.totalAmount || 0) - Number(f.amountPaid || 0));
      return [
        st?.rollNumber || "—",
        studentName(f.studentId),
        f.term || "Annual Tuition Fees",
        st?.class || "—",
        st?.batch || "—",
        f.totalAmount,
        f.amountPaid,
        remaining,
        feeStatus(f),
        `${paidCount}/${insts.length}`,
        f.dueDate || "—",
        f.academicYear || selectedYear || "2026",
      ];
    });
    exportToExcelCSV(`Shreeji_Fees_Details_${Date.now()}`, headers, rows);
  };

  const handleExportFeesPdf = () => {
    const headers = [
      "Roll No",
      "Student Name",
      "Fee Particulars",
      "Class / Course",
      "Installment Amount",
      "Amount Paid",
      "Remaining Fees",
      "Status",
      "Installments",
      "Due Date",
    ];
    const rows = visibleFees.map((f) => {
      const st = students.find((s) => s.id === f.studentId);
      const insts = getFeeInstallments(f);
      const paidCount = insts.filter((i) => i.status === "Paid" || (i.paidAmount >= i.amount && i.amount > 0)).length;
      const remaining = Math.max(0, Number(f.totalAmount || 0) - Number(f.amountPaid || 0));
      return [
        st?.rollNumber || "—",
        studentName(f.studentId),
        f.term || "Annual Tuition Fees",
        st?.class || "—",
        formatINR(f.totalAmount),
        formatINR(f.amountPaid),
        formatINR(remaining),
        feeStatus(f),
        `${paidCount}/${insts.length} Paid`,
        f.dueDate || "—",
      ];
    });
    printReportAsPdf({
      title: "Student Fees & Installment Breakdown",
      subtitle: `Session: ${selectedYear === "all" ? "All Sessions" : selectedYear}`,
      badge: `${visibleFees.length} Fee Plans`,
      headers,
      rows,
      summaryKpis: [
        { label: "Total Billed", value: formatINR(totalBilled) },
        { label: "Total Collected", value: formatINR(totalCollected), color: "green" },
        { label: "Total Remaining Due", value: formatINR(totalRemaining), color: "red" },
        { label: "Pending Accounts", value: pendingFees.length, color: "red" },
      ],
    });
  };

  const selectedStudentObj = students.find(
    (s) => s.id === form.studentId || s.uid === form.studentId || s.studentId === form.studentId
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
            Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
          </span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
            {visibleFees.length} Fee Records
          </span>
        </div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">Fees &amp; Installments Management</h1>
        <p className="text-text-muted mt-1">
          Add or update student fee plans, set up installment schedules, and track payment receipts.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-3">
        <h2 className="font-heading font-semibold text-lg">Filter by Class/Course &amp; Batch</h2>
        <ClassBatchSelect
          students={staffStudents}
          classValue={filterClass}
          batchValue={filterBatch}
          onClassChange={setFilterClass}
          onBatchChange={setFilterBatch}
          institute={profile?.institute !== "all" ? profile?.institute : undefined}
          classLabel={profile?.institute === "computer" ? "Course" : "Class"}
          allOptionLabel={profile?.institute === "computer" ? "All Courses" : "All Classes"}
        />
        <p className="text-xs text-text-muted">
          Narrows the "Student" dropdown and the fee records table below.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-5 border border-surface-border"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading font-semibold text-lg text-text-heading">
              {editingId ? "Edit Fee & Installment Plan" : "Add Fee & Installment Plan"}
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Select a student to auto-load admission fees, configure installment count, and record payment.
            </p>
          </div>
          {editingId && (
            <span className="text-xs bg-primary-lightred text-primary-red px-2.5 py-1 rounded-pill font-semibold">
              Editing Record
            </span>
          )}
        </div>

        {/* Fee Particulars & Category Banner */}
        {(() => {
          const isCommerceStudent =
            profile?.institute === "commerce" ||
            selectedStudentObj?.institute === "commerce" ||
            (selectedStudentObj?.class && selectedStudentObj.class.toLowerCase().includes("commerce")) ||
            (selectedStudentObj?.batch && selectedStudentObj.batch.toLowerCase().includes("commerce")) ||
            selectedStudentObj?.email === "student@shreeji.com" ||
            selectedStudentObj?.name === "Aarav Patel" ||
            (!form.studentId && profile?.institute !== "computer");

          return (
            <div className="bg-surface-soft p-3.5 rounded-md border border-surface-border flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-text-heading">Fee Particulars / Type:</span>
                <span className="font-bold text-primary-red bg-primary-lightred px-3 py-1 rounded-pill">
                  {isCommerceStudent ? "Annual Tuition Fees" : form.term || "Course Fee"}
                </span>
                {isCommerceStudent && (
                  <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Standard Unified Fee for Commerce
                  </span>
                )}
              </div>
              <span className="text-[11px] text-text-muted">
                {isCommerceStudent
                  ? "Commerce stream has only one fee type: Annual Tuition Fees."
                  : "Course-specific fee plan."}
              </span>
            </div>
          );
        })()}

        {/* Multi-Course Course Selector for Computer Students */}
        {selectedStudentObj?.courses && selectedStudentObj.courses.length > 1 && (
          <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-base">🎓</span>
              <div>
                <span className="text-xs font-semibold text-text-heading block">
                  Enrolled in {selectedStudentObj.courses.length} Courses
                </span>
                <span className="text-[11px] text-text-muted">
                  Select which course to configure fees for:
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {selectedStudentObj.courses.map((c) => {
                const isCurrent =
                  form.selectedCourseSlug === c.courseSlug ||
                  (form.term || "").toLowerCase().includes(c.courseSlug) ||
                  (form.term || "").toLowerCase().includes(c.courseName.toLowerCase()) ||
                  (c.courseSlug.includes("web") && (form.term || "").toLowerCase().includes("web")) ||
                  (c.courseSlug.includes("python") && (form.term || "").toLowerCase().includes("python"));
                return (
                  <button
                    key={c.courseSlug}
                    type="button"
                    onClick={() => handleStudentSelect(form.studentId, c.courseSlug)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-pill transition-all ${
                      isCurrent
                        ? "bg-brand-blue text-white shadow-xs scale-105"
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

        {/* Row 1: Student, Total Amount (Admission Fees), Installment Count, Which Installment to Pay Now */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Student Selection</span>
            <select
              value={form.studentId}
              onChange={(e) => handleStudentSelect(e.target.value)}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            >
              <option value="">Select student...</option>
              {visibleStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.studentId || s.rollNumber} · {s.class})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-text-heading">Total Amount (₹)</span>
              {form.admissionFeeSource && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                  ⚡ Auto-filled
                </span>
              )}
            </div>
            <input
              type="number"
              min="0"
              value={form.totalAmount}
              onChange={(e) => handleTotalAmountChange(e.target.value)}
              required
              placeholder="e.g. 24000"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm font-bold text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            />
            {form.admissionFeeSource ? (
              <span className="text-[11px] text-emerald-700 font-medium truncate" title={form.admissionFeeSource}>
                Default: {form.admissionFeeSource}
              </span>
            ) : (
              <span className="text-[11px] text-text-muted">Total course fee to be collected</span>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Total Installments to Pay</span>
            <select
              value={form.installmentCount}
              onChange={(e) => handleInstallmentCountChange(e.target.value)}
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm font-semibold text-primary-red bg-white focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            >
              <option value="1">1 Installment (Single Full Payment)</option>
              <option value="2">2 Installments</option>
              <option value="3">3 Installments</option>
              <option value="4">4 Installments</option>
              <option value="5">5 Installments</option>
              <option value="6">6 Installments</option>
              <option value="7">7 Installments</option>
              <option value="8">8 Installments</option>
              <option value="9">9 Installments</option>
              <option value="10">10 Installments</option>
              <option value="11">11 Installments</option>
              <option value="12">12 Installments</option>
              {form.installmentCount > 12 && (
                <option value={form.installmentCount}>{form.installmentCount} Installments</option>
              )}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Which Installment to Pay Now?</span>
            <select
              value={form.payNowInstallment}
              onChange={(e) => handlePayNowSelect(e.target.value)}
              className="rounded-sm border-2 border-primary-red/40 px-3.5 py-2.5 text-sm font-bold text-text-heading bg-primary-red/5 focus:border-primary-red focus:outline-none"
            >
              <option value="none">None (Setup Plan Only / No Payment Now)</option>
              {form.installments.map((inst, i) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name || `Installment ${i + 1}`} ({formatINR(inst.amount)})
                </option>
              ))}
              <option value="all">
                All Installments ({formatINR(form.totalAmount)} - Full Payment)
              </option>
            </select>
          </label>
        </div>

        {/* Row 2: Due Date, Paid Date, and Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Due Date</span>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => handleDueDateChange(e.target.value)}
              required
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">
              Paid Date {form.payNowInstallment !== "none" ? "(Payment Receipt Date)" : "(Optional)"}
            </span>
            <input
              type="date"
              value={form.paidDate}
              onChange={(e) => handlePaidDateChange(e.target.value)}
              className={`rounded-sm border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 ${
                form.payNowInstallment !== "none"
                  ? "border-emerald-400 bg-emerald-50/40 font-semibold text-emerald-800"
                  : "border-surface-border text-text-body"
              }`}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-text-heading">Notes / Remarks (Optional)</span>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. 1st installment paid via UPI / GPay, balance by cheque"
              className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            />
          </label>
        </div>

        {/* Live Remaining Fees Calculation Summary */}
        <div className="bg-surface-soft p-4 rounded-md border border-surface-border flex items-center justify-between flex-wrap gap-4">
          <div>
            <span className="text-xs text-text-muted font-medium block">Total Amount:</span>
            <span className="font-bold text-base text-text-heading">
              {formatINR(Number(form.totalAmount) || 0)}
            </span>
          </div>
          <div>
            <span className="text-xs text-text-muted font-medium block">Installment Plan:</span>
            <span className="font-semibold text-sm text-text-heading">
              {form.installmentCount} Part{form.installmentCount > 1 ? "s" : ""}{" "}
              {form.totalAmount > 0 && `(~${formatINR(Math.round(form.totalAmount / form.installmentCount))} each)`}
            </span>
          </div>
          <div>
            <span className="text-xs text-text-muted font-medium block">Paying Now:</span>
            <span className="font-bold text-sm text-brand-blue">
              {form.payNowInstallment === "none"
                ? "None (Plan Only)"
                : form.payNowInstallment === "all"
                ? `All (${formatINR(form.totalAmount)})`
                : form.installments.find((i) => i.id === form.payNowInstallment)?.name || form.payNowInstallment}
            </span>
          </div>
          <div>
            <span className="text-xs text-text-muted font-medium block">Paid So Far:</span>
            <span className="font-bold text-base text-status-success">
              {formatINR(Number(form.amountPaid) || 0)}
            </span>
          </div>
          <div className="bg-red-50 px-4 py-2 rounded border border-red-200 flex flex-col">
            <span className="text-xs font-bold text-primary-red">Remaining Fees:</span>
            <span className="font-heading font-bold text-lg text-primary-red">
              {formatINR(Math.max(0, (Number(form.totalAmount) || 0) - (Number(form.amountPaid) || 0)))}
            </span>
          </div>
        </div>

        {/* Dynamic Installments Config Rows */}
        <div className="bg-surface-soft p-5 rounded-lg border border-surface-border flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="font-heading font-semibold text-sm text-text-heading block">
                Configure {form.installments.length} Installments
              </span>
              <span className="text-xs text-text-muted">
                Set custom amounts per installment as needed (equal split is not required).
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDivideEqually}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-white border border-surface-border hover:bg-surface-soft text-text-heading flex items-center gap-1 shadow-sm transition-colors"
                title="Distribute Total Course Fee equally across installments"
              >
                <span>⚡</span>
                <span>Divide Equally</span>
              </button>
              <button
                type="button"
                onClick={handleAddInstallment}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-white border border-surface-border hover:bg-surface-soft text-primary-red flex items-center gap-1 shadow-sm transition-colors"
              >
                <span>➕</span>
                <span>Add Installment</span>
              </button>
            </div>
          </div>

          {/* Custom Installment Total Breakdown Helper Banner */}
          {(() => {
            const tot = Number(form.totalAmount) || 0;
            const instSum = form.installments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
            const diff = tot - instSum;

            return (
              <div
                className={`p-3 rounded-md text-xs flex flex-wrap items-center justify-between gap-2 border ${
                  diff === 0 && instSum > 0
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : diff > 0
                    ? "bg-blue-50 text-blue-800 border-blue-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm">
                    {diff === 0 && instSum > 0 ? "✅" : diff > 0 ? "ℹ️" : "⚠️"}
                  </span>
                  <span>
                    <strong>Installments Total:</strong> ₹{instSum.toLocaleString("en-IN")}{" "}
                    of Course Fee ₹{tot.toLocaleString("en-IN")}{" "}
                    {diff === 0 && instSum > 0 ? (
                      <strong className="text-emerald-700">— Perfectly Allocated!</strong>
                    ) : diff > 0 ? (
                      <span className="font-semibold text-blue-700">
                        (₹{diff.toLocaleString("en-IN")} remaining unallocated)
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-700">
                        (Exceeds total by ₹{Math.abs(diff).toLocaleString("en-IN")})
                      </span>
                    )}
                  </span>
                </div>
                <span className="text-[11px] text-text-muted">
                  Custom amounts accepted for each installment.
                </span>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {form.installments.map((inst, idx) => {
              const isPaid = inst.status === "Paid" || (Number(inst.paidAmount) >= Number(inst.amount) && Number(inst.amount) > 0);
              return (
                <div
                  key={idx}
                  className={`p-4 rounded-md border flex flex-col gap-2.5 shadow-sm relative group ${
                    isPaid ? "bg-emerald-50/40 border-emerald-300" : "bg-white border-surface-border"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary-red">
                        {inst.name || `${getOrdinal(idx + 1)} Installment`}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-pill ${
                          isPaid ? "bg-emerald-600 text-white" : "bg-surface-soft text-text-muted border border-surface-border"
                        }`}
                      >
                        {isPaid ? "Paid ✓" : "Due"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-text-muted font-medium">Part {idx + 1}</span>
                      {form.installments.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveInstallment(idx)}
                          className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-1 py-0.5 rounded transition-colors"
                          title="Remove this installment"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-text-muted">Installment Amount (₹)</span>
                    <input
                      type="number"
                      min="0"
                      value={inst.amount}
                      onChange={(e) => handleInstallmentFieldChange(idx, "amount", e.target.value)}
                      required
                      placeholder="Amount"
                      className="rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-text-muted">Due Date</span>
                    <input
                      type="date"
                      value={inst.dueDate}
                      onChange={(e) => handleInstallmentFieldChange(idx, "dueDate", e.target.value)}
                      className="rounded-sm border border-surface-border px-2.5 py-1.5 text-xs"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-text-muted">Paid Amount (₹)</span>
                    <input
                      type="number"
                      min="0"
                      value={inst.paidAmount}
                      onChange={(e) => handleInstallmentFieldChange(idx, "paidAmount", e.target.value)}
                      placeholder="0"
                      className="rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-medium text-status-success"
                    />
                  </label>

                  {inst.paidDate && (
                    <span className="text-[10px] text-emerald-700 font-medium">
                      Paid on: {inst.paidDate}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Fee Record" : "Save Fee Record"}
          </Button>
          {editingId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(emptyForm);
                setEditingId(null);
              }}
            >
              Cancel Edit
            </Button>
          )}
        </div>
      </form>

      {/* Fee records header bar with search & export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-heading font-bold text-lg text-text-heading">
              Student Fee Records &amp; Installments
            </span>
            <span className="text-xs bg-surface-soft px-2.5 py-0.5 rounded-full border border-surface-border text-text-muted font-medium">
              {visibleFees.length} total
            </span>
          </div>
          <p className="text-xs text-text-muted mt-0.5">
            Total Billed: <span className="font-semibold text-text-heading">{formatINR(totalBilled)}</span> &bull; Collected: <span className="font-semibold text-status-success">{formatINR(totalCollected)}</span> &bull; Total Balance: <span className="font-semibold text-primary-red">{formatINR(totalRemaining)}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportFeesExcel}
            className="px-3.5 py-1.5 rounded-md bg-white border border-surface-border hover:bg-surface-soft text-text-heading font-semibold text-xs shadow-2xs transition-colors flex items-center gap-1.5"
            title="Download Fees Sheet in Excel / CSV"
          >
            <span>📊</span>
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportFeesPdf}
            className="px-3.5 py-1.5 rounded-md bg-white border border-surface-border hover:bg-surface-soft text-text-heading font-semibold text-xs shadow-2xs transition-colors flex items-center gap-1.5"
            title="Export Fees Report as PDF"
          >
            <span>📄</span>
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs for Paid vs Pending */}
      <div className="flex border-b border-surface-border gap-2">
        <button
          type="button"
          onClick={() => setStatusTab("all")}
          className={`px-4 py-2 text-xs font-semibold rounded-t-md transition-colors border-b-2 ${
            statusTab === "all"
              ? "border-primary-red text-primary-red bg-primary-red/5 font-bold"
              : "border-transparent text-text-muted hover:text-text-heading"
          }`}
        >
          All Fees ({visibleFees.length})
        </button>
        <button
          type="button"
          onClick={() => setStatusTab("pending")}
          className={`px-4 py-2 text-xs font-semibold rounded-t-md transition-colors border-b-2 ${
            statusTab === "pending"
              ? "border-primary-red text-primary-red bg-primary-red/5 font-bold"
              : "border-transparent text-text-muted hover:text-text-heading"
          }`}
        >
          ⏳ Pending / Due Fees ({pendingFees.length})
        </button>
        <button
          type="button"
          onClick={() => setStatusTab("paid")}
          className={`px-4 py-2 text-xs font-semibold rounded-t-md transition-colors border-b-2 ${
            statusTab === "paid"
              ? "border-emerald-600 text-emerald-600 bg-emerald-50/50 font-bold"
              : "border-transparent text-text-muted hover:text-text-heading"
          }`}
        >
          ✅ Fees Paid in Full ({paidFees.length})
        </button>
      </div>

      {/* Fee records table */}
      <div className="bg-white rounded-lg shadow-card overflow-hidden border border-surface-border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left">
                <th className="px-5 py-3.5 font-semibold text-text-heading">Student</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Roll No.</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Installment Amount</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Paid So Far</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Remaining Fees</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Installments</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Status</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleFees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-text-muted">
                    No fee records for this class/batch yet.
                  </td>
                </tr>
              ) : (
                (() => {
                  const renderRow = (f) => {
                    const status = feeStatus(f);
                    const insts = getFeeInstallments(f);
                    const paidCount = insts.filter(
                      (i) => i.status === "Paid" || (i.paidAmount >= i.amount && i.amount > 0)
                    ).length;
                    const isExpanded = expandedFeeId === f.id;
                    const remaining = Math.max(0, Number(f.totalAmount || 0) - Number(f.amountPaid || 0));

                    const pendingInsts = insts.filter(
                      (i) => i.status !== "Paid" && !(i.paidAmount >= i.amount && i.amount > 0)
                    );
                    const completedInsts = insts.filter(
                      (i) => i.status === "Paid" || (i.paidAmount >= i.amount && i.amount > 0)
                    );

                    return (
                      <React.Fragment key={f.id}>
                        <tr className="border-t border-surface-border hover:bg-surface-soft/40 transition-colors">
                          <td className="px-5 py-3.5 font-medium text-text-heading">
                            <div>{studentName(f.studentId)}</div>
                            <div className="text-[11px] text-primary-red font-semibold mt-0.5">
                              {f.term || "Annual Tuition Fees"}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-text-muted text-xs">
                            {studentRoll(f.studentId)}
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
                                remaining > 0 ? "bg-red-50 text-primary-red border border-red-200" : "bg-emerald-50 text-status-success border border-emerald-200"
                              }`}
                            >
                              {formatINR(remaining)}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => setExpandedFeeId(isExpanded ? null : f.id)}
                              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-pill bg-surface-soft border border-surface-border text-primary-red hover:bg-primary-lightred"
                            >
                              <span>{paidCount} / {insts.length} Paid</span>
                              <span>{isExpanded ? "▲" : "▼"}</span>
                            </button>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`text-xs font-semibold rounded-pill px-3 py-1 ${statusStyles[status]}`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <button
                              onClick={() => startEdit(f)}
                              className="text-primary-red font-medium hover:underline mr-4"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(f.id)}
                              className="text-text-muted font-medium hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>

                        {/* Expandable Installment Breakdown sub-row with Paid & Pending Separator */}
                        {isExpanded && (
                          <tr className="bg-surface-soft/60 border-t border-surface-border">
                            <td colSpan={8} className="px-6 py-5">
                              <div className="flex flex-col gap-4">
                                <div className="flex items-center justify-between border-b border-surface-border pb-2">
                                  <span className="font-semibold text-xs text-text-heading tracking-wide">
                                    INSTALLMENT BREAKDOWN FOR {studentName(f.studentId).toUpperCase()}
                                  </span>
                                  <span className="text-xs text-text-muted">
                                    Overall Due Date: {f.dueDate || "—"}
                                  </span>
                                </div>

                                {/* Pending Installments Group */}
                                {pendingInsts.length > 0 && (
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-primary-red uppercase tracking-wider">
                                        ⏳ Pending Installments ({pendingInsts.length})
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                      {pendingInsts.map((inst, i) => (
                                        <div
                                          key={inst.id || i}
                                          className="bg-white p-3.5 rounded-md border-2 border-primary-red/30 flex flex-col gap-1.5 shadow-sm"
                                        >
                                          <div className="flex items-center justify-between">
                                            <span className="font-bold text-xs text-text-heading">
                                              {inst.name || `Installment`}
                                            </span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-pill bg-red-100 text-primary-red">
                                              Due
                                            </span>
                                          </div>
                                          <div className="flex justify-between text-xs mt-1">
                                            <span className="text-text-muted">Amount:</span>
                                            <span className="font-bold text-text-heading">{formatINR(inst.amount)}</span>
                                          </div>
                                          <div className="flex justify-between text-xs">
                                            <span className="text-text-muted">Paid:</span>
                                            <span className="font-medium text-status-success">{formatINR(inst.paidAmount)}</span>
                                          </div>
                                          <div className="flex justify-between text-xs">
                                            <span className="text-text-muted">Due Date:</span>
                                            <span className="font-medium text-primary-red">{inst.dueDate || "—"}</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => handleMarkInstallmentPaid(f, inst.id)}
                                            className="mt-2 text-[11px] font-semibold bg-status-success text-white py-1 rounded-sm hover:opacity-90 transition-opacity"
                                          >
                                            ✓ Mark Paid
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Clear Divider between Pending and Paid Installments */}
                                {pendingInsts.length > 0 && completedInsts.length > 0 && (
                                  <div className="h-px bg-surface-border my-1" />
                                )}

                                {/* Paid Installments Group */}
                                {completedInsts.length > 0 && (
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-status-success uppercase tracking-wider">
                                        ✅ Paid Installments ({completedInsts.length})
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                      {completedInsts.map((inst, i) => (
                                        <div
                                          key={inst.id || i}
                                          className="bg-emerald-50/50 p-3.5 rounded-md border border-emerald-300 flex flex-col gap-1.5 shadow-sm"
                                        >
                                          <div className="flex items-center justify-between">
                                            <span className="font-bold text-xs text-text-heading">
                                              {inst.name || `Installment`}
                                            </span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-pill bg-emerald-600 text-white">
                                              Paid ✓
                                            </span>
                                          </div>
                                          <div className="flex justify-between text-xs mt-1">
                                            <span className="text-text-muted">Amount:</span>
                                            <span className="font-bold text-text-heading">{formatINR(inst.amount)}</span>
                                          </div>
                                          <div className="flex justify-between text-xs">
                                            <span className="text-text-muted">Paid Amount:</span>
                                            <span className="font-bold text-status-success">{formatINR(inst.paidAmount)}</span>
                                          </div>
                                          <div className="flex justify-between text-xs">
                                            <span className="text-text-muted">Paid Date:</span>
                                            <span className="text-text-muted">{inst.paidDate || "Recorded"}</span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  };

                  if (statusTab === "pending") {
                    return pendingFees.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-8 text-center text-text-muted">
                          No pending fee records found. All students in this batch have cleared their fees!
                        </td>
                      </tr>
                    ) : (
                      pendingFees.map(renderRow)
                    );
                  }

                  if (statusTab === "paid") {
                    return paidFees.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-8 text-center text-text-muted">
                          No fully cleared fee records found yet.
                        </td>
                      </tr>
                    ) : (
                      paidFees.map(renderRow)
                    );
                  }

                  // Default: "all" with distinct separator between pending and paid
                  return (
                    <>
                      {/* Section 1: Pending & Due Fees */}
                      {pendingFees.length > 0 && (
                        <>
                          <tr className="bg-amber-50/70 border-y border-amber-200">
                            <td colSpan={8} className="px-5 py-2 font-bold text-xs text-amber-900 uppercase tracking-wide">
                              ⏳ PENDING &amp; DUE FEES ({pendingFees.length} STUDENTS)
                            </td>
                          </tr>
                          {pendingFees.map(renderRow)}
                        </>
                      )}

                      {/* Visual Separator between Pending and Completed Fees */}
                      {pendingFees.length > 0 && paidFees.length > 0 && (
                        <tr className="bg-slate-100/90 border-y-2 border-slate-300">
                          <td colSpan={8} className="px-5 py-2.5 text-center text-[11px] font-bold text-emerald-800 uppercase tracking-widest">
                            ━━━━━━━━━━ ▼ FULLY CLEARED / FEES PAID IN FULL ({paidFees.length}) BELOW ▼ ━━━━━━━━━━
                          </td>
                        </tr>
                      )}

                      {/* Section 2: Paid in Full Fees */}
                      {paidFees.length > 0 && (
                        <>
                          <tr className="bg-emerald-50/70 border-y border-emerald-200">
                            <td colSpan={8} className="px-5 py-2 font-bold text-xs text-emerald-900 uppercase tracking-wide">
                              ✅ FEES PAID IN FULL ({paidFees.length} STUDENTS)
                            </td>
                          </tr>
                          {paidFees.map(renderRow)}
                        </>
                      )}
                    </>
                  );
                })()
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
