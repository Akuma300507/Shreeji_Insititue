import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  watchAllStudents,
  watchAttendanceForStudent,
  watchResultsForStudent,
  watchFeesForStudent,
  summarizeAttendance,
  groupResultsByTest,
  getFeeInstallments,
  feeStatus,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import {
  getClassLabel,
  filterByClassBatch,
  filterStudentsByInstitute,
  getInstituteLabel,
} from "../../data/commerce.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import {
  generateStudentAdmissionFormPdf,
  generateAllStudentsAdmissionFormsPdf,
} from "../../services/admissionPdfService.js";

function formatINR(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

const gradeColor = {
  "A+": "text-status-success bg-status-success/10",
  A: "text-status-success bg-status-success/10",
  "B+": "text-status-gold bg-status-gold/10",
  B: "text-status-gold bg-status-gold/10",
  C: "text-primary-red bg-primary-red/10",
  D: "text-primary-red bg-primary-red/10",
  F: "text-primary-red bg-primary-red/10",
};

const statusStyles = {
  Paid: "bg-status-success/10 text-status-success border-status-success/20",
  "Partially Paid": "bg-status-gold/10 text-status-gold border-status-gold/20",
  Due: "bg-surface-soft text-text-body border-surface-border",
  Overdue: "bg-primary-red/10 text-primary-red border-primary-red/20",
};

export default function TeacherStudentDetails() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const [searchParams] = useSearchParams();
  const paramStudentId = searchParams.get("id");

  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "attendance" | "marks" | "fees"

  // Details for the currently selected student
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [testResults, setTestResults] = useState([]);
  const [feeRecords, setFeesRecords] = useState([]);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [attendanceCourseFilter, setAttendanceCourseFilter] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const isComputer = profile?.institute === "computer";
  const classTerm = isComputer ? "Course" : "Class";
  const batchTerm = "Batch";

  useEffect(() => {
    return watchAllStudents(setStudents);
  }, []);

  const staffStudents = useMemo(() => {
    const instStudents = filterStudentsByInstitute(students, profile?.institute);
    if (selectedYear && selectedYear !== "all") {
      return instStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear));
    }
    return instStudents;
  }, [students, profile?.institute, selectedYear]);

  const hasSelection = Boolean(selectedClass && selectedBatch);

  const filteredStudents = useMemo(() => {
    const baseList = hasSelection
      ? filterByClassBatch(staffStudents, selectedClass, selectedBatch)
      : staffStudents;
    return baseList.filter((s) =>
      `${s.name} ${s.rollNumber || ""} ${s.email || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [staffStudents, selectedClass, selectedBatch, search, hasSelection]);

  // Keep selected student synchronized from query param or list
  useEffect(() => {
    if (paramStudentId && staffStudents.some((s) => s.id === paramStudentId)) {
      setSelectedStudentId(paramStudentId);
    }
  }, [paramStudentId, staffStudents]);

  const activeStudent = useMemo(() => {
    return staffStudents.find((s) => s.id === selectedStudentId) || null;
  }, [staffStudents, selectedStudentId]);

  // When class/batch changes or first loads, default to first student if available
  useEffect(() => {
    if (!selectedStudentId && filteredStudents.length > 0) {
      setSelectedStudentId(filteredStudents[0].id);
    } else if (selectedStudentId && !filteredStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(filteredStudents[0]?.id || "");
    }
  }, [filteredStudents, selectedStudentId]);

  // Watch selected student's data
  useEffect(() => {
    if (!selectedStudentId) {
      setAttendanceRecords([]);
      setTestResults([]);
      setFeesRecords([]);
      return;
    }

    const unsubAttendance = watchAttendanceForStudent(selectedStudentId, setAttendanceRecords);
    const unsubResults = watchResultsForStudent(selectedStudentId, setTestResults);
    const unsubFees = watchFeesForStudent(selectedStudentId, setFeesRecords);

    return () => {
      unsubAttendance();
      unsubResults();
      unsubFees();
    };
  }, [selectedStudentId]);

  // Calculations for active student
  const attendanceSummary = useMemo(() => {
    return summarizeAttendance(attendanceRecords);
  }, [attendanceRecords]);

  const monthlyAttendance = useMemo(() => {
    const now = new Date();
    return summarizeAttendance(attendanceRecords, {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    });
  }, [attendanceRecords]);

  const groupedTests = useMemo(() => {
    return groupResultsByTest(testResults);
  }, [testResults]);

  const testPercentages = groupedTests.map((t) => t.overallPercentage);
  const avgTestPercentage = testPercentages.length
    ? Math.round(testPercentages.reduce((a, b) => a + b, 0) / testPercentages.length)
    : 0;
  const bestTestScore = testPercentages.length ? Math.max(...testPercentages) : 0;

  const totalFeeAmount = feeRecords.reduce((sum, f) => sum + Number(f.totalAmount || 0), 0);
  const totalFeePaid = feeRecords.reduce((sum, f) => sum + Number(f.amountPaid || 0), 0);
  const totalFeeBalance = Math.max(0, totalFeeAmount - totalFeePaid);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
              Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
              {staffStudents.length} Students
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">
            Student Details & Records
          </h1>
          <p className="text-text-muted mt-1">
            Select a {classTerm.toLowerCase()} and {batchTerm.toLowerCase()} to inspect enrolled student profiles, attendance history, test marks, and fee payment status.
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingPdf || staffStudents.length === 0}
          onClick={async () => {
            setDownloadingPdf(true);
            try {
              await generateAllStudentsAdmissionFormsPdf(staffStudents, {
                academicYear: selectedYear,
              });
            } catch (err) {
              alert("Error generating admission forms PDF: " + err.message);
            } finally {
              setDownloadingPdf(false);
            }
          }}
          className="self-start sm:self-center px-4 py-2.5 rounded-sm bg-primary-red hover:bg-red-600 text-white text-xs font-semibold shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
          title="Download 1-page admission form for all students in scope"
        >
          <span>📥</span>
          <span>{downloadingPdf ? "Generating PDF..." : `Download All Admission Forms (PDF) (${staffStudents.length})`}</span>
        </button>
      </div>

      {/* Filter Card: Class and Batch Select */}
      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ClassBatchSelect
            students={staffStudents}
            classValue={selectedClass}
            batchValue={selectedBatch}
            onClassChange={(val) => {
              setSelectedClass(val);
              setSelectedStudentId("");
            }}
            onBatchChange={(val) => {
              setSelectedBatch(val);
              setSelectedStudentId("");
            }}
            allowAllClasses={false}
            allowAllBatches={false}
            institute={profile?.institute !== "all" ? profile?.institute : undefined}
            classLabel={classTerm}
            batchLabel={batchTerm}
          />

          {hasSelection && (
            <div className="text-xs text-text-muted font-medium bg-surface-soft px-3 py-1.5 rounded-full border border-surface-border">
              {filteredStudents.length} student{filteredStudents.length !== 1 ? "s" : ""} enrolled
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {!hasSelection ? (
        <div className="bg-white rounded-lg shadow-card py-16 px-6 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-primary-red/10 text-primary-red flex items-center justify-center text-3xl mb-4">
            🎓
          </div>
          <h2 className="font-heading font-semibold text-xl text-text-heading">
            Please Select {classTerm} & {batchTerm}
          </h2>
          <p className="text-text-muted text-sm max-w-md mt-2">
            Choose a {classTerm.toLowerCase()} and {batchTerm.toLowerCase()} from the dropdowns above to display the list of students and access their comprehensive academic and attendance records.
          </p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card py-16 px-6 text-center text-text-muted text-sm">
          No students found matching this {classTerm.toLowerCase()} and {batchTerm.toLowerCase()}.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Student List */}
          <div className="lg:col-span-4 bg-white rounded-lg shadow-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-surface-border">
              <span className="font-semibold text-sm text-text-heading">
                Students ({filteredStudents.length})
              </span>
              <span className="text-xs text-text-muted">Click to view details</span>
            </div>

            {/* Search within list */}
            <input
              type="text"
              placeholder="Filter by name, roll no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-sm border border-surface-border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
            />

            {/* Student Items List */}
            <div className="flex flex-col gap-1.5 max-h-[600px] overflow-y-auto pr-1">
              {filteredStudents.map((s) => {
                const isSelected = s.id === selectedStudentId;
                const initials = s.name
                  ? s.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  : "?";

                const courseOrTiming =
                  Array.isArray(s.courses) && s.courses.length > 0
                    ? s.courses.find((c) => c.courseSlug === selectedClass)?.timing ||
                      s.courses[0]?.courseName ||
                      "Computer Course"
                    : s.section
                    ? `Batch ${s.section}`
                    : "Regular";

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(s.id);
                    }}
                    className={`w-full text-left p-3 rounded-md transition-all flex items-center gap-3 border ${
                      isSelected
                        ? "bg-primary-red/5 border-primary-red shadow-sm ring-1 ring-primary-red"
                        : "bg-white border-surface-border hover:bg-surface-soft"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        isSelected
                          ? "bg-primary-red text-white"
                          : "bg-surface-soft text-text-heading border border-surface-border"
                      }`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-semibold text-sm truncate ${
                            isSelected ? "text-primary-red" : "text-text-heading"
                          }`}
                        >
                          {s.name}
                        </span>
                        {s.rollNumber && (
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-soft text-text-muted">
                            #{s.rollNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-muted truncate mt-0.5">
                        {courseOrTiming}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detailed View of Selected Student */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {!activeStudent ? (
              <div className="bg-white rounded-lg shadow-card p-12 text-center text-text-muted flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-surface-soft text-text-muted flex items-center justify-center text-2xl mb-3">
                  👈
                </div>
                <h3 className="font-heading font-semibold text-base text-text-heading">
                  No Student Selected
                </h3>
                <p className="text-xs text-text-muted mt-1">
                  Click on any student from the list on the left to view their complete academic, attendance, and fee details.
                </p>
              </div>
            ) : (
              <>
                {/* Student Profile Header Card */}
                <div className="bg-white rounded-lg shadow-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-l-4 border-primary-red">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-primary-red/10 text-primary-red flex items-center justify-center text-xl font-bold flex-shrink-0">
                      {activeStudent.name
                        ? activeStudent.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()
                        : "S"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-heading font-bold text-xl text-text-heading">
                          {activeStudent.name}
                        </h2>
                        {activeStudent.rollNumber && (
                          <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-surface-soft text-text-heading border border-surface-border">
                            Roll #{activeStudent.rollNumber}
                          </span>
                        )}
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary-red/10 text-primary-red">
                          {getInstituteLabel(activeStudent.institute)}
                        </span>
                      </div>
                      <p className="text-xs text-text-muted mt-1">
                        {activeStudent.email || "No email"} · {activeStudent.mobile || "No phone"}
                      </p>
                    </div>
                  </div>

                  {/* Summary Metric Badges & Download Admission Form Button */}
                  <div className="flex flex-col sm:items-end gap-2.5">
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={async () => {
                        setDownloadingPdf(true);
                        try {
                          await generateStudentAdmissionFormPdf(activeStudent, {
                            academicYear: selectedYear,
                          });
                        } catch (err) {
                          alert("Error generating admission form: " + err.message);
                        } finally {
                          setDownloadingPdf(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-sm bg-primary-red hover:bg-red-600 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
                      title="Download official 1-page Admission Form PDF for this student"
                    >
                      <span>📄</span>
                      <span>{downloadingPdf ? "Generating..." : "Download Admission Form (PDF)"}</span>
                    </button>

                    <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                      <div className="bg-surface-soft px-3 py-1.5 rounded-md text-center border border-surface-border">
                        <div className="text-[10px] text-text-muted uppercase font-medium">Attendance</div>
                        <div className={`font-heading font-bold text-sm ${attendanceSummary.percentage >= 75 ? "text-status-success" : "text-primary-red"}`}>
                          {attendanceSummary.percentage}%
                        </div>
                      </div>
                      <div className="bg-surface-soft px-3 py-1.5 rounded-md text-center border border-surface-border">
                        <div className="text-[10px] text-text-muted uppercase font-medium">Test Avg</div>
                        <div className="font-heading font-bold text-sm text-text-heading">
                          {avgTestPercentage}%
                        </div>
                      </div>
                      <div className="bg-surface-soft px-3 py-1.5 rounded-md text-center border border-surface-border">
                        <div className="text-[10px] text-text-muted uppercase font-medium">Fees</div>
                        <div className={`font-heading font-bold text-sm ${totalFeeBalance === 0 ? "text-status-success" : "text-primary-red"}`}>
                          {totalFeeBalance === 0 ? "Paid" : `Due ${formatINR(totalFeeBalance)}`}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Navigation Tabs */}
                <div className="flex border-b border-surface-border bg-white rounded-t-lg px-4 pt-2 gap-1 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTab("overview")}
                    className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-all border-b-2 ${
                      activeTab === "overview"
                        ? "border-primary-red text-primary-red bg-primary-red/5"
                        : "border-transparent text-text-muted hover:text-text-heading"
                    }`}
                  >
                    👤 Overview & Info
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("marks")}
                    className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-all border-b-2 ${
                      activeTab === "marks"
                        ? "border-primary-red text-primary-red bg-primary-red/5"
                        : "border-transparent text-text-muted hover:text-text-heading"
                    }`}
                  >
                    📊 Test Results ({groupedTests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("attendance")}
                    className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-all border-b-2 ${
                      activeTab === "attendance"
                        ? "border-primary-red text-primary-red bg-primary-red/5"
                        : "border-transparent text-text-muted hover:text-text-heading"
                    }`}
                  >
                    ✅ Attendance ({attendanceRecords.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("fees")}
                    className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-all border-b-2 ${
                      activeTab === "fees"
                        ? "border-primary-red text-primary-red bg-primary-red/5"
                        : "border-transparent text-text-muted hover:text-text-heading"
                    }`}
                  >
                    💳 Fee Status ({feeRecords.length})
                  </button>
                </div>

                {/* Tab 1: Overview */}
                {activeTab === "overview" && (
                  <div className="bg-white rounded-b-lg shadow-card p-6 flex flex-col gap-6">
                    <div>
                      <h3 className="font-heading font-semibold text-sm text-text-heading mb-3 border-b border-surface-border pb-2">
                        Enrolled Courses & Batch Schedule
                      </h3>
                      {Array.isArray(activeStudent.courses) && activeStudent.courses.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {activeStudent.courses.map((c, i) => (
                            <div key={i} className="p-3 bg-surface-soft rounded-md border border-surface-border">
                              <div className="font-semibold text-sm text-text-heading">{c.courseName}</div>
                              <div className="text-xs text-text-muted mt-1">🕒 Timing: {c.timing || "Regular"}</div>
                              <div className="text-xs text-text-muted mt-0.5">🏷️ Batch: {c.batch || "Regular"}</div>
                              <div className="text-xs text-text-muted mt-0.5 font-mono">Roll: #{activeStudent.rollNumber || c.rollNumber}</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-3 bg-surface-soft rounded-md border border-surface-border flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-sm text-text-heading">
                              {activeStudent.class || getClassLabel(activeStudent.batch)}
                            </div>
                            <div className="text-xs text-text-muted mt-1">
                              Section / Batch: {activeStudent.section || "A"}
                            </div>
                          </div>
                          <span className="text-xs font-medium bg-white px-2.5 py-1 rounded border border-surface-border">
                            Commerce GSEB
                          </span>
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="font-heading font-semibold text-sm text-text-heading mb-3 border-b border-surface-border pb-2">
                        Contact & Guardian Details
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-text-muted font-medium">Student Mobile</span>
                          <span className="text-text-heading font-medium">{activeStudent.mobile || "—"}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-text-muted font-medium">Student Email</span>
                          <span className="text-text-heading font-medium">{activeStudent.email || "—"}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-text-muted font-medium">Parent / Guardian Name</span>
                          <span className="text-text-heading font-medium">{activeStudent.parentName || "—"}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-text-muted font-medium">Parent Contact</span>
                          <span className="text-text-heading font-medium">{activeStudent.parentMobile || activeStudent.mobile || "—"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Test Results & Marks */}
                {activeTab === "marks" && (
                  <div className="bg-white rounded-b-lg shadow-card p-6 flex flex-col gap-6">
                    {/* Performance Summary Cards */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                        <span className="text-xs text-text-muted">Tests Taken</span>
                        <div className="font-heading font-bold text-lg text-text-heading mt-1">
                          {groupedTests.length}
                        </div>
                      </div>
                      <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                        <span className="text-xs text-text-muted">Average Score</span>
                        <div className="font-heading font-bold text-lg text-text-heading mt-1">
                          {avgTestPercentage}%
                        </div>
                      </div>
                      <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                        <span className="text-xs text-text-muted">Best Score</span>
                        <div className="font-heading font-bold text-lg text-status-success mt-1">
                          {bestTestScore}%
                        </div>
                      </div>
                    </div>

                    {/* Grouped Tests List */}
                    {groupedTests.length === 0 ? (
                      <div className="text-center py-8 text-text-muted text-sm border border-dashed border-surface-border rounded-md">
                        No test results recorded for this student yet.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {groupedTests.map((test, idx) => (
                          <div key={idx} className="border border-surface-border rounded-lg overflow-hidden">
                            <div className="bg-surface-soft px-4 py-3 flex items-center justify-between flex-wrap gap-2 border-b border-surface-border">
                              <div>
                                <span className="font-semibold text-sm text-text-heading">
                                  {test.testName}
                                </span>
                                <span className="text-xs text-text-muted ml-2">
                                  📅 {test.testDate || "—"}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white border border-surface-border">
                                  Total: {test.obtainedTotal} / {test.marksTotal}
                                </span>
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-status-success/10 text-status-success">
                                  {test.overallPercentage}%
                                </span>
                              </div>
                            </div>
                            <table className="w-full text-xs">
                              <thead className="bg-white border-b border-surface-border text-left text-text-muted">
                                <tr>
                                  <th className="px-4 py-2 font-medium">Subject</th>
                                  <th className="px-4 py-2 font-medium">Marks Obtained</th>
                                  <th className="px-4 py-2 font-medium">Total Marks</th>
                                  <th className="px-4 py-2 font-medium">Grade</th>
                                </tr>
                              </thead>
                              <tbody>
                                {test.entries.map((r) => (
                                  <tr key={r.id} className="border-b border-surface-border last:border-0">
                                    <td className="px-4 py-2 font-medium text-text-heading">{r.subject}</td>
                                    <td className="px-4 py-2 text-text-body">{r.marksObtained}</td>
                                    <td className="px-4 py-2 text-text-muted">{r.totalMarks}</td>
                                    <td className="px-4 py-2">
                                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${gradeColor[r.grade] || "text-text-muted"}`}>
                                        {r.grade}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 3: Attendance Records in Month Form & History */}
                {activeTab === "attendance" && (() => {
                  // Monthly Attendance Calculations
                  const [selYear, selMonthNum] = selectedMonth.split("-").map(Number);
                  const daysInMonth = new Date(selYear, selMonthNum, 0).getDate();
                  const firstDayOfWeek = (new Date(selYear, selMonthNum - 1, 1).getDay() + 6) % 7; // 0=Mon, 6=Sun

                  const currentRecords = attendanceCourseFilter === "all"
                    ? attendanceRecords
                    : attendanceRecords.filter((r) => r.courseSlug === attendanceCourseFilter || !r.courseSlug);

                  const monthRecords = currentRecords.filter((r) => r.date && r.date.startsWith(selectedMonth));
                  const presentCount = monthRecords.filter((r) => r.status === "present" || r.status === "P").length;
                  const absentCount = monthRecords.filter((r) => r.status === "absent" || r.status === "A").length;
                  const monthTotal = presentCount + absentCount;
                  const monthPct = monthTotal > 0 ? Math.round((presentCount / monthTotal) * 100) : 0;

                  // Course-specific overall summary
                  const currentSummary = summarizeAttendance(currentRecords);

                  // Month display name e.g. "October 2026"
                  const monthDateObj = new Date(selYear, selMonthNum - 1, 1);
                  const monthDisplayName = monthDateObj.toLocaleString("en-US", { month: "long", year: "numeric" });

                  // Generate months list for dropdown
                  const availableMonths = [];
                  for (let m = 0; m < 12; m++) {
                    const d = new Date(selYear, m, 1);
                    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                    availableMonths.push({
                      value: val,
                      label: d.toLocaleString("en-US", { month: "long", year: "numeric" }),
                    });
                  }

                  const handlePrevMonth = () => {
                    const d = new Date(selYear, selMonthNum - 2, 1);
                    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
                  };

                  const handleNextMonth = () => {
                    const d = new Date(selYear, selMonthNum, 1);
                    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
                  };

                  return (
                    <div className="bg-white rounded-b-lg shadow-card p-6 flex flex-col gap-6">
                      {/* Multi-course filter tabs for staff */}
                      {Array.isArray(activeStudent.courses) && activeStudent.courses.length > 1 && (
                        <div className="flex items-center justify-between gap-3 p-3 bg-blue-50/70 border border-blue-200 rounded-md flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="text-base">🎓</span>
                            <span className="text-xs font-semibold text-text-heading">
                              Course Attendance Filter:
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setAttendanceCourseFilter("all")}
                              className={`text-xs font-semibold px-3 py-1 rounded-pill transition-colors ${
                                attendanceCourseFilter === "all"
                                  ? "bg-brand-blue text-white"
                                  : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
                              }`}
                            >
                              All Courses
                            </button>
                            {activeStudent.courses.map((c) => (
                              <button
                                key={c.courseSlug}
                                type="button"
                                onClick={() => setAttendanceCourseFilter(c.courseSlug)}
                                className={`text-xs font-semibold px-3 py-1 rounded-pill transition-colors ${
                                  attendanceCourseFilter === c.courseSlug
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

                      {/* Overall summary statistics */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                          <span className="text-xs text-text-muted">Overall Rate</span>
                          <div className={`font-heading font-bold text-lg mt-1 ${currentSummary.percentage >= 75 ? "text-status-success" : "text-primary-red"}`}>
                            {currentSummary.percentage}%
                          </div>
                        </div>
                        <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                          <span className="text-xs text-text-muted">Total Classes</span>
                          <div className="font-heading font-bold text-lg text-text-heading mt-1">
                            {currentSummary.total}
                          </div>
                        </div>
                        <div className="bg-status-success/5 p-3 rounded-md text-center border border-status-success/20">
                          <span className="text-xs text-status-success">Present Days</span>
                          <div className="font-heading font-bold text-lg text-status-success mt-1">
                            {attendanceSummary.present}
                          </div>
                        </div>
                        <div className="bg-primary-red/5 p-3 rounded-md text-center border border-primary-red/20">
                          <span className="text-xs text-primary-red">Absent Days</span>
                          <div className="font-heading font-bold text-lg text-primary-red mt-1">
                            {attendanceSummary.absent}
                          </div>
                        </div>
                      </div>

                      {/* Month Form Attendance Card */}
                      <div className="bg-surface-soft/60 rounded-lg p-5 border border-surface-border flex flex-col gap-4">
                        {/* Month Selector Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-md border border-surface-border">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handlePrevMonth}
                              className="px-2.5 py-1 text-xs font-semibold rounded bg-surface-soft hover:bg-surface-border text-text-heading transition-colors"
                              title="Previous Month"
                            >
                              ◀ Prev
                            </button>
                            <span className="font-heading font-bold text-sm text-text-heading">
                              📅 {monthDisplayName} Attendance Form
                            </span>
                            <button
                              type="button"
                              onClick={handleNextMonth}
                              className="px-2.5 py-1 text-xs font-semibold rounded bg-surface-soft hover:bg-surface-border text-text-heading transition-colors"
                              title="Next Month"
                            >
                              Next ▶
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-text-muted">Jump to month:</span>
                            <select
                              value={selectedMonth}
                              onChange={(e) => setSelectedMonth(e.target.value)}
                              className="text-xs font-medium rounded border border-surface-border bg-white px-2.5 py-1 text-text-heading focus:outline-none"
                            >
                              {availableMonths.map((m) => (
                                <option key={m.value} value={m.value}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Month KPI Summary Banner */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                          <div className="bg-white p-2.5 rounded border border-surface-border">
                            <span className="text-[10px] text-text-muted uppercase font-semibold">Monthly Rate</span>
                            <div className={`font-bold text-base mt-0.5 ${monthPct >= 75 ? "text-status-success" : "text-primary-red"}`}>
                              {monthTotal > 0 ? `${monthPct}%` : "—"}
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded border border-surface-border">
                            <span className="text-[10px] text-text-muted uppercase font-semibold">Classes Marked</span>
                            <div className="font-bold text-base text-text-heading mt-0.5">
                              {monthTotal}
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded border border-surface-border">
                            <span className="text-[10px] text-status-success uppercase font-semibold">Present (P)</span>
                            <div className="font-bold text-base text-status-success mt-0.5">
                              {presentCount}
                            </div>
                          </div>
                          <div className="bg-white p-2.5 rounded border border-surface-border">
                            <span className="text-[10px] text-primary-red uppercase font-semibold">Absent (A)</span>
                            <div className="font-bold text-base text-primary-red mt-0.5">
                              {absentCount}
                            </div>
                          </div>
                        </div>

                        {/* Calendar Grid Form */}
                        <div className="bg-white rounded-md border border-surface-border p-3 overflow-x-auto">
                          <div className="min-w-[560px]">
                            {/* Days of week header */}
                            <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-text-muted uppercase pb-2 border-b border-surface-border">
                              <div>Mon</div>
                              <div>Tue</div>
                              <div>Wed</div>
                              <div>Thu</div>
                              <div>Fri</div>
                              <div>Sat</div>
                              <div className="text-red-500">Sun</div>
                            </div>

                            {/* Calendar Days */}
                            <div className="grid grid-cols-7 gap-1 pt-2">
                              {/* Empty offset padding for days before the 1st */}
                              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                                <div key={`empty-${i}`} className="h-16 bg-slate-50/50 rounded-sm border border-dashed border-slate-100" />
                              ))}

                              {/* Days of the month */}
                              {Array.from({ length: daysInMonth }).map((_, idx) => {
                                const dayNum = idx + 1;
                                const dateStr = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
                                const dayOfWeek = (new Date(selYear, selMonthNum - 1, dayNum).getDay() + 6) % 7;
                                const isSunday = dayOfWeek === 6;

                                const record = monthRecords.find((r) => r.date === dateStr);
                                const isPresent = record && (record.status === "present" || record.status === "P");
                                const isAbsent = record && (record.status === "absent" || record.status === "A");

                                return (
                                  <div
                                    key={dayNum}
                                    className={`h-16 rounded-sm p-1.5 flex flex-col justify-between border transition-all ${
                                      isPresent
                                        ? "bg-emerald-50/80 border-emerald-300 text-emerald-900"
                                        : isAbsent
                                        ? "bg-red-50/80 border-red-300 text-red-900"
                                        : isSunday
                                        ? "bg-slate-100/60 border-slate-200 text-slate-400"
                                        : "bg-white border-surface-border text-text-body hover:bg-slate-50"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs">{dayNum}</span>
                                      {isSunday && (
                                        <span className="text-[9px] font-semibold text-slate-400">Sun</span>
                                      )}
                                    </div>

                                    <div className="text-center">
                                      {isPresent ? (
                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white shadow-2xs">
                                          ✓ P
                                        </span>
                                      ) : isAbsent ? (
                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary-red text-white shadow-2xs">
                                          ✕ A
                                        </span>
                                      ) : isSunday ? (
                                        <span className="text-[9px] text-slate-400">Holiday</span>
                                      ) : (
                                        <span className="text-[10px] text-slate-300">—</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Detailed Log Table */}
                      <div>
                        <h4 className="font-semibold text-xs text-text-heading mb-3 uppercase tracking-wider">
                          Full Attendance Log ({currentRecords.length} total records)
                        </h4>
                        {currentRecords.length === 0 ? (
                          <div className="text-center py-8 text-text-muted text-sm border border-dashed border-surface-border rounded-md">
                            No attendance records match the selected filter.
                          </div>
                        ) : (
                          <div className="overflow-x-auto border border-surface-border rounded-md max-h-80">
                            <table className="w-full text-xs">
                              <thead className="bg-surface-soft border-b border-surface-border text-left sticky top-0">
                                <tr>
                                  <th className="px-4 py-2.5 font-semibold text-text-heading">Date</th>
                                  <th className="px-4 py-2.5 font-semibold text-text-heading">Course / Subject</th>
                                  <th className="px-4 py-2.5 font-semibold text-text-heading">Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[...currentRecords]
                                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                                  .map((r) => {
                                    const isPresent = r.status === "present" || r.status === "P";
                                    const courseLabel = r.courseSlug ? getClassLabel(r.courseSlug) : "Regular Class";
                                    return (
                                      <tr key={r.id} className="border-b border-surface-border last:border-0 hover:bg-surface-soft/40">
                                        <td className="px-4 py-2.5 font-medium text-text-heading whitespace-nowrap">
                                          {r.date}
                                        </td>
                                        <td className="px-4 py-2.5 text-text-body">
                                          <span className="font-medium text-text-heading">{courseLabel}</span>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap">
                                          <span
                                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                              isPresent
                                                ? "bg-status-success/10 text-status-success"
                                                : "bg-primary-red/10 text-primary-red"
                                            }`}
                                          >
                                            {isPresent ? "✓ Present (P)" : "✕ Absent (A)"}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Tab 4: Fee Records */}
                {activeTab === "fees" && (
                  <div className="bg-white rounded-b-lg shadow-card p-6 flex flex-col gap-6">
                    {/* Fee Summary Cards */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                        <span className="text-xs text-text-muted">Total Fees</span>
                        <div className="font-heading font-bold text-lg text-text-heading mt-1">
                          {formatINR(totalFeeAmount)}
                        </div>
                      </div>
                      <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                        <span className="text-xs text-text-muted">Paid to Date</span>
                        <div className="font-heading font-bold text-lg text-status-success mt-1">
                          {formatINR(totalFeePaid)}
                        </div>
                      </div>
                      <div className="bg-surface-soft p-3 rounded-md text-center border border-surface-border">
                        <span className="text-xs text-text-muted">Outstanding</span>
                        <div className={`font-heading font-bold text-lg mt-1 ${totalFeeBalance > 0 ? "text-primary-red" : "text-status-success"}`}>
                          {formatINR(totalFeeBalance)}
                        </div>
                      </div>
                    </div>

                    {/* Fees Breakdown List */}
                    {feeRecords.length === 0 ? (
                      <div className="text-center py-8 text-text-muted text-sm border border-dashed border-surface-border rounded-md">
                        No fee structure or invoices recorded for this student yet.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {feeRecords.map((fee) => {
                          const status = feeStatus(fee);
                          const installments = getFeeInstallments(fee);
                          return (
                            <div key={fee.id} className="border border-surface-border rounded-lg overflow-hidden">
                              <div className="bg-surface-soft px-4 py-3 flex items-center justify-between flex-wrap gap-2 border-b border-surface-border">
                                <div>
                                  <span className="font-semibold text-sm text-text-heading">
                                    {fee.term}
                                  </span>
                                  {fee.dueDate && (
                                    <span className="text-xs text-text-muted ml-2">
                                      Due: {fee.dueDate}
                                    </span>
                                  )}
                                </div>
                                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${statusStyles[status] || ""}`}>
                                  {status}
                                </span>
                              </div>

                              <div className="p-4 flex flex-col gap-3">
                                {fee.notes && (
                                  <p className="text-xs text-text-muted italic">{fee.notes}</p>
                                )}

                                {/* Installments */}
                                {installments.length > 0 && (
                                  <div className="overflow-x-auto">
                                    <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block mb-2">
                                      Installment Schedule
                                    </span>
                                    <table className="w-full text-xs border border-surface-border rounded">
                                      <thead className="bg-surface-soft border-b border-surface-border text-left">
                                        <tr>
                                          <th className="px-3 py-1.5 font-medium">Installment</th>
                                          <th className="px-3 py-1.5 font-medium">Amount</th>
                                          <th className="px-3 py-1.5 font-medium">Paid</th>
                                          <th className="px-3 py-1.5 font-medium">Due Date</th>
                                          <th className="px-3 py-1.5 font-medium">Status</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {installments.map((inst, i) => (
                                          <tr key={i} className="border-b border-surface-border last:border-0">
                                            <td className="px-3 py-1.5 font-medium text-text-heading">{inst.name}</td>
                                            <td className="px-3 py-1.5 text-text-body">{formatINR(inst.amount)}</td>
                                            <td className="px-3 py-1.5 text-status-success font-medium">{formatINR(inst.paidAmount)}</td>
                                            <td className="px-3 py-1.5 text-text-muted">{inst.dueDate || "—"}</td>
                                            <td className="px-3 py-1.5">
                                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${statusStyles[inst.status] || ""}`}>
                                                {inst.status}
                                              </span>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}

                                {Array.isArray(fee.paymentHistory) && fee.paymentHistory.length > 0 && (
                                  <div className="overflow-x-auto mt-2">
                                    <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block mb-2">
                                      Payment History ({fee.paymentHistory.length})
                                    </span>
                                    <table className="w-full text-xs border border-surface-border rounded">
                                      <thead className="bg-surface-soft border-b border-surface-border text-left">
                                        <tr>
                                          <th className="px-3 py-1.5 font-medium">Date</th>
                                          <th className="px-3 py-1.5 font-medium">Amount</th>
                                          <th className="px-3 py-1.5 font-medium">Mode</th>
                                          <th className="px-3 py-1.5 font-medium">Details / Remark</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {[...fee.paymentHistory].reverse().map((p, idx) => (
                                          <tr key={p.id || idx} className="border-b border-surface-border last:border-0">
                                            <td className="px-3 py-1.5 font-mono text-text-heading whitespace-nowrap">
                                              {p.date || "—"}
                                            </td>
                                            <td className="px-3 py-1.5 text-status-success font-bold whitespace-nowrap">
                                              {formatINR(p.amount)}
                                            </td>
                                            <td className="px-3 py-1.5 font-semibold whitespace-nowrap">
                                              {p.mode || "Cash"}
                                            </td>
                                            <td className="px-3 py-1.5 text-text-muted">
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
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
