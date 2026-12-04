import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  watchAllStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  upsertUser,
  logActivity,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import {
  getAllGroups,
  getInstituteForGroup,
  getClassLabel,
  sortStudentsByClassAndBatch,
  filterStudentsByInstitute,
  getInstituteLabel,
} from "../../data/commerce.js";
import { defaultCourseTimings } from "../../data/courses.js";
import { useDynamicComputerCourses } from "../../services/siteContentService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import Button from "../../components/Button.jsx";
import { exportToExcelCSV, printReportAsPdf } from "../../utils/exportUtils.js";
import {
  generateStudentAdmissionFormPdf,
  generateAllStudentsAdmissionFormsPdf,
} from "../../services/admissionPdfService.js";

const emptyForm = {
  name: "",
  studentId: "",
  rollNumber: "",
  instituteType: "commerce",
  class: "",
  batch: "",
  section: "",
  courses: [],
  parentName: "",
  mobile: "",
  email: "",
  loginPassword: "",
  uid: "",
};

// Helper: normalize course list
function getStudentCourseList(s) {
  if (Array.isArray(s.courses) && s.courses.length > 0) {
    return s.courses.map((c) => ({
      courseSlug: c.courseSlug || c.slug || "course",
      courseName: c.courseName || c.name || "Course",
      timing: c.timing || c.batchTiming || c.batch || "Regular Batch",
      batch: c.batch || "Morning",
      rollNumber: s.rollNumber || c.rollNumber || "Not Assigned",
      fee: Number(c.fee || c.courseTotalFees || 0),
      paidFee: Number(c.paidFee || c.paidFees || 0),
    }));
  }
  return [
    {
      courseSlug: s.batch || "course",
      courseName: s.class || getClassLabel(s.batch) || "Enrolled Course",
      timing: s.timing || (s.section ? `Batch ${s.section}` : "Regular Batch"),
      batch: s.section || "Regular",
      rollNumber: s.rollNumber || "Not Assigned",
      fee: Number(s.courseTotalFees || s.totalFee || s.fee?.total || 24000),
      paidFee: Number(s.paidFees || s.paidFee || s.fee?.paid || 0),
    },
  ];
}

// Helper: check multi-course
function isMultiCourseStudent(s) {
  return Array.isArray(s.courses) && s.courses.length > 1;
}

// Helper: categorize timing into batch
function getTimingCategory(timingStr) {
  const t = (timingStr || "").toLowerCase();
  if (t.includes("morn") || t.includes("am") || t.includes("7:") || t.includes("8:") || t.includes("9:") || t.includes("10:") || t.includes("11:")) {
    return "morning";
  }
  if (t.includes("after") || t.includes("2:") || t.includes("3:") || t.includes("12:") || t.includes("1:")) {
    return "afternoon";
  }
  if (t.includes("even") || t.includes("5:") || t.includes("6:") || t.includes("7:") || t.includes("8:") || t.includes("pm")) {
    return "evening";
  }
  return "all";
}

// Course icon helper
function getCourseIcon(slug) {
  if (slug.includes("web")) return "💻";
  if (slug.includes("python")) return "🐍";
  if (slug.includes("react")) return "⚛️";
  if (slug.includes("java")) return "☕";
  if (slug.includes("graphic") || slug.includes("design")) return "🎨";
  if (slug.includes("data") || slug.includes("analyt")) return "📊";
  if (slug.includes("ccc") || slug.includes("tally") || slug.includes("office")) return "💼";
  return "🖥️";
}

export default function TeacherStudents() {
  const computerCourseList = useDynamicComputerCourses();
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // Department filter for Admin (if profile.institute is "all" or undefined)
  const staffInstitute = profile?.institute || "all";
  const [activeDeptTab, setActiveDeptTab] = useState(
    staffInstitute === "all" ? "computer" : staffInstitute
  );

  // Filters for Computer Students
  const [courseFilter, setCourseFilter] = useState("all"); // "all" | "multi" | courseSlug
  const [batchFilter, setBatchFilter] = useState("all"); // "all" | "morning" | "afternoon" | "evening"

  useEffect(() => watchAllStudents(setStudents), []);

  // Determine current active department
  const currentDept = staffInstitute === "all" ? activeDeptTab : staffInstitute;
  const isComputerDept = currentDept === "computer";

  // Filter students by academic year and institute
  const instituteStudents = useMemo(() => {
    return filterStudentsByInstitute(students, currentDept);
  }, [students, currentDept]);

  const yearFilteredStudents = useMemo(() => {
    if (selectedYear && selectedYear !== "all") {
      return instituteStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear));
    }
    return instituteStudents;
  }, [instituteStudents, selectedYear]);

  // Overall search filter
  const searchedStudents = useMemo(() => {
    if (!search.trim()) return yearFilteredStudents;
    const q = search.toLowerCase();
    return yearFilteredStudents.filter((s) => {
      const courseNames = (s.courses || []).map((c) => c.courseName).join(" ");
      return `${s.name} ${s.rollNumber} ${s.class} ${s.batch} ${courseNames} ${s.mobile} ${s.email}`
        .toLowerCase()
        .includes(q);
    });
  }, [yearFilteredStudents, search]);

  // Computer Students Metrics & Division Calculations
  const computerMetrics = useMemo(() => {
    const compStudents = yearFilteredStudents.filter((s) => s.institute === "computer");
    const multiCourse = compStudents.filter(isMultiCourseStudent);
    const morningCount = compStudents.filter((s) => {
      const courses = getStudentCourseList(s);
      return courses.some((c) => getTimingCategory(c.timing) === "morning");
    }).length;
    const eveningCount = compStudents.filter((s) => {
      const courses = getStudentCourseList(s);
      return courses.some((c) => getTimingCategory(c.timing) === "evening");
    }).length;

    return {
      total: compStudents.length,
      multiCourseCount: multiCourse.length,
      morningCount,
      eveningCount,
    };
  }, [yearFilteredStudents]);

  // Filter Computer Students according to courseFilter & batchFilter
  const filteredComputerStudents = useMemo(() => {
    return searchedStudents.filter((s) => {
      const courses = getStudentCourseList(s);
      const isMulti = courses.length > 1;

      // Course Filter check
      if (courseFilter === "multi") {
        if (!isMulti) return false;
      } else if (courseFilter !== "all") {
        const matchesCourse = courses.some(
          (c) => c.courseSlug === courseFilter || (c.courseName && c.courseName.toLowerCase().includes(courseFilter.replace(/-/g, " ")))
        );
        if (!matchesCourse) return false;
      }

      // Batch Timing Filter check
      if (batchFilter !== "all") {
        const matchesBatch = courses.some((c) => getTimingCategory(c.timing) === batchFilter);
        if (!matchesBatch) return false;
      }

      return true;
    });
  }, [searchedStudents, courseFilter, batchFilter]);

  // Multi-Course division list
  const multiCourseStudentsList = useMemo(() => {
    return filteredComputerStudents.filter(isMultiCourseStudent);
  }, [filteredComputerStudents]);

  // Course & Batch Divisions: Contains ALL students enrolled in each course & batch
  // (both single-course students and multi-course students for that specific course!)
  const courseAndBatchDivisions = useMemo(() => {
    const divisionsMap = new Map();

    filteredComputerStudents.forEach((s) => {
      const courses = getStudentCourseList(s);
      const isMulti = courses.length > 1;

      courses.forEach((c) => {
        // If courseFilter is set to a specific course (not all and not multi), only include that course
        if (courseFilter !== "all" && courseFilter !== "multi") {
          const matchesCourse =
            c.courseSlug === courseFilter ||
            (c.courseName && c.courseName.toLowerCase().includes(courseFilter.replace(/-/g, " ")));
          if (!matchesCourse) return;
        }

        // If batchFilter is set, only include courses matching that batch timing
        if (batchFilter !== "all") {
          const matchesBatch = getTimingCategory(c.timing) === batchFilter;
          if (!matchesBatch) return;
        }

        const courseSlug = c.courseSlug || s.batch || "web-development";
        const courseName = c.courseName || s.class || "Course Program";
        const timing = c.timing || "Regular Batch";
        const timingCat = getTimingCategory(timing);
        const key = `${courseSlug}:::${timing}`;

        if (!divisionsMap.has(key)) {
          divisionsMap.set(key, {
            key,
            courseSlug,
            courseName,
            timing,
            timingCat,
            entries: [],
          });
        }

        const otherCourses = courses.filter((oc) => oc.courseSlug !== c.courseSlug);
        divisionsMap.get(key).entries.push({
          student: s,
          course: c,
          isMultiCourse: isMulti,
          otherCourses,
        });
      });
    });

    return Array.from(divisionsMap.values()).sort((a, b) => {
      if (a.courseSlug === b.courseSlug) {
        return a.timing.localeCompare(b.timing);
      }
      return a.courseName.localeCompare(b.courseName);
    });
  }, [filteredComputerStudents, courseFilter, batchFilter]);

  // Commerce Students (Sorted class-wise & batch-wise)
  const commerceFiltered = useMemo(() => {
    return sortStudentsByClassAndBatch(searchedStudents);
  }, [searchedStudents]);

  const openAdd = () => {
    const isComp = currentDept === "computer";
    setForm({
      ...emptyForm,
      instituteType: isComp ? "computer" : "commerce",
      courses: isComp
        ? [
            {
              courseSlug: "web-development",
              courseName: "Web Development",
              timing: defaultCourseTimings[0],
              batch: "Morning",
              fee: 25000,
              paidFee: 25000,
            },
          ]
        : [],
      batch: !isComp ? "12th-commerce" : "",
      class: !isComp ? "12th Commerce (GSEB)" : "",
    });
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (s) => {
    const isComputer = s.institute === "computer" || Boolean(s.courses && s.courses.length > 0);
    const coursesList = getStudentCourseList(s);

    setForm({
      ...emptyForm,
      ...s,
      studentId: s.studentId || "",
      instituteType: isComputer ? "computer" : "commerce",
      courses: coursesList,
      loginPassword: "",
    });
    setEditingId(s.id);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isComputer = form.instituteType === "computer";
      const instType = isComputer ? "computer" : "commerce";

      let uid = form.uid;
      if (form.email || form.studentId) {
        if (!uid && !form.loginPassword) {
          alert("Please set a login password to create this student's account.");
          setSaving(false);
          return;
        }
        uid = await upsertUser({
          id: uid || undefined,
          email: form.email,
          studentId: form.studentId ? form.studentId.trim() : undefined,
          rollNumber: form.rollNumber ? form.rollNumber.trim() : undefined,
          password: form.loginPassword || undefined,
          role: "student",
          name: form.name,
          institute: instType,
        });
      }

      const credentialsEdited = Boolean(form.studentId || form.loginPassword || form.email);

      let payload;
      if (isComputer && form.courses && form.courses.length > 0) {
        const primaryCourse = form.courses[0];
        const computedTotal = form.courses.reduce((sum, c) => sum + Number(c.fee || 0), 0);
        const computedPaid = form.courses.reduce((sum, c) => sum + Number(c.paidFee || 0), 0);

        payload = {
          name: form.name,
          ...(form.studentId ? { studentId: form.studentId.trim() } : {}),
          rollNumber: form.rollNumber,
          parentName: form.parentName,
          mobile: form.mobile,
          email: form.email,
          uid,
          institute: "computer",
          batch: primaryCourse.courseSlug,
          class: form.courses.map((c) => c.courseName).join(" & "),
          section: primaryCourse.batch || "Morning",
          courseTotalFees: computedTotal,
          paidFees: computedPaid,
          ...(credentialsEdited ? { credentialsUpdatedByAdmin: true } : {}),
          courses: form.courses.map((c) => ({
            ...c,
            rollNumber: form.rollNumber, // One single roll number for all courses!
            fee: Number(c.fee || 0),
            paidFee: Number(c.paidFee || 0),
          })),
        };
      } else {
        payload = {
          name: form.name,
          ...(form.studentId ? { studentId: form.studentId.trim() } : {}),
          rollNumber: form.rollNumber,
          parentName: form.parentName,
          mobile: form.mobile,
          email: form.email,
          uid,
          institute: "commerce",
          batch: form.batch,
          class: form.class,
          section: form.section,
          ...(credentialsEdited ? { credentialsUpdatedByAdmin: true } : {}),
        };
      }

      if (editingId) {
        await updateStudent(editingId, payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `updated student record for "${form.name}" (Roll #${form.rollNumber})`,
        });
      } else {
        await addStudent(payload);
        logActivity({
          staffId: profile?.id,
          staffName: profile?.name,
          institute: profile?.institute,
          message: `added new student "${form.name}" (Roll #${form.rollNumber})`,
        });
      }
      setShowForm(false);
    } catch (err) {
      alert("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this student record? This cannot be undone.")) return;
    const s = students.find((st) => st.id === id);
    await deleteStudent(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted student record for "${s?.name || "a student"}"`,
    });
  };

  const handleExportStudentsExcel = () => {
    const targetStudents = isComputerDept ? filteredComputerStudents : commerceFiltered;
    const headers = [
      "Roll No",
      "Full Name",
      "Academic Session",
      "Department",
      "Course(s) / Class",
      "Batch & Timings",
      "Course Fees (Unmerged)",
      "Parent Name",
      "Mobile",
      "Email",
    ];
    const rows = targetStudents.map((s) => {
      const courses = getStudentCourseList(s);
      const coursesStr = courses.map((c) => c.courseName).join(" & ");
      const timingsStr = courses.map((c) => `${c.courseName}: ${c.timing}`).join(" | ");
      const feesStr = courses
        .map((c) => `${c.courseName}: ₹${Number(c.fee).toLocaleString("en-IN")} (Paid: ₹${Number(c.paidFee).toLocaleString("en-IN")})`)
        .join(" | ");

      return [
        s.rollNumber || "—",
        s.name,
        s.academicYear || selectedYear || "2026",
        s.institute === "computer" ? "Computer" : "Commerce",
        coursesStr || s.class || "—",
        timingsStr || s.batch || "—",
        feesStr,
        s.parentName || "—",
        s.mobile || "—",
        s.email || "—",
      ];
    });
    exportToExcelCSV(`Shreeji_Students_Directory_${Date.now()}`, headers, rows);
  };

  const handleExportStudentsPdf = () => {
    const targetStudents = isComputerDept ? filteredComputerStudents : commerceFiltered;
    const headers = [
      "Roll No",
      "Student Name",
      "Session",
      "Class / Course",
      "Batch & Schedule",
      "Course Fees (Unmerged)",
      "Mobile",
    ];
    const rows = targetStudents.map((s) => {
      const courses = getStudentCourseList(s);
      const coursesStr = courses.map((c) => c.courseName).join(" & ");
      const timingsStr = courses.map((c) => `${c.courseName}: ${c.timing}`).join(" | ");
      const feesStr = courses
        .map((c) => `₹${Number(c.fee).toLocaleString("en-IN")} (Pd: ₹${Number(c.paidFee).toLocaleString("en-IN")})`)
        .join(" | ");

      return [
        s.rollNumber || "—",
        s.name,
        s.academicYear || selectedYear || "2026",
        coursesStr || s.class || "—",
        timingsStr || s.batch || "—",
        feesStr,
        s.mobile || "—",
      ];
    });
    printReportAsPdf({
      title: `${isComputerDept ? "Computer Institute" : "Commerce Institute"} Students Directory`,
      subtitle: `Academic Session: ${selectedYear === "all" ? "All Sessions" : selectedYear}`,
      badge: `${targetStudents.length} Students`,
      headers,
      rows,
      summaryKpis: [
        { label: "Enrolled Students", value: targetStudents.length },
        { label: "Department", value: isComputerDept ? "Computer Classes" : "Commerce Classes" },
        { label: "Active Session", value: selectedYear === "all" ? "All Years" : selectedYear },
      ],
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-primary-lightred text-primary-red uppercase tracking-wide">
              {isComputerDept ? "💻 Computer Education Centre" : "💼 Commerce Institute"}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
              Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
              {isComputerDept ? filteredComputerStudents.length : commerceFiltered.length} Students
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">
            {isComputerDept ? "Computer Student Directory & Course Divisions" : "Commerce Student Management"}
          </h1>
          <p className="text-text-muted mt-1 text-sm">
            {isComputerDept
              ? "Comprehensive division of students enrolled in individual and multiple courses across different batches."
              : "Manage 11th and 12th Commerce GSEB batches, student enrollments, and academic records."}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportStudentsExcel}
            className="px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border border-surface-border bg-white text-text-heading hover:bg-surface-soft transition-colors inline-flex items-center gap-1.5 shadow-2xs"
            title="Export student directory to Excel / CSV"
          >
            <span>📊</span>
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportStudentsPdf}
            className="px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border border-surface-border bg-white text-text-heading hover:bg-surface-soft transition-colors inline-flex items-center gap-1.5 shadow-2xs"
            title="Export student directory report as PDF"
          >
            <span>📄</span>
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() =>
              generateAllStudentsAdmissionFormsPdf(
                isComputerDept ? filteredComputerStudents : commerceFiltered,
                { academicYear: selectedYear }
              )
            }
            className="px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border border-surface-border bg-white text-text-heading hover:bg-surface-soft transition-colors inline-flex items-center gap-1.5 shadow-2xs"
            title="Download 1-page admission forms for all filtered students"
          >
            <span>📥</span>
            <span>Download All Forms</span>
          </button>
          <Button variant="primary" onClick={openAdd} className="inline-flex items-center gap-1.5 shadow-xs">
            <span>➕</span>
            <span>Add Student</span>
          </Button>
          <Link
            to="/staff/admissions"
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border border-primary-red/30 bg-primary-lightred/60 text-primary-red hover:bg-primary-lightred transition-colors inline-flex items-center gap-1.5 shadow-xs"
          >
            <span>📋</span>
            <span>Admissions</span>
          </Link>
        </div>
      </div>

      {/* Admin Department Switcher (only shown if admin has all institutes) */}
      {staffInstitute === "all" && (
        <div className="flex items-center gap-2 bg-surface-soft p-1.5 rounded-lg border border-surface-border w-fit">
          <button
            type="button"
            onClick={() => setActiveDeptTab("computer")}
            className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-2 ${
              activeDeptTab === "computer"
                ? "bg-white text-blue-700 shadow-sm border border-blue-200"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>💻</span>
            <span>Computer Classes ({students.filter((s) => s.institute === "computer").length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveDeptTab("commerce")}
            className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-2 ${
              activeDeptTab === "commerce"
                ? "bg-white text-amber-800 shadow-sm border border-amber-200"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>🏢</span>
            <span>Commerce Classes ({students.filter((s) => s.institute === "commerce").length})</span>
          </button>
        </div>
      )}

      {/* COMPUTER INSTITUTE VIEW: KPI Bar & Filter Controls */}
      {isComputerDept && (
        <>
          {/* Top Metric KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-lg border border-surface-border shadow-2xs flex flex-col gap-1">
              <span className="text-xs text-text-muted font-medium">Total Computer Students</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-heading text-text-heading">
                  {computerMetrics.total}
                </span>
                <span className="text-xs text-text-muted">Enrolled</span>
              </div>
            </div>

            <div
              onClick={() => {
                setCourseFilter("multi");
                setBatchFilter("all");
              }}
              className="bg-gradient-to-br from-indigo-50/80 to-blue-50/50 p-4 rounded-lg border border-indigo-200 shadow-2xs flex flex-col gap-1 cursor-pointer hover:border-indigo-400 transition-all"
              title="Click to view only Multi-Course Students"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-indigo-700 font-bold uppercase tracking-wide">
                  🎓 Multi-Course Scholars
                </span>
                <span className="text-xs px-2 py-0.5 rounded-pill bg-indigo-100 text-indigo-800 font-bold">
                  Active
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-heading text-indigo-950">
                  {computerMetrics.multiCourseCount}
                </span>
                <span className="text-xs text-indigo-600 font-medium">Taking 2+ Courses</span>
              </div>
            </div>

            <div
              onClick={() => setBatchFilter(batchFilter === "morning" ? "all" : "morning")}
              className={`p-4 rounded-lg border shadow-2xs flex flex-col gap-1 cursor-pointer transition-all ${
                batchFilter === "morning"
                  ? "bg-amber-50/80 border-amber-400"
                  : "bg-white border-surface-border hover:border-amber-300"
              }`}
            >
              <span className="text-xs text-amber-700 font-medium">🌅 Morning Batches</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-heading text-text-heading">
                  {computerMetrics.morningCount}
                </span>
                <span className="text-xs text-text-muted">Students (8 AM - 12 PM)</span>
              </div>
            </div>

            <div
              onClick={() => setBatchFilter(batchFilter === "evening" ? "all" : "evening")}
              className={`p-4 rounded-lg border shadow-2xs flex flex-col gap-1 cursor-pointer transition-all ${
                batchFilter === "evening"
                  ? "bg-purple-50/80 border-purple-400"
                  : "bg-white border-surface-border hover:border-purple-300"
              }`}
            >
              <span className="text-xs text-purple-700 font-medium">🌆 Evening Batches</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-heading text-text-heading">
                  {computerMetrics.eveningCount}
                </span>
                <span className="text-xs text-text-muted">Students (5 PM - 8 PM)</span>
              </div>
            </div>
          </div>

          {/* Division Controls Bar: Course Pills, Batch Selector & Search */}
          <div className="flex flex-col gap-3 bg-white p-4 rounded-lg border border-surface-border shadow-2xs">
            <div className="flex items-center justify-between flex-wrap gap-3">
              {/* Course Division Filter Tabs */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCourseFilter("all")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    courseFilter === "all"
                      ? "bg-text-heading text-white shadow-xs"
                      : "bg-surface-soft text-text-muted hover:text-text-heading hover:bg-slate-200"
                  }`}
                >
                  All Courses ({computerMetrics.total})
                </button>

                {/* Highlighted Multi-Course Filter Tab */}
                <button
                  type="button"
                  onClick={() => setCourseFilter("multi")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 ${
                    courseFilter === "multi"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
                  }`}
                >
                  <span>🎓</span>
                  <span>Multi-Course Students ({computerMetrics.multiCourseCount})</span>
                </button>

                {/* Specific Course Tabs */}
                {computerCourseList.slice(0, 8).map((c) => {
                  const courseCount = yearFilteredStudents.filter((s) => {
                    const courses = getStudentCourseList(s);
                    return courses.some((sc) => sc.courseSlug === c.slug);
                  }).length;

                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setCourseFilter(c.slug)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1 ${
                        courseFilter === c.slug
                          ? "bg-primary-red text-white shadow-xs"
                          : "bg-surface-soft text-text-muted hover:text-text-heading"
                      }`}
                    >
                      <span>{getCourseIcon(c.slug)}</span>
                      <span>
                        {c.name} ({courseCount})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Batch Timing Selector */}
              <div className="flex items-center gap-1 bg-surface-soft p-1 rounded-md border border-surface-border">
                <span className="text-[11px] font-semibold text-text-muted px-2">Batch:</span>
                {[
                  ["all", "All Batches"],
                  ["morning", "🌅 Morning"],
                  ["afternoon", "☀️ Afternoon"],
                  ["evening", "🌆 Evening"],
                ].map(([bVal, bLabel]) => (
                  <button
                    key={bVal}
                    type="button"
                    onClick={() => setBatchFilter(bVal)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                      batchFilter === bVal
                        ? "bg-white text-text-heading shadow-xs font-semibold"
                        : "text-text-muted hover:text-text-heading"
                    }`}
                  >
                    {bLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Search */}
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search students by name, single roll no, course, or timing..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:max-w-md rounded-md border border-surface-border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
              {(courseFilter !== "all" || batchFilter !== "all" || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setCourseFilter("all");
                    setBatchFilter("all");
                    setSearch("");
                  }}
                  className="text-xs font-semibold text-primary-red hover:underline whitespace-nowrap"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* DIVISION 1: MULTI-COURSE ENROLLED STUDENTS (DUAL / MULTIPLE PROGRAMS)     */}
          {/* ========================================================================= */}
          {(courseFilter === "all" || courseFilter === "multi") && (
            <div className="bg-white rounded-lg shadow-card border border-indigo-100 overflow-hidden">
              {/* Division Header Banner */}
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-900 text-white px-5 py-3.5 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🎓</span>
                  <div>
                    <h2 className="font-heading font-bold text-sm tracking-wide uppercase text-white flex items-center gap-2">
                      Multi-Course Students (Dual / Multiple Programs)
                      <span className="text-xs bg-indigo-700/80 text-indigo-100 font-semibold px-2.5 py-0.5 rounded-pill border border-indigo-500/50">
                        {multiCourseStudentsList.length} Students
                      </span>
                    </h2>
                    <p className="text-xs text-indigo-200 mt-0.5">
                      Students taking 2+ courses with distinct batch timings, one unified roll number, and unmerged fees.
                    </p>
                  </div>
                </div>
              </div>

              {/* Table of Multi-Course Students */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-indigo-50/60 text-left text-xs font-semibold text-indigo-950 uppercase tracking-wider border-b border-indigo-100">
                      <th className="px-5 py-3.5">Student Name &amp; Contact</th>
                      <th className="px-5 py-3.5">Single Roll No</th>
                      <th className="px-5 py-3.5">Enrolled Courses &amp; Batch Timings</th>
                      <th className="px-5 py-3.5">Course-Wise Fees (Unmerged)</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {multiCourseStudentsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-text-muted text-xs">
                          No multi-course students found matching the selected filters.
                        </td>
                      </tr>
                    ) : (
                      multiCourseStudentsList.map((s) => {
                        const courses = getStudentCourseList(s);
                        const grandTotal = courses.reduce((sum, c) => sum + c.fee, 0);
                        const grandPaid = courses.reduce((sum, c) => sum + c.paidFee, 0);
                        const grandDue = Math.max(0, grandTotal - grandPaid);

                        return (
                          <tr key={s.id} className="hover:bg-indigo-50/20 transition-colors">
                            {/* Student Name & Contact */}
                            <td className="px-5 py-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-text-heading text-sm">{s.name}</span>
                                <span className="text-xs text-text-muted">{s.email || "No email"}</span>
                                <span className="text-xs text-text-muted font-medium mt-0.5">
                                  📞 {s.mobile || "—"} {s.parentName ? `• Parent: ${s.parentName}` : ""}
                                </span>
                              </div>
                            </td>

                            {/* Unified Roll Number */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-900 font-bold text-xs border border-indigo-300 shadow-2xs font-mono">
                                🏷️ {s.rollNumber || "WD-2026-07"}
                              </span>
                              <span className="block text-[10px] text-text-muted mt-0.5">
                                Unified Student Roll
                              </span>
                            </td>

                            {/* Enrolled Courses & Respective Batch Timings */}
                            <td className="px-5 py-4">
                              <div className="flex flex-col gap-2">
                                {courses.map((c, idx) => (
                                  <div
                                    key={idx}
                                    className="p-2 rounded-md bg-surface-soft border border-surface-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-sm">{getCourseIcon(c.courseSlug)}</span>
                                      <span className="font-bold text-xs text-text-heading">
                                        {c.courseName}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-pill bg-white text-text-heading border border-surface-border">
                                        🕒 {c.timing}
                                      </span>
                                      <span className="text-[10px] text-text-muted font-medium">
                                        ({c.batch} Batch)
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>

                            {/* Course-Wise Fee Breakdown (Unmerged) */}
                            <td className="px-5 py-4">
                              <div className="flex flex-col gap-1.5 min-w-[200px]">
                                {courses.map((c, idx) => {
                                  const cDue = Math.max(0, c.fee - c.paidFee);
                                  const isFull = cDue === 0;
                                  return (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between text-xs px-2 py-1 rounded bg-slate-50 border border-slate-200"
                                    >
                                      <span className="font-medium text-slate-700 truncate max-w-[100px]">
                                        {c.courseName}:
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-semibold text-slate-900">
                                          ₹{c.fee.toLocaleString("en-IN")}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                            isFull
                                              ? "bg-emerald-100 text-emerald-800"
                                              : "bg-amber-100 text-amber-800"
                                          }`}
                                        >
                                          {isFull ? "Paid" : `₹${cDue.toLocaleString("en-IN")} Due`}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}

                                {/* Grand Total Note */}
                                <div className="flex items-center justify-between text-[11px] font-bold text-indigo-950 pt-1 border-t border-indigo-100">
                                  <span>Total: ₹{grandTotal.toLocaleString("en-IN")}</span>
                                  <span className={grandDue > 0 ? "text-primary-red" : "text-emerald-700"}>
                                    {grandDue > 0 ? `₹${grandDue.toLocaleString("en-IN")} Due` : "Fully Paid"}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="px-5 py-4 text-right whitespace-nowrap">
                              <Link
                                to={`/staff/student-details?id=${s.id}`}
                                className="text-indigo-700 hover:text-indigo-900 font-semibold hover:underline mr-3 text-xs bg-indigo-50 px-2 py-1 rounded border border-indigo-200"
                                title="View attendance, marks & fee record"
                              >
                                👤 Details
                              </Link>
                              <button
                                type="button"
                                onClick={() => generateStudentAdmissionFormPdf(s, { academicYear: selectedYear })}
                                className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline mr-3 text-xs bg-emerald-50 px-2 py-1 rounded border border-emerald-200"
                                title="Download official 1-page Admission Form PDF with all courses"
                              >
                                📄 Form
                              </button>
                              <button
                                onClick={() => openEdit(s)}
                                className="text-primary-red font-medium hover:underline mr-3 text-xs"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(s.id)}
                                className="text-text-muted font-medium hover:underline text-xs"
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
          )}

          {/* ========================================================================= */}
          {/* DIVISION 2: COURSE & BATCH DIVISIONS                                      */}
          {/* ========================================================================= */}
          {courseFilter !== "multi" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-heading font-bold text-base text-text-heading flex items-center gap-2">
                    <span>📂</span>
                    <span>Course &amp; Batch Divisions</span>
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Lists all students enrolled in each program and batch. Students taking multiple programs are also shown under each respective course division with their other enrolled courses indicated.
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-surface-soft border border-surface-border rounded-md text-text-heading">
                  {courseAndBatchDivisions.reduce((sum, d) => sum + d.entries.length, 0)} Total Enrollments
                </span>
              </div>

              {courseAndBatchDivisions.length === 0 ? (
                <div className="bg-white p-8 rounded-lg border border-surface-border text-center text-text-muted text-sm shadow-2xs">
                  No students found matching the selected filters.
                </div>
              ) : (
                courseAndBatchDivisions.map((div) => (
                  <div
                    key={div.key}
                    className="bg-white rounded-lg shadow-card border border-surface-border overflow-hidden"
                  >
                    {/* Course & Batch Division Header */}
                    <div className="bg-surface-soft px-5 py-3 border-b border-surface-border flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">{getCourseIcon(div.courseSlug)}</span>
                        <div>
                          <h4 className="font-heading font-bold text-sm text-text-heading">
                            {div.courseName}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-semibold text-primary-red bg-primary-lightred px-2 py-0.5 rounded-pill">
                              🕒 {div.timing}
                            </span>
                            <span className="text-xs text-text-muted capitalize">
                              {div.timingCat} Batch
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-white border border-surface-border text-text-heading shadow-2xs">
                        {div.entries.length} Students in this Batch
                      </span>
                    </div>

                    {/* Table for this Course-Batch division */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-white text-left text-xs font-semibold text-text-muted uppercase tracking-wider border-b border-surface-border">
                            <th className="px-5 py-3">Student Name</th>
                            <th className="px-5 py-3">Roll No.</th>
                            <th className="px-5 py-3">Enrolled Course Schedule</th>
                            <th className="px-5 py-3">Course Fee Status</th>
                            <th className="px-5 py-3">Mobile &amp; Parent</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-border">
                          {div.entries.map((entry) => {
                            const { student: s, course: c, isMultiCourse, otherCourses } = entry;
                            const cTotal = c.fee || 24000;
                            const cPaid = c.paidFee || 0;
                            const cDue = Math.max(0, cTotal - cPaid);
                            const grandTotal = isMultiCourse
                              ? getStudentCourseList(s).reduce((sum, item) => sum + item.fee, 0)
                              : cTotal;

                            return (
                              <tr key={`${div.key}-${s.id}`} className="hover:bg-surface-soft/40 transition-colors">
                                {/* Student Name, Multi-course indicator & other courses */}
                                <td className="px-5 py-3.5">
                                  <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-semibold text-text-heading">{s.name}</span>
                                      {isMultiCourse && (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-pill bg-indigo-100 text-indigo-900 border border-indigo-200">
                                          🎓 Multi-Course Student
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-xs text-text-muted">{s.email || "—"}</span>
                                    {isMultiCourse && otherCourses.length > 0 && (
                                      <div className="text-[11px] font-medium text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 flex items-center gap-1 w-fit">
                                        <span className="text-indigo-600 font-semibold">Also in:</span>
                                        <span className="font-bold">
                                          {otherCourses.map((oc) => `${oc.courseName} (${oc.timing})`).join(", ")}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </td>

                                {/* Single Roll Number */}
                                <td className="px-5 py-3.5 whitespace-nowrap">
                                  <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                    {s.rollNumber || "Not Assigned"}
                                  </span>
                                  {isMultiCourse && (
                                    <span className="block text-[10px] text-text-muted mt-0.5">
                                      Unified Student Roll
                                    </span>
                                  )}
                                </td>

                                {/* Specific Course & Timing */}
                                <td className="px-5 py-3.5">
                                  <div className="flex flex-col">
                                    <span className="text-xs font-semibold text-text-heading flex items-center gap-1">
                                      <span>{getCourseIcon(c.courseSlug)}</span>
                                      <span>{c.courseName}</span>
                                    </span>
                                    <span className="text-[11px] text-text-muted mt-0.5">
                                      🕒 {c.timing}
                                    </span>
                                  </div>
                                </td>

                                {/* Course Fee Status (Unmerged) */}
                                <td className="px-5 py-3.5 whitespace-nowrap">
                                  <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-1.5 text-xs">
                                      <span className="font-semibold text-text-heading">
                                        ₹{cTotal.toLocaleString("en-IN")}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                          cDue === 0
                                            ? "bg-emerald-100 text-emerald-800"
                                            : "bg-amber-100 text-amber-800"
                                        }`}
                                      >
                                        {cDue === 0 ? "Paid" : `₹${cDue.toLocaleString("en-IN")} Due`}
                                      </span>
                                    </div>
                                    {isMultiCourse && (
                                      <span className="text-[10px] text-text-muted">
                                        Course Fee (Comb: ₹{grandTotal.toLocaleString("en-IN")})
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* Mobile & Parent */}
                                <td className="px-5 py-3.5 text-text-body text-xs">
                                  <div>{s.mobile || "—"}</div>
                                  {s.parentName && (
                                    <div className="text-[11px] text-text-muted">P: {s.parentName}</div>
                                  )}
                                </td>

                                {/* Actions */}
                                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                  <Link
                                    to={`/staff/student-details?id=${s.id}`}
                                    className="text-indigo-700 hover:text-indigo-900 font-semibold hover:underline mr-3 text-xs bg-indigo-50 px-2 py-1 rounded border border-indigo-200"
                                    title="View attendance, marks & fee record"
                                  >
                                    👤 Details
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => generateStudentAdmissionFormPdf(s, { academicYear: selectedYear })}
                                    className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline mr-3 text-xs bg-emerald-50 px-2 py-1 rounded border border-emerald-200"
                                    title="Download 1-page Admission Form PDF"
                                  >
                                    📄 Form
                                  </button>
                                  <button
                                    onClick={() => openEdit(s)}
                                    className="text-primary-red font-medium hover:underline mr-3 text-xs"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDelete(s.id)}
                                    className="text-text-muted font-medium hover:underline text-xs"
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* COMMERCE INSTITUTE VIEW: Standard Class-wise and Batch-wise list */}
      {!isComputerDept && (
        <>
          <input
            type="text"
            placeholder="Search commerce students by name, roll number, class, or batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-sm border border-surface-border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 max-w-md"
          />

          <div className="bg-white rounded-lg shadow-card overflow-hidden border border-surface-border">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-soft text-left">
                    <th className="px-5 py-3.5 font-semibold text-text-heading">Name</th>
                    <th className="px-5 py-3.5 font-semibold text-text-heading">Roll No.</th>
                    <th className="px-5 py-3.5 font-semibold text-text-heading">Class</th>
                    <th className="px-5 py-3.5 font-semibold text-text-heading">Batch</th>
                    <th className="px-5 py-3.5 font-semibold text-text-heading">Annual Fees</th>
                    <th className="px-5 py-3.5 font-semibold text-text-heading">Mobile</th>
                    <th className="px-5 py-3.5 font-semibold text-text-heading text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {commerceFiltered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-text-muted">
                        No students found.
                      </td>
                    </tr>
                  ) : (
                    commerceFiltered.map((s, i) => {
                      const prevStudent = commerceFiltered[i - 1];
                      const prevGroup = prevStudent
                        ? `${getClassLabel(prevStudent.batch) || "Unassigned"}${prevStudent.section ? ` · Batch ${prevStudent.section}` : ""}`
                        : "";
                      const thisGroup = `${getClassLabel(s.batch) || "Unassigned"}${s.section ? ` · Batch ${s.section}` : ""}`;
                      const showGroupHeader = i === 0 || thisGroup !== prevGroup;

                      return (
                        <React.Fragment key={s.id}>
                          {showGroupHeader && (
                            <tr>
                              <td
                                colSpan={7}
                                className="px-5 py-2.5 bg-amber-50 text-amber-900 text-xs font-bold uppercase tracking-wide border-t border-b border-amber-200"
                              >
                                🏢 {thisGroup}
                              </td>
                            </tr>
                          )}
                          <tr className="border-t border-surface-border hover:bg-surface-soft/40">
                            <td className="px-5 py-3.5 font-medium text-text-heading">{s.name}</td>
                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-amber-900">
                              {s.rollNumber || "—"}
                            </td>
                            <td className="px-5 py-3.5 text-text-body">{s.class || getClassLabel(s.batch)}</td>
                            <td className="px-5 py-3.5 text-text-body">
                              {s.section ? `Batch ${s.section}` : "Regular"}
                            </td>
                            <td className="px-5 py-3.5 text-text-body text-xs">
                              ₹{Number(s.courseTotalFees || s.totalFee || 22000).toLocaleString("en-IN")}
                            </td>
                            <td className="px-5 py-3.5 text-text-body text-xs">{s.mobile || "—"}</td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <Link
                                to={`/staff/student-details?id=${s.id}`}
                                className="text-indigo-700 hover:text-indigo-900 font-semibold hover:underline mr-3 text-xs bg-indigo-50 px-2 py-1 rounded border border-indigo-200"
                                title="View attendance, marks & fee record"
                              >
                                👤 Details
                              </Link>
                              <button
                                type="button"
                                onClick={() => generateStudentAdmissionFormPdf(s, { academicYear: selectedYear })}
                                className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline mr-3 text-xs bg-emerald-50 px-2 py-1 rounded border border-emerald-200"
                                title="Download 1-page Admission Form PDF"
                              >
                                📄 Form
                              </button>
                              <button
                                onClick={() => openEdit(s)}
                                className="text-primary-red font-medium hover:underline mr-3 text-xs"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(s.id)}
                                className="text-text-muted font-medium hover:underline text-xs"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT STUDENT MODAL WITH MULTI-COURSE & UNMERGED FEES SUPPORT        */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4"
            onClick={() => setShowForm(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSave}
              className="bg-white rounded-lg shadow-elevated p-6 sm:p-8 max-w-xl w-full flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-surface-border pb-3">
                <h2 className="font-heading font-semibold text-xl text-text-heading">
                  {editingId ? "Edit Student Details" : "Add Student"}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-text-muted hover:text-text-heading text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Department Switcher inside modal */}
              {staffInstitute && staffInstitute !== "all" ? (
                <div className="flex items-center gap-2 p-2.5 bg-primary-lightred/40 border border-primary-lightred rounded-lg">
                  <span className="text-base">{staffInstitute === "computer" ? "💻" : "📘"}</span>
                  <div>
                    <span className="text-xs font-bold text-primary-red uppercase tracking-wide block">
                      {staffInstitute === "computer" ? "Computer Institute" : "Commerce Institute"}
                    </span>
                    <span className="text-[11px] text-text-muted">
                      {staffInstitute === "computer"
                        ? "Enrolling student with multi-course support and independent course fees"
                        : "Enrolling student in GSEB Commerce Classes"}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2 p-1 bg-surface-soft rounded-lg border border-surface-border">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, instituteType: "commerce" })}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      form.instituteType === "commerce"
                        ? "bg-white text-primary-red shadow-sm"
                        : "text-text-muted hover:text-text-heading"
                    }`}
                  >
                    📘 Commerce Classes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const existingCourses =
                        form.courses && form.courses.length > 0
                          ? form.courses
                          : [
                              {
                                courseSlug: "web-development",
                                courseName: "Web Development",
                                timing: defaultCourseTimings[0],
                                batch: "Morning",
                                fee: 25000,
                                paidFee: 25000,
                              },
                            ];
                      setForm({ ...form, instituteType: "computer", courses: existingCourses });
                    }}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      form.instituteType === "computer"
                        ? "bg-white text-primary-red shadow-sm"
                        : "text-text-muted hover:text-text-heading"
                    }`}
                  >
                    💻 Computer Classes (Multi-Course)
                  </button>
                </div>
              )}

              {/* Name and Single Unified Roll Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">Full Name *</span>
                  <input
                    value={form.name || ""}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    placeholder="e.g. Riya Mehta"
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">
                    Single Student Roll Number *
                  </span>
                  <input
                    value={form.rollNumber || ""}
                    onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                    required
                    placeholder="e.g. WD-2026-07"
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                  <span className="text-[10px] text-text-muted">
                    Single roll number shared across all enrolled courses.
                  </span>
                </label>
              </div>

              {/* COMPUTER CLASSES: Multi-Course configuration with unmerged fees */}
              {form.instituteType === "computer" ? (
                <div className="bg-surface-soft/80 p-4 rounded-lg border border-surface-border flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-heading font-semibold text-xs text-text-heading uppercase tracking-wide block">
                        Enrolled Courses &amp; Individual Fees
                      </span>
                      <span className="text-[11px] text-text-muted">
                        Each course has separate timings and unmerged fees.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          courses: [
                            ...form.courses,
                            {
                              courseSlug: "python-programming",
                              courseName: "Python Programming",
                              timing: "Evening: 5:00 PM – 7:00 PM",
                              batch: "Evening",
                              fee: 20000,
                              paidFee: 10000,
                            },
                          ],
                        })
                      }
                      className="text-xs font-bold text-primary-red hover:underline px-2 py-1 bg-white border border-primary-red/30 rounded"
                    >
                      + Add Course
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {form.courses.map((cItem, cIdx) => (
                      <div
                        key={cIdx}
                        className="bg-white p-3.5 rounded-md border border-surface-border flex flex-col gap-3 shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            Course {cIdx + 1}
                          </span>
                          {form.courses.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = form.courses.filter((_, i) => i !== cIdx);
                                setForm({ ...form, courses: updated });
                              }}
                              className="text-[11px] text-primary-red font-semibold hover:underline"
                            >
                              Remove Course
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <label className="flex flex-col gap-1">
                            <span className="text-[11px] text-text-muted">Select Course</span>
                            <select
                              value={cItem.courseSlug}
                              onChange={(e) => {
                                const slug = e.target.value;
                                const matched = computerCourseList.find((cc) => cc.slug === slug);
                                const updated = [...form.courses];
                                updated[cIdx] = {
                                  ...updated[cIdx],
                                  courseSlug: slug,
                                  courseName: matched ? matched.name : slug,
                                };
                                setForm({ ...form, courses: updated });
                              }}
                              className="rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-medium"
                            >
                              {computerCourseList.map((cc) => (
                                <option key={cc.slug} value={cc.slug}>
                                  {cc.name}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="flex flex-col gap-1">
                            <span className="text-[11px] text-text-muted">Batch Timing</span>
                            <select
                              value={cItem.timing}
                              onChange={(e) => {
                                const updated = [...form.courses];
                                updated[cIdx] = { ...updated[cIdx], timing: e.target.value };
                                setForm({ ...form, courses: updated });
                              }}
                              className="rounded-sm border border-surface-border px-2.5 py-1.5 text-xs font-semibold text-primary-red"
                            >
                              {defaultCourseTimings.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                              <option value="Morning: 7:00 AM – 9:00 AM">Morning: 7:00 AM – 9:00 AM</option>
                              <option value="Evening: 5:00 PM – 7:00 PM">Evening: 5:00 PM – 7:00 PM</option>
                            </select>
                          </label>
                        </div>

                        {/* Unmerged Fee Fields for this course */}
                        <div className="grid grid-cols-2 gap-2.5 bg-surface-soft p-2.5 rounded border border-surface-border/60">
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-text-muted font-bold uppercase">
                              Course Total Fee (₹)
                            </span>
                            <input
                              type="number"
                              value={cItem.fee || ""}
                              onChange={(e) => {
                                const updated = [...form.courses];
                                updated[cIdx] = { ...updated[cIdx], fee: Number(e.target.value) };
                                setForm({ ...form, courses: updated });
                              }}
                              className="rounded-sm border border-surface-border px-2 py-1 text-xs font-bold"
                            />
                          </label>

                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-text-muted font-bold uppercase">
                              Course Paid Fee (₹)
                            </span>
                            <input
                              type="number"
                              value={cItem.paidFee || ""}
                              onChange={(e) => {
                                const updated = [...form.courses];
                                updated[cIdx] = { ...updated[cIdx], paidFee: Number(e.target.value) };
                                setForm({ ...form, courses: updated });
                              }}
                              className="rounded-sm border border-surface-border px-2 py-1 text-xs font-bold text-emerald-700"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary of Course Fees */}
                  <div className="p-3 bg-white rounded border border-indigo-200 flex items-center justify-between text-xs font-bold">
                    <span className="text-indigo-950">Grand Combined Fees:</span>
                    <div className="flex items-center gap-3">
                      <span>
                        Total: ₹
                        {form.courses
                          .reduce((sum, c) => sum + Number(c.fee || 0), 0)
                          .toLocaleString("en-IN")}
                      </span>
                      <span className="text-emerald-700">
                        Paid: ₹
                        {form.courses
                          .reduce((sum, c) => sum + Number(c.paidFee || 0), 0)
                          .toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* COMMERCE CLASSES: Standard fields */
                <div className="grid grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-text-heading">Class</span>
                    <select
                      value={form.batch || ""}
                      onChange={(e) => {
                        const selected = getAllGroups().find((g) => g.id === e.target.value);
                        setForm({
                          ...form,
                          batch: e.target.value,
                          class: selected ? selected.name : form.class,
                        });
                      }}
                      required
                      className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    >
                      <option value="">Select class</option>
                      {getAllGroups()
                        .filter((g) => g.institute === "commerce")
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-text-heading">Batch</span>
                    <select
                      value={form.section || ""}
                      onChange={(e) => setForm({ ...form, section: e.target.value })}
                      className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    >
                      <option value="">No batch</option>
                      <option value="A">Batch A</option>
                      <option value="B">Batch B</option>
                      <option value="C">Batch C</option>
                    </select>
                  </label>
                </div>
              )}

              {/* Parent & Contact Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">Parent Name</span>
                  <input
                    value={form.parentName || ""}
                    onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                    placeholder="e.g. Sanjay Mehta"
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">Mobile Number</span>
                  <input
                    value={form.mobile || ""}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="+91 98111 22334"
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
              </div>

              {/* Portal Login Credentials */}
              <div className="h-px bg-surface-border my-1" />
              <span className="text-[13px] font-semibold text-text-heading">
                Student Portal Credentials {profile?.role === "admin" ? "(Editable by Admin)" : "(Optional)"}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">Student Login ID</span>
                  <input
                    type="text"
                    value={form.studentId || ""}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    placeholder="e.g. STU-COMP-2026-001"
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm font-mono font-bold text-primary-red focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">Login Email</span>
                  <input
                    type="email"
                    autoComplete="off"
                    value={form.email || ""}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="student@example.com"
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-text-heading">
                    {editingId ? "Password (leave blank to keep)" : "Password"}
                  </span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={form.loginPassword || ""}
                    onChange={(e) => setForm({ ...form, loginPassword: e.target.value })}
                    placeholder={editingId ? "Leave blank to keep current" : "Enter portal password"}
                    className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
              </div>

              {/* Form Buttons */}
              <div className="flex gap-3 mt-3">
                <Button type="submit" variant="primary" disabled={saving} className="flex-1">
                  {saving ? "Saving..." : "Save Student"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
