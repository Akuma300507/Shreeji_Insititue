import React, { useEffect, useMemo, useState } from "react";
import {
  watchAllStudents,
  getAllResults,
  getAllTestNames,
  addResult,
  updateResult,
  deleteResult,
  clearAllResults,
  gradeFor,
  logActivity,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import Button from "../../components/Button.jsx";
import ClassBatchSelect from "../../components/dashboard/ClassBatchSelect.jsx";
import {
  getClassLabel,
  filterByClassBatch,
  filterStudentsByInstitute,
} from "../../data/commerce.js";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultSubjects(classId) {
  if (!classId) return ["Subject 1", "Subject 2", "Subject 3"];
  if (classId === "11th-commerce" || classId === "12th-commerce") {
    return ["Accounts", "Economics", "Statistics", "OCM", "English"];
  }
  if (classId === "web-development") {
    return ["HTML & CSS", "JavaScript", "React JS", "Node.js & APIs"];
  }
  if (classId === "python-programming") {
    return ["Python Basics", "Data Structures", "OOP in Python", "Project Work"];
  }
  if (classId === "graphic-design") {
    return ["Adobe Photoshop", "Adobe Illustrator", "Layout & Typography"];
  }
  if (classId === "tally-prime") {
    return ["Financial Accounting", "GST & Taxation", "Inventory Management"];
  }
  if (classId === "ccc") {
    return ["Computer Fundamentals", "MS Office Suite", "Internet & Email"];
  }
  return ["Module 1", "Module 2", "Module 3"];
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

export default function TeacherMarks() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [testNames, setTestNames] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");

  const isComputer = profile?.institute === "computer";
  const classTerm = isComputer ? "Course" : "Class";
  const batchTerm = "Batch";

  // --- Step 1: Test Configuration (Configured Once) ---
  const [testClass, setTestClass] = useState("");
  const [testBatch, setTestBatch] = useState("");
  const [testTitle, setTestTitle] = useState("Unit Test 1");
  const [totalMarks, setTotalMarks] = useState("100");
  const [testDate, setTestDate] = useState(today());
  const [subjects, setSubjects] = useState([]);
  const [newSubjectInput, setNewSubjectInput] = useState("");
  const [isSetupConfirmed, setIsSetupConfirmed] = useState(false);

  // --- Step 2: Student Marks Entry ---
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [studentMarks, setStudentMarks] = useState({}); // subject -> marksObtained

  // --- History Table Search ---
  const [historySearch, setHistorySearch] = useState("");

  useEffect(() => watchAllStudents(setStudents), []);

  const refreshResults = () => {
    getAllResults().then(setResults);
    getAllTestNames().then(setTestNames);
  };

  useEffect(() => {
    refreshResults();
  }, []);

  const staffStudents = useMemo(() => {
    const instStudents = filterStudentsByInstitute(students, profile?.institute);
    if (selectedYear && selectedYear !== "all") {
      return instStudents.filter((s) => getRecordAcademicYear(s) === String(selectedYear));
    }
    return instStudents;
  }, [students, profile?.institute, selectedYear]);

  // When class changes, automatically load relevant default subjects
  const handleClassChange = (newClass) => {
    setTestClass(newClass);
    setSubjects(getDefaultSubjects(newClass));
    setSelectedStudentId("");
    setIsSetupConfirmed(false);
  };

  // Enrolled students in the chosen Course & Batch
  const batchStudents = useMemo(() => {
    if (!testClass || !testBatch) return [];
    return filterByClassBatch(staffStudents, testClass, testBatch);
  }, [staffStudents, testClass, testBatch]);

  // When batchStudents loads or changes, pick the first student if none selected
  useEffect(() => {
    if (batchStudents.length > 0 && !selectedStudentId) {
      setSelectedStudentId(batchStudents[0].id);
    }
  }, [batchStudents, selectedStudentId]);

  // When active student changes, populate their existing marks for this test
  useEffect(() => {
    if (!selectedStudentId || !testTitle) {
      setStudentMarks({});
      return;
    }
    const existingForStudent = results.filter(
      (r) => r.studentId === selectedStudentId && r.testName === testTitle
    );
    const marksObj = {};
    existingForStudent.forEach((r) => {
      marksObj[r.subject] = r.marksObtained;
    });
    setStudentMarks(marksObj);
  }, [selectedStudentId, testTitle, results]);

  const handleAddSubject = (e) => {
    e.preventDefault();
    const clean = newSubjectInput.trim();
    if (clean && !subjects.includes(clean)) {
      setSubjects([...subjects, clean]);
      setNewSubjectInput("");
    }
  };

  const handleRemoveSubject = (subToRemove) => {
    setSubjects(subjects.filter((s) => s !== subToRemove));
  };

  // Save marks for the currently selected student
  const handleSaveStudentMarks = async (advanceToNext = false) => {
    if (!selectedStudentId) {
      alert("Please select a student.");
      return;
    }
    if (subjects.length === 0) {
      alert("Please add at least one subject to this test.");
      return;
    }

    const currentStudent = batchStudents.find((s) => s.id === selectedStudentId);
    setSaving(true);
    setSaveSuccess("");

    try {
      const parsedTotal = Number(totalMarks) || 100;

      // Validate marks bounds before writing
      for (const subject of subjects) {
        const val = studentMarks[subject];
        if (val === undefined || val === null || val === "") continue;
        const obtained = Number(val);
        if (isNaN(obtained) || obtained < 0 || obtained > parsedTotal) {
          alert(`Invalid marks for "${subject}": Marks obtained (${obtained}) cannot be negative or exceed total marks (${parsedTotal}).`);
          setSaving(false);
          return;
        }
      }

      // For every subject in this test that has an entry:
      for (const subject of subjects) {
        const val = studentMarks[subject];
        if (val === undefined || val === null || val === "") continue;

        const obtained = Number(val);
        const existingResult = results.find(
          (r) =>
            r.studentId === selectedStudentId &&
            r.testName === testTitle &&
            r.subject === subject
        );

        if (existingResult) {
          await updateResult(existingResult.id, {
            marksObtained: obtained,
            totalMarks: parsedTotal,
            testDate,
            testName: testTitle,
            grade: gradeFor(obtained, parsedTotal),
          });
        } else {
          await addResult({
            studentId: selectedStudentId,
            subject,
            marksObtained: obtained,
            totalMarks: parsedTotal,
            testDate,
            testName: testTitle,
            academicYear: selectedYear !== "all" ? selectedYear : "2026",
          });
        }
      }

      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `entered ${testTitle} marks for ${currentStudent?.name || "student"}`,
      });

      refreshResults();
      setSaveSuccess(`✓ Marks saved successfully for ${currentStudent?.name || "student"}.`);

      if (advanceToNext) {
        // Find next student in batch
        const currentIndex = batchStudents.findIndex((s) => s.id === selectedStudentId);
        if (currentIndex !== -1 && currentIndex < batchStudents.length - 1) {
          setSelectedStudentId(batchStudents[currentIndex + 1].id);
        } else {
          // Wrapped around or reached end
          const pendingStudent = batchStudents.find((s) => {
            const hasMarks = results.some(
              (r) => r.studentId === s.id && r.testName === testTitle
            );
            return !hasMarks;
          });
          if (pendingStudent) {
            setSelectedStudentId(pendingStudent.id);
          }
        }
      }
    } catch (err) {
      alert("Failed to save marks: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Calculates total and percentage for the active student in this test
  const studentTotalObtained = useMemo(() => {
    return Object.values(studentMarks).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [studentMarks]);

  const studentPossibleTotal = subjects.length * (Number(totalMarks) || 100);
  const studentPercentage = studentPossibleTotal > 0
    ? Math.round((studentTotalObtained / studentPossibleTotal) * 100)
    : 0;

  // Roster helper: checks if a student has all marks entered for this test
  const getStudentRosterStatus = (studentId) => {
    const studentTestResults = results.filter(
      (r) => r.studentId === studentId && r.testName === testTitle
    );
    if (studentTestResults.length === 0) return { status: "pending", label: "Pending", count: 0 };
    if (studentTestResults.length >= subjects.length) {
      const totalObtained = studentTestResults.reduce((sum, r) => sum + r.marksObtained, 0);
      return {
        status: "complete",
        label: `Saved (${totalObtained}/${subjects.length * (Number(totalMarks) || 100)})`,
        count: studentTestResults.length,
      };
    }
    return {
      status: "partial",
      label: `Partial (${studentTestResults.length}/${subjects.length})`,
      count: studentTestResults.length,
    };
  };

  const studentName = (id) => students.find((s) => s.id === id)?.name || "Unknown";

  const handleDeleteHistory = async (id) => {
    if (!confirm("Are you sure you want to delete this result?")) return;
    const r = results.find((res) => res.id === id);
    await deleteResult(id);
    logActivity({
      staffId: profile?.id,
      staffName: profile?.name,
      institute: profile?.institute,
      message: `deleted ${r?.subject} result for ${studentName(r?.studentId)}`,
    });
    refreshResults();
  };

  const handleClearAllResults = async () => {
    if (results.length === 0) {
      alert("There are no recorded test results to clear.");
      return;
    }
    if (
      window.confirm(
        `Are you sure you want to remove all ${results.length} recorded test results? This will clear all historical test marks across both admin and staff.`
      )
    ) {
      await clearAllResults();
      refreshResults();
      setSaveSuccess("✓ All recorded test results have been removed.");
      setTimeout(() => setSaveSuccess(""), 4000);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
            Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
          </span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
            {staffStudents.length} Students in Scope
          </span>
        </div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">
          Marks Management
        </h1>
        <p className="text-text-muted mt-1">
          Set up the test details once (title, subjects, total marks, batch), then select students and enter all their marks.
        </p>
      </div>

      {saveSuccess && (
        <div className="bg-status-success/10 border border-status-success/30 text-status-success px-4 py-3 rounded-md text-sm font-medium flex items-center justify-between">
          <span>{saveSuccess}</span>
          <button
            type="button"
            onClick={() => setSaveSuccess("")}
            className="text-status-success font-bold hover:opacity-75"
          >
            ✕
          </button>
        </div>
      )}

      {/* ================= STEP 1: TEST SETUP (CONFIGURED ONCE) ================= */}
      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-5 border-t-4 border-primary-red">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-surface-border">
          <div>
            <span className="text-xs font-bold text-primary-red uppercase tracking-wider">
              Step 1 (Asked Once)
            </span>
            <h2 className="font-heading font-semibold text-lg text-text-heading">
              Test Setup &amp; Subject Details
            </h2>
          </div>
          {isSetupConfirmed && (
            <button
              type="button"
              onClick={() => setIsSetupConfirmed(false)}
              className="text-xs font-semibold text-primary-red hover:underline flex items-center gap-1"
            >
              <span>✎</span>
              <span>Edit Test Details</span>
            </button>
          )}
        </div>

        {/* When locked / confirmed, show compact summary banner */}
        {isSetupConfirmed ? (
          <div className="bg-surface-soft p-4 rounded-md flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <span className="text-xs text-text-muted block">Test Title</span>
                <span className="font-heading font-bold text-base text-text-heading">
                  {testTitle}
                </span>
              </div>
              <div>
                <span className="text-xs text-text-muted block">{classTerm} &amp; {batchTerm}</span>
                <span className="font-semibold text-sm text-text-heading">
                  {getClassLabel(testClass)} · {testBatch}
                </span>
              </div>
              <div>
                <span className="text-xs text-text-muted block">Total Marks / Subject</span>
                <span className="font-semibold text-sm text-text-heading">
                  {totalMarks} Marks
                </span>
              </div>
              <div>
                <span className="text-xs text-text-muted block">Test Date</span>
                <span className="font-semibold text-sm text-text-heading">
                  {testDate}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-text-muted font-medium mr-1">
                Subjects ({subjects.length}):
              </span>
              {subjects.map((sub) => (
                <span
                  key={sub}
                  className="px-2.5 py-0.5 rounded-full bg-white border border-surface-border text-xs font-medium text-text-heading"
                >
                  {sub}
                </span>
              ))}
            </div>
          </div>
        ) : (
          /* When setting up: inputs for course, batch, test title, total marks, subjects */
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-heading">
                  Test Title / Exam Name
                </span>
                <input
                  type="text"
                  required
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="e.g. Unit Test 1, Mid Term"
                  className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  list="suggested-test-names"
                />
                <datalist id="suggested-test-names">
                  {["Unit Test 1", "Unit Test 2", "Mid Term Exam", "Module Test 1", "Final Exam"].map((t) => (
                    <option key={t} value={t} />
                  ))}
                  {testNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-heading">
                  Total Marks (per Subject)
                </span>
                <input
                  type="number"
                  required
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(e.target.value)}
                  placeholder="100"
                  className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-heading">
                  Test Date
                </span>
                <input
                  type="date"
                  required
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
              </label>

              {/* Class and Batch Select */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-heading">
                  Target {classTerm} &amp; {batchTerm}
                </span>
                <ClassBatchSelect
                  students={staffStudents}
                  classValue={testClass}
                  batchValue={testBatch}
                  onClassChange={handleClassChange}
                  onBatchChange={setTestBatch}
                  allowAllClasses={false}
                  allowAllBatches={false}
                  institute={profile?.institute !== "all" ? profile?.institute : undefined}
                  classLabel={classTerm}
                  batchLabel={batchTerm}
                />
              </div>
            </div>

            {/* Subjects in this Test */}
            <div className="flex flex-col gap-2 pt-2 border-t border-surface-border">
              <span className="text-[13px] font-medium text-text-heading">
                Subjects in this Test ({subjects.length})
              </span>
              <p className="text-xs text-text-muted">
                Each student will have marks recorded for these subjects under "{testTitle || "this test"}".
              </p>

              {/* Subject Badges */}
              <div className="flex flex-wrap gap-2 items-center">
                {subjects.map((sub) => (
                  <span
                    key={sub}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-soft border border-surface-border text-xs font-semibold text-text-heading"
                  >
                    <span>{sub}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubject(sub)}
                      className="text-text-muted hover:text-primary-red text-sm font-bold"
                      title="Remove subject"
                    >
                      ×
                    </button>
                  </span>
                ))}

                {/* Add Custom Subject Form */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubjectInput}
                    onChange={(e) => setNewSubjectInput(e.target.value)}
                    placeholder="Add another subject..."
                    className="rounded-sm border border-surface-border px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30 w-44"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className="px-2.5 py-1 text-xs font-semibold rounded bg-surface-soft border border-surface-border text-text-heading hover:bg-gray-100"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                onClick={() => {
                  if (!testClass || !testBatch) {
                    alert(`Please select a ${classTerm} and ${batchTerm}.`);
                    return;
                  }
                  if (!testTitle) {
                    alert("Please enter a test title.");
                    return;
                  }
                  if (subjects.length === 0) {
                    alert("Please specify at least one subject.");
                    return;
                  }
                  setIsSetupConfirmed(true);
                }}
              >
                Confirm Test Details &amp; Start Entering Marks →
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ================= STEP 2: STUDENT MARKS ENTRY ================= */}
      {(!testClass || !testBatch) ? (
        <div className="bg-white rounded-lg shadow-card p-12 text-center text-text-muted">
          <div className="text-3xl mb-2">📋</div>
          <h3 className="font-heading font-semibold text-base text-text-heading">
            Select {classTerm} &amp; {batchTerm} Above
          </h3>
          <p className="text-xs text-text-muted mt-1">
            Once you select a {classTerm.toLowerCase()} and {batchTerm.toLowerCase()}, the enrolled student list and marks entry form will appear.
          </p>
        </div>
      ) : batchStudents.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card p-12 text-center text-text-muted text-sm">
          No students found enrolled in {getClassLabel(testClass)} ({testBatch}).
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Student Selector with Status Badges */}
          <div className="lg:col-span-4 bg-white rounded-lg shadow-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-surface-border">
              <span className="font-semibold text-sm text-text-heading">
                Students ({batchStudents.length})
              </span>
              <span className="text-xs text-text-muted">Select to enter marks</span>
            </div>

            <div className="flex flex-col gap-1.5 max-h-[550px] overflow-y-auto pr-1">
              {batchStudents.map((s) => {
                const isSelected = s.id === selectedStudentId;
                const rosterStatus = getStudentRosterStatus(s.id);

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(s.id);
                      setSaveSuccess("");
                    }}
                    className={`w-full text-left p-3 rounded-md transition-all flex items-center justify-between gap-2 border ${
                      isSelected
                        ? "bg-primary-red/5 border-primary-red ring-1 ring-primary-red shadow-sm"
                        : "bg-white border-surface-border hover:bg-surface-soft"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-semibold text-sm truncate ${
                            isSelected ? "text-primary-red" : "text-text-heading"
                          }`}
                        >
                          {s.name}
                        </span>
                        {s.rollNumber && (
                          <span className="text-[11px] font-mono text-text-muted">
                            #{s.rollNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-text-muted block mt-0.5">
                        {s.section ? `Batch ${s.section}` : "Regular"}
                      </span>
                    </div>

                    <div>
                      {rosterStatus.status === "complete" ? (
                        <span className="text-[11px] font-semibold text-status-success bg-status-success/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                          ✓ Saved
                        </span>
                      ) : rosterStatus.status === "partial" ? (
                        <span className="text-[11px] font-semibold text-status-gold bg-status-gold/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                          {rosterStatus.count}/{subjects.length}
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-text-muted bg-surface-soft px-2 py-0.5 rounded-full whitespace-nowrap">
                          Pending
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Multi-Subject Marks Form for Selected Student */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-5">
              {/* Header with active student name and test */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-surface-border">
                <div>
                  <span className="text-xs text-text-muted block">
                    Entering marks for:
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-heading font-bold text-xl text-text-heading">
                      {batchStudents.find((s) => s.id === selectedStudentId)?.name || "Select Student"}
                    </h3>
                    <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-surface-soft text-text-heading border border-surface-border">
                      {batchStudents.find((s) => s.id === selectedStudentId)?.rollNumber || "—"}
                    </span>
                  </div>
                </div>

                {/* Score and Percentage Live Preview */}
                <div className="flex items-center gap-3">
                  <div className="bg-surface-soft px-3 py-1.5 rounded-md text-right border border-surface-border">
                    <span className="text-[11px] text-text-muted block">Total Score</span>
                    <span className="font-heading font-bold text-base text-text-heading">
                      {studentTotalObtained} / {studentPossibleTotal}
                    </span>
                  </div>
                  <div className="bg-surface-soft px-3 py-1.5 rounded-md text-right border border-surface-border">
                    <span className="text-[11px] text-text-muted block">Percentage</span>
                    <span className="font-heading font-bold text-base text-primary-red">
                      {studentPercentage}%
                    </span>
                  </div>
                  <div className="bg-surface-soft px-3 py-1.5 rounded-md text-right border border-surface-border">
                    <span className="text-[11px] text-text-muted block">Overall Grade</span>
                    <span className="font-heading font-bold text-base text-status-success">
                      {gradeFor(studentTotalObtained, studentPossibleTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Subject-Wise Inputs */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-text-muted uppercase tracking-wider px-2">
                  <span>Subject</span>
                  <div className="flex items-center gap-8 mr-4">
                    <span>Marks (Out of {totalMarks})</span>
                    <span className="w-12 text-center">Grade</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {subjects.map((sub, i) => {
                    const currentMarks = studentMarks[sub] !== undefined ? studentMarks[sub] : "";
                    const subGrade = currentMarks !== "" ? gradeFor(Number(currentMarks), Number(totalMarks)) : "—";

                    return (
                      <div
                        key={sub}
                        className="flex items-center justify-between p-3 rounded-md bg-surface-soft/60 border border-surface-border hover:bg-surface-soft transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-white border border-surface-border text-xs font-bold text-text-muted flex items-center justify-center">
                            {i + 1}
                          </span>
                          <span className="font-semibold text-sm text-text-heading">
                            {sub}
                          </span>
                        </div>

                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              max={totalMarks}
                              value={currentMarks}
                              onChange={(e) => {
                                setStudentMarks({
                                  ...studentMarks,
                                  [sub]: e.target.value,
                                });
                              }}
                              placeholder="0"
                              className="w-24 text-center rounded-sm border border-surface-border px-3 py-1.5 text-sm font-semibold text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                            />
                            <span className="text-xs text-text-muted">/ {totalMarks}</span>
                          </div>

                          <div className="w-12 text-center">
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded ${
                                gradeColor[subGrade] || "text-text-muted"
                              }`}
                            >
                              {subGrade}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-surface-border flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStudentMarks({})}
                >
                  Clear Inputs
                </Button>

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleSaveStudentMarks(false)}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Marks Only"}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => handleSaveStudentMarks(true)}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save & Next Student →"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Live Marks Roster Sheet for this Test */}
            <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-semibold text-base text-text-heading">
                    {testTitle} · Marks Roster
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Live overview of all students in {getClassLabel(testClass)} ({testBatch}) for {testTitle}.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto border border-surface-border rounded-md">
                <table className="w-full text-xs">
                  <thead className="bg-surface-soft border-b border-surface-border text-left">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold text-text-heading">Roll No</th>
                      <th className="px-3 py-2.5 font-semibold text-text-heading">Student Name</th>
                      {subjects.map((sub) => (
                        <th key={sub} className="px-3 py-2.5 font-semibold text-text-heading text-center">
                          {sub}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 font-semibold text-text-heading text-center">Total</th>
                      <th className="px-3 py-2.5 font-semibold text-text-heading text-center">%</th>
                      <th className="px-3 py-2.5 font-semibold text-text-heading text-center">Grade</th>
                      <th className="px-3 py-2.5 font-semibold text-text-heading text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchStudents.map((s, idx) => {
                      const studentTestRecords = results.filter(
                        (r) => r.studentId === s.id && r.testName === testTitle
                      );
                      const isSelected = s.id === selectedStudentId;

                      const studentTotal = studentTestRecords.reduce(
                        (sum, r) => sum + r.marksObtained,
                        0
                      );
                      const maxTotal = subjects.length * (Number(totalMarks) || 100);
                      const pct = maxTotal > 0 ? Math.round((studentTotal / maxTotal) * 100) : 0;
                      const hasRecords = studentTestRecords.length > 0;

                      return (
                        <tr
                          key={s.id}
                          className={`border-b border-surface-border last:border-0 ${
                            isSelected ? "bg-primary-red/5 font-medium" : idx % 2 === 0 ? "bg-white" : "bg-surface-soft/30"
                          } hover:bg-surface-soft/60 transition-colors`}
                        >
                          <td className="px-3 py-2 font-mono text-text-muted">
                            {s.rollNumber || "—"}
                          </td>
                          <td className="px-3 py-2 font-semibold text-text-heading whitespace-nowrap">
                            {s.name}
                          </td>
                          {subjects.map((sub) => {
                            const rec = studentTestRecords.find((r) => r.subject === sub);
                            return (
                              <td key={sub} className="px-3 py-2 text-center text-text-body">
                                {rec !== undefined ? rec.marksObtained : "—"}
                              </td>
                            );
                          })}
                          <td className="px-3 py-2 text-center font-bold text-text-heading">
                            {hasRecords ? `${studentTotal}/${maxTotal}` : "—"}
                          </td>
                          <td className="px-3 py-2 text-center font-bold text-primary-red">
                            {hasRecords ? `${pct}%` : "—"}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {hasRecords ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  gradeColor[gradeFor(studentTotal, maxTotal)] || ""
                                }`}
                              >
                                {gradeFor(studentTotal, maxTotal)}
                              </span>
                            ) : (
                              <span className="text-text-muted">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStudentId(s.id);
                                window.scrollTo({ top: 400, behavior: "smooth" });
                              }}
                              className="text-primary-red hover:underline font-semibold"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 3: ALL RECORDED RESULTS HISTORY ================= */}
      <div className="bg-white rounded-lg shadow-card p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="font-heading font-semibold text-lg text-text-heading">
              All Recorded Test Results
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Historical database of all subject marks across every test conducted.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {results.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllResults}
                className="px-3 py-1.5 rounded-sm bg-red-50 hover:bg-red-100 text-primary-red border border-red-200 text-xs font-semibold transition-colors flex items-center gap-1 shadow-2xs"
                title="Remove all recorded test results"
              >
                <span>🗑️</span>
                <span>Clear All Test Results ({results.length})</span>
              </button>
            )}

            <input
              type="text"
              placeholder="Search by student, test, subject..."
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              className="rounded-sm border border-surface-border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-surface-border rounded-md">
          <table className="w-full text-xs">
            <thead className="bg-surface-soft border-b border-surface-border text-left">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-text-heading">Student</th>
                <th className="px-4 py-2.5 font-semibold text-text-heading">Test Title</th>
                <th className="px-4 py-2.5 font-semibold text-text-heading">Subject</th>
                <th className="px-4 py-2.5 font-semibold text-text-heading">Marks</th>
                <th className="px-4 py-2.5 font-semibold text-text-heading">Grade</th>
                <th className="px-4 py-2.5 font-semibold text-text-heading">Date</th>
                <th className="px-4 py-2.5 font-semibold text-text-heading text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {results.filter((r) => {
                const sName = studentName(r.studentId).toLowerCase();
                const tName = (r.testName || "").toLowerCase();
                const subj = (r.subject || "").toLowerCase();
                const q = historySearch.toLowerCase();
                return sName.includes(q) || tName.includes(q) || subj.includes(q);
              }).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-text-muted">
                    No results found matching your search.
                  </td>
                </tr>
              ) : (
                results
                  .filter((r) => {
                    const sName = studentName(r.studentId).toLowerCase();
                    const tName = (r.testName || "").toLowerCase();
                    const subj = (r.subject || "").toLowerCase();
                    const q = historySearch.toLowerCase();
                    return sName.includes(q) || tName.includes(q) || subj.includes(q);
                  })
                  .slice(0, 50)
                  .map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-surface-border last:border-0 hover:bg-surface-soft/40 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-semibold text-text-heading">
                        {studentName(r.studentId)}
                      </td>
                      <td className="px-4 py-2.5 text-text-body">{r.testName || "—"}</td>
                      <td className="px-4 py-2.5 font-medium text-text-heading">{r.subject}</td>
                      <td className="px-4 py-2.5 text-text-body">
                        {r.marksObtained} / {r.totalMarks}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${gradeColor[r.grade] || ""}`}>
                          {r.grade}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-text-muted">{r.testDate || "—"}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(r.id)}
                          className="text-primary-red hover:underline font-medium"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
