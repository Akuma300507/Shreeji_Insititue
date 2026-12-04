import React, { useEffect, useState, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  watchAdmittedStudents,
  addAdmittedStudent,
  deleteAdmittedStudent,
  suggestNextRollNumber,
  logActivity,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import { exportAdmissionsToExcel } from "../../utils/exportToExcel.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import { getInstituteLabel } from "../../data/commerce.js";
import { useDynamicComputerCourses, useDynamicCommerceBatches } from "../../services/siteContentService.js";
import Button from "../../components/Button.jsx";

// All default values initialized to 0 or null/empty
const initialForm = {
  // Academic Year / Session
  academicYear: "2026",
  // 1. Admission date
  admissionDate: "",
  // 2. Date of Birth
  dob: "",
  // 3. Full Name of Applicant
  fullName: "",
  // 4. Father's / Husband's Name
  relationType: "Father", // "Father" | "Husband"
  fatherOrHusbandName: "",
  // 5. Program Name
  programName: "",
  programId: "",
  institute: "",
  // Additional courses for computer students
  additionalCourses: [],
  // 6. Category: SC/ST, OBC, Widow/Handicap, General
  category: "",
  // 7. Gender: Male/Female
  gender: "",
  // 8. Complete Address
  address: "",
  // 9. Pincode
  pincode: "",
  // 10. Contact No
  contactNo: "",
  // 11. Student Login ID (E-Mail)
  email: "",
  // 12. Details of Qualifying Examination (SSC, HSC, DEGREE)
  qualifications: {
    ssc: { board: "", year: "", percentage: "" },
    hsc: { board: "", year: "", percentage: "" },
    degree: { board: "", year: "", percentage: "" },
  },
  // 13. Training Start Date
  trainingStartDate: "",
  // 14. Course Total Fees (Default 0)
  courseTotalFees: "0",
  // 15. Paid Fees (Default 0)
  paidFees: "0",
  // 16. Batch Timing
  batchTiming: "",
  // 17. Passport size photo (base64)
  photo: null,
  // Add Roll No option
  rollNumber: "",
  // Student Portal Password
  password: "",
  // Linked Registration ID (if came from registration page)
  registrationId: null,
};

export default function TeacherAdmissions() {
  const computerCourses = useDynamicComputerCourses();
  const commerceBatches = useDynamicCommerceBatches();
  const { profile } = useAuth();
  const { selectedYear, availableYears, addAcademicYear } = useAcademicYear();
  const location = useLocation();
  const navigate = useNavigate();

  const [admittedStudents, setAdmittedStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [inspectStudent, setInspectStudent] = useState(null);
  const [credentialsModal, setCredentialsModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const photoInputRef = useRef(null);

  const staffInstitute = profile?.institute;

  // Subscribe to admitted students list
  useEffect(() => {
    const unsub = watchAdmittedStudents(setAdmittedStudents);
    return () => unsub();
  }, []);

  // Pre-fill form if navigated from Registration Page
  useEffect(() => {
    if (location.state?.prefill) {
      const p = location.state.prefill;
      const defaultInst = p.institute || (staffInstitute === "computer" ? "computer" : "commerce");
      const additional = Array.isArray(p.additionalCourses) && p.additionalCourses.length > 0
        ? p.additionalCourses.map((ac) => ({
            id: ac.id || String(Date.now() + Math.random()),
            programId: ac.programId || ac.courseSlug || "",
            programName: ac.programName || ac.courseName || "",
            batchTiming: ac.batchTiming || ac.timing || "Evening (5:00 PM – 7:00 PM)",
            courseTotalFees: String(ac.courseTotalFees || ac.fee || "0"),
            paidFees: String(ac.paidFees || ac.paidFee || "0"),
          }))
        : (Array.isArray(p.courses) && p.courses.length > 1
            ? p.courses.slice(1).map((c) => ({
                id: String(Date.now() + Math.random()),
                programId: c.courseSlug,
                programName: c.courseName,
                batchTiming: c.timing || "Evening (5:00 PM – 7:00 PM)",
                courseTotalFees: String(c.fee || 0),
                paidFees: String(c.paidFee || 0),
              }))
            : []);

      setForm({
        ...initialForm,
        academicYear: p.academicYear || (selectedYear !== "all" ? selectedYear : "2026"),
        admissionDate: new Date().toISOString().slice(0, 10),
        fullName: p.fullName || "",
        dob: p.dob || "",
        gender: p.gender || "",
        contactNo: p.contactNo || "",
        email: p.email || "",
        fatherOrHusbandName: p.fatherOrHusbandName || "",
        relationType: p.relationType || "Father",
        programName: p.programName || "",
        programId: p.programId || "",
        institute: defaultInst,
        additionalCourses: additional,
        address: p.address || "",
        pincode: p.pincode || "",
        batchTiming: p.batchTiming || "",
        trainingStartDate: new Date().toISOString().slice(0, 10),
        courseTotalFees: "0",
        paidFees: "0",
        category: "",
        qualifications: p.qualifications || {
          ssc: { board: "", year: "", percentage: "" },
          hsc: { board: "", year: "", percentage: "" },
          degree: { board: "", year: "", percentage: "" },
        },
        registrationId: p.registrationId || null,
        rollNumber: "",
        password: "",
      });
      setShowFormModal(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, staffInstitute, selectedYear]);

  const isComputerForm =
    form.institute === "computer" ||
    staffInstitute === "computer" ||
    computerCourses.some((c) => c.slug === form.programId);

  // Available programs based on institute
  const programOptions = useMemo(() => {
    const list = [];
    if (!staffInstitute || staffInstitute === "all" || staffInstitute === "commerce") {
      commerceBatches.forEach((b) =>
        list.push({ id: b.id, name: b.name, institute: "commerce" })
      );
    }
    if (!staffInstitute || staffInstitute === "all" || staffInstitute === "computer") {
      computerCourses.forEach((c) =>
        list.push({ id: c.slug, name: c.name, institute: "computer" })
      );
    }
    return list;
  }, [staffInstitute, computerCourses, commerceBatches]);

  // Open clean new admission form with ALL default values 0 or null/empty
  const handleOpenNewAdmission = () => {
    setForm({
      ...initialForm,
      academicYear: selectedYear !== "all" ? selectedYear : "2026",
      admissionDate: new Date().toISOString().slice(0, 10),
      institute: staffInstitute === "computer" ? "computer" : "commerce",
      additionalCourses: [],
      courseTotalFees: "0",
      paidFees: "0",
    });
    setShowFormModal(true);
  };

  const handleProgramSelect = (programId) => {
    const selected = programOptions.find((p) => p.id === programId);
    if (selected) {
      setForm((prev) => ({
        ...prev,
        programId: selected.id,
        programName: selected.name,
        institute: selected.institute,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        programId: "",
        programName: "",
      }));
    }
  };

  // Add another course for Computer students
  const handleAddCourse = () => {
    const nextId = String(Date.now() + Math.random());
    const alreadySelected = [form.programId, ...(form.additionalCourses || []).map((c) => c.programId)];
    const nextCourse = computerCourses.find((c) => !alreadySelected.includes(c.slug)) || computerCourses[1] || computerCourses[0];
    const nextSlug = nextCourse?.slug || "python-programming";

    setForm((prev) => ({
      ...prev,
      additionalCourses: [
        ...(prev.additionalCourses || []),
        {
          id: nextId,
          programId: nextSlug,
          programName: nextCourse?.name || "Python Programming",
          batchTiming: "Evening (5:00 PM – 7:00 PM)",
          courseTotalFees: "0",
          paidFees: "0",
        },
      ],
    }));
  };

  const handleRemoveCourse = (index) => {
    setForm((prev) => ({
      ...prev,
      additionalCourses: (prev.additionalCourses || []).filter((_, i) => i !== index),
    }));
  };

  const handleAdditionalCourseChange = (index, field, value) => {
    setForm((prev) => {
      const updated = [...(prev.additionalCourses || [])];
      if (!updated[index]) return prev;

      if (field === "programId") {
        const found = computerCourses.find((c) => c.slug === value);
        updated[index] = {
          ...updated[index],
          programId: value,
          programName: found?.name || value,
        };
      } else {
        updated[index] = {
          ...updated[index],
          [field]: value,
        };
      }
      return { ...prev, additionalCourses: updated };
    });
  };

  // Helper to suggest next Roll Number
  const handleSuggestRollNo = () => {
    const progSlug = form.programId || (form.institute === "computer" ? "web-development" : "12th-commerce");
    const next = suggestNextRollNumber(progSlug);
    setForm((prev) => ({ ...prev, rollNumber: next }));
  };

  // Helper to generate student Login Email ID from applicant's name
  const handleGenerateEmail = () => {
    const clean = (form.fullName || "student")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, ".")
      .replace(/\.+/g, ".")
      .replace(/^\.|\.$/g, "");
    const rand = Math.floor(100 + Math.random() * 900);
    const gen = `${clean || "student"}.${rand}@shreeji.com`;
    setForm((prev) => ({ ...prev, email: gen }));
  };

  // Helper to generate student Password
  const handleGeneratePassword = () => {
    const pass = `shreeji${Math.floor(1000 + Math.random() * 9000)}`;
    setForm((prev) => ({ ...prev, password: pass }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      alert("Photo file is too large. Please select an image under 3 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setForm((prev) => ({ ...prev, photo: null }));
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleQualificationChange = (level, field, value) => {
    setForm((prev) => ({
      ...prev,
      qualifications: {
        ...prev.qualifications,
        [level]: {
          ...prev.qualifications[level],
          [field]: value,
        },
      },
    }));
  };

  const handleSubmitAdmission = async (e) => {
    e.preventDefault();

    // Validation
    if (!form.fullName.trim()) return alert("Please enter the Full Name of the Applicant.");
    if (!form.dob) return alert("Please select the Date of Birth.");
    if (!form.fatherOrHusbandName.trim())
      return alert(`Please enter ${form.relationType}'s Name.`);
    if (!form.programName.trim()) return alert("Please select the Program Name.");
    if (!form.contactNo.trim()) return alert("Please enter the Contact Number.");
    if (!form.address.trim()) return alert("Please enter the Complete Address.");
    if (!form.pincode.trim()) return alert("Please enter the Pincode.");

    // Generate email ID if empty
    let studentEmail = form.email.trim();
    if (!studentEmail) {
      const clean = (form.fullName || "student")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]/g, ".")
        .replace(/\.+/g, ".")
        .replace(/^\.|\.$/g, "");
      studentEmail = `${clean || "student"}.${Math.floor(100 + Math.random() * 900)}@shreeji.com`;
    }

    // Generate password if empty
    let studentPass = form.password.trim();
    if (!studentPass) {
      studentPass = `shreeji${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Roll number
    const assignedRoll = form.rollNumber.trim() || suggestNextRollNumber(form.programId);
    const chosenYear = form.academicYear || (selectedYear !== "all" ? selectedYear : "2026");

    const isComputer =
      form.institute === "computer" ||
      staffInstitute === "computer" ||
      computerCourses.some((c) => c.slug === form.programId);

    const allCourses = [];
    if (form.programId || form.programName) {
      allCourses.push({
        courseSlug: form.programId || "web-development",
        courseName: form.programName || "Web Development",
        timing: form.batchTiming || "Morning (8:00 AM – 10:00 AM)",
        batch: form.batchTiming?.includes("Morning") ? "Morning" : form.batchTiming?.includes("Evening") ? "Evening" : "Standard",
        rollNumber: assignedRoll,
        academicYear: chosenYear,
        fee: Number(form.courseTotalFees) || 0,
        paidFee: Number(form.paidFees) || 0,
      });
    }

    if (isComputer && form.additionalCourses && form.additionalCourses.length > 0) {
      form.additionalCourses.forEach((c) => {
        if (c.programId || c.programName) {
          allCourses.push({
            courseSlug: c.programId,
            courseName: c.programName,
            timing: c.batchTiming || "Evening (5:00 PM – 7:00 PM)",
            batch: c.batchTiming?.includes("Morning") ? "Morning" : c.batchTiming?.includes("Evening") ? "Evening" : "Standard",
            rollNumber: assignedRoll,
            academicYear: chosenYear,
            fee: Number(c.courseTotalFees) || 0,
            paidFee: Number(c.paidFees) || 0,
          });
        }
      });
    }

    const displayProgramName = allCourses.length > 1
      ? allCourses.map((c) => c.courseName).join(" & ")
      : form.programName;

    const grandTotalFees = allCourses.length > 0
      ? allCourses.reduce((sum, c) => sum + (Number(c.fee) || 0), 0)
      : (Number(form.courseTotalFees) || 0);

    const grandPaidFees = allCourses.length > 0
      ? allCourses.reduce((sum, c) => sum + (Number(c.paidFee) || 0), 0)
      : (Number(form.paidFees) || 0);

    setSubmitting(true);
    try {
      const result = await addAdmittedStudent({
        ...form,
        courses: allCourses,
        programName: displayProgramName,
        academicYear: chosenYear,
        email: studentEmail,
        password: studentPass,
        rollNumber: assignedRoll,
        studentId: assignedRoll,
        courseTotalFees: grandTotalFees,
        paidFees: grandPaidFees,
        staffId: profile?.id,
        staffName: profile?.name || "Staff",
      });

      setShowFormModal(false);

      // Open credentials slip - Student Login ID is the Email ID
      setCredentialsModal({
        loginId: result.generatedCredentials?.email || studentEmail,
        email: result.generatedCredentials?.email || studentEmail,
        password: result.generatedCredentials?.password || studentPass,
        rollNumber: assignedRoll,
        fullName: form.fullName,
        programName: displayProgramName,
        courses: allCourses,
        batchTiming: form.batchTiming || "Standard",
        totalFees: grandTotalFees,
        paidFees: grandPaidFees,
        admissionDate: form.admissionDate || new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      alert("Failed to submit admission: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student) => {
    if (
      !window.confirm(
        `Are you sure you want to delete the admission record for "${student.fullName}" (Roll #${student.rollNumber || student.studentId})? This will also remove the student from the portal.`
      )
    ) {
      return;
    }
    try {
      await deleteAdmittedStudent(student.id);
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `deleted admission record for "${student.fullName}" (Roll #${student.rollNumber || student.studentId})`,
      });
    } catch (err) {
      alert("Failed to delete record: " + err.message);
    }
  };

  const handleCopyCredentials = (creds) => {
    const singleRoll = creds.rollNumber || creds.studentId || "—";
    const coursesText = creds.courses && creds.courses.length > 1
      ? `📚 *Enrolled Courses (${creds.courses.length}):*\n` +
        creds.courses.map((c, i) => `   ${i + 1}. ${c.courseName} | 🕒 ${c.timing} | Total Fee: Rs. ${Number(c.fee || 0).toLocaleString("en-IN")} (Paid: Rs. ${Number(c.paidFee || 0).toLocaleString("en-IN")})`).join("\n") + "\n"
      : `📚 *Program:* ${creds.programName || "—"}\n` +
        `🕒 *Batch Timing:* ${creds.batchTiming || "—"}\n`;

    const text =
      `🎓 *SHREEJI INSTITUTE — STUDENT PORTAL LOGIN CREDENTIALS*\n` +
      `----------------------------------------------------\n` +
      `👤 *Student Name:* ${creds.fullName}\n` +
      `📧 *Student Login ID (Email):* ${creds.loginId || creds.email}\n` +
      `🔒 *Portal Password:* ${creds.password}\n` +
      `🆔 *Roll Number:* ${singleRoll}\n` +
      coursesText +
      `----------------------------------------------------\n` +
      `💰 Total Fees: Rs. ${Number(creds.totalFees || 0).toLocaleString("en-IN")}\n` +
      `💵 Paid Fees: Rs. ${Number(creds.paidFees || 0).toLocaleString("en-IN")}\n` +
      `📅 Admission Date: ${creds.admissionDate || new Date().toISOString().slice(0, 10)}\n` +
      `----------------------------------------------------\n` +
      `🌐 *Student Login Portal:* ${window.location.origin}/login\n` +
      `Use your Student Login ID (Email) and Password to sign in.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const [admissionsInstituteFilter, setAdmissionsInstituteFilter] = useState("all");

  // Filter admitted students
  const filtered = useMemo(() => {
    return admittedStudents.filter((st) => {
      if (selectedYear && selectedYear !== "all") {
        const yr = getRecordAcademicYear(st);
        if (yr !== String(selectedYear)) return false;
      }
      if (staffInstitute && staffInstitute !== "all") {
        if (st.institute && st.institute !== staffInstitute) return false;
      }
      if (!search.trim()) return true;
      const term = search.toLowerCase();
      const searchable = [
        st.fullName,
        st.rollNumber,
        st.studentId,
        st.programName,
        st.contactNo,
        st.email,
        st.category,
        st.fatherOrHusbandName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return searchable.includes(term);
    });
  }, [admittedStudents, staffInstitute, search, selectedYear]);

  // Counts by institute
  const commerceCount = useMemo(() => {
    return filtered.filter((a) => {
      const inst = a.institute || (a.programId?.includes("commerce") || a.programName?.toLowerCase().includes("commerce") ? "commerce" : "computer");
      return inst === "commerce";
    }).length;
  }, [filtered]);

  const computerCount = useMemo(() => {
    return filtered.filter((a) => {
      const inst = a.institute || (a.programId?.includes("commerce") || a.programName?.toLowerCase().includes("commerce") ? "commerce" : "computer");
      return inst === "computer";
    }).length;
  }, [filtered]);

  // Grouped by Institute, and within each Institute by Course / Batch
  const groupedAdmissions = useMemo(() => {
    const list = filtered.filter((adm) => {
      if (admissionsInstituteFilter === "all") return true;
      const inst = adm.institute || (adm.programId?.includes("commerce") || adm.programName?.toLowerCase().includes("commerce") ? "commerce" : "computer");
      return inst === admissionsInstituteFilter;
    });

    const institutes = [
      { id: "commerce", label: "Commerce Institute", icon: "🏢", badgeClass: "bg-amber-100 text-amber-800 border-amber-300" },
      { id: "computer", label: "Computer Institute", icon: "💻", badgeClass: "bg-blue-100 text-blue-800 border-blue-300" },
    ];

    return institutes
      .map((inst) => {
        const instAdmissions = list.filter((adm) => {
          const admInst = adm.institute || (adm.programId?.includes("commerce") || adm.programName?.toLowerCase().includes("commerce") ? "commerce" : "computer");
          return admInst === inst.id;
        });

        if (instAdmissions.length === 0) return null;

        // Group by Course / Batch
        const courseMap = new Map();
        instAdmissions.forEach((adm) => {
          const key = adm.programName || adm.programId || "General Program";
          if (!courseMap.has(key)) {
            courseMap.set(key, []);
          }
          courseMap.get(key).push(adm);
        });

        const batches = Array.from(courseMap.entries()).map(([batchName, studentsInBatch]) => {
          const totalFees = studentsInBatch.reduce(
            (sum, a) => sum + Number(a.courseTotalFees || a.totalFee || 0),
            0
          );
          const paidFees = studentsInBatch.reduce(
            (sum, a) => sum + Number(a.paidFees || a.paidFee || 0),
            0
          );
          return {
            batchName,
            students: studentsInBatch,
            totalFees,
            paidFees,
            pendingFees: Math.max(0, totalFees - paidFees),
          };
        });

        const instTotalFees = instAdmissions.reduce(
          (sum, a) => sum + Number(a.courseTotalFees || a.totalFee || 0),
          0
        );
        const instPaidFees = instAdmissions.reduce(
          (sum, a) => sum + Number(a.paidFees || a.paidFee || 0),
          0
        );

        return {
          ...inst,
          totalStudents: instAdmissions.length,
          totalFees: instTotalFees,
          paidFees: instPaidFees,
          pendingFees: Math.max(0, instTotalFees - instPaidFees),
          batches,
        };
      })
      .filter(Boolean);
  }, [filtered, admissionsInstituteFilter]);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-primary-lightred text-primary-red uppercase tracking-wide">
              {getInstituteLabel(staffInstitute)}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
              Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
              {filtered.length} Admitted Students
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">
            Student Admissions
          </h1>
          <p className="text-text-muted mt-1 text-sm">
            Official offline admission form with Roll No assignment, Student Email Login ID generation, and Excel export.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-3">
          <button
            onClick={() => exportAdmissionsToExcel(filtered, `Admissions_${selectedYear !== 'all' ? selectedYear : 'All_Years'}`)}
            className="px-4 py-2.5 text-sm font-semibold rounded-md border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors inline-flex items-center gap-2 shadow-sm"
            title="Download complete admissions Excel spreadsheet"
          >
            <span className="text-base">📥</span>
            <span>Download Excel Sheet</span>
          </button>

          <Button
            variant="primary"
            onClick={handleOpenNewAdmission}
            className="inline-flex items-center gap-2 shadow-sm"
          >
            <span>➕</span>
            <span>New Admission / Add Student</span>
          </Button>
        </div>
      </div>

      {/* Search and Overview Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search admitted students by name, roll no, email, or program..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-surface-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
          />
        </div>

        {/* Institute Filter Tabs */}
        <div className="flex items-center bg-surface-soft p-1 rounded-lg border border-surface-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAdmissionsInstituteFilter("all")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              admissionsInstituteFilter === "all"
                ? "bg-white text-text-heading shadow-xs"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            All Admissions ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => setAdmissionsInstituteFilter("commerce")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
              admissionsInstituteFilter === "commerce"
                ? "bg-white text-amber-800 shadow-xs"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>🏢</span>
            <span>Commerce ({commerceCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setAdmissionsInstituteFilter("computer")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
              admissionsInstituteFilter === "computer"
                ? "bg-white text-blue-800 shadow-xs"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>💻</span>
            <span>Computer ({computerCount})</span>
          </button>
        </div>
      </div>

      {/* Admitted Students Table */}
      <div className="bg-white rounded-lg shadow-card border border-surface-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left text-xs font-semibold text-text-heading uppercase tracking-wider">
                <th className="px-5 py-3.5">Student / Login ID</th>
                <th className="px-5 py-3.5">Roll No</th>
                <th className="px-5 py-3.5">Program & Batch</th>
                <th className="px-5 py-3.5">Category & Gender</th>
                <th className="px-5 py-3.5">Admission Date</th>
                <th className="px-5 py-3.5">Fees (Paid / Total)</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {groupedAdmissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">📋</span>
                      <span className="font-semibold text-text-heading">No admissions found</span>
                      <span className="text-xs">
                        Click "New Admission / Add Student" above to enroll a student.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                groupedAdmissions.map((instGroup) => (
                  <React.Fragment key={`inst-sec-${instGroup.id}`}>
                    {/* Institute Separator Banner */}
                    <tr className="bg-gradient-to-r from-surface-soft via-surface-soft/80 to-surface-soft border-t-2 border-b-2 border-surface-border">
                      <td colSpan={7} className="px-5 py-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl">{instGroup.icon}</span>
                            <span className="font-heading font-bold text-sm text-text-heading tracking-wide uppercase">
                              {instGroup.label} Admissions
                            </span>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${instGroup.badgeClass}`}>
                              {instGroup.totalStudents} {instGroup.totalStudents === 1 ? "Student" : "Students"} Enrolled
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-xs">
                            <span className="text-text-muted">
                              Total Course Fees: <strong className="text-text-heading">₹{instGroup.totalFees.toLocaleString("en-IN")}</strong>
                            </span>
                            <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Paid: ₹{instGroup.paidFees.toLocaleString("en-IN")}
                            </span>
                            {instGroup.pendingFees > 0 ? (
                              <span className="text-primary-red font-semibold bg-primary-lightred px-2 py-0.5 rounded border border-red-200">
                                Pending: ₹{instGroup.pendingFees.toLocaleString("en-IN")}
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-semibold text-[11px]">
                                ✓ All Fees Cleared
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Course / Batch Groups */}
                    {instGroup.batches.map((batchGroup) => (
                      <React.Fragment key={`batch-sec-${instGroup.id}-${batchGroup.batchName}`}>
                        {/* Course / Batch Separator Row */}
                        <tr className="bg-slate-100/60 border-b border-surface-border">
                          <td colSpan={7} className="px-5 py-2 pl-8">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-primary-red text-xs">📂</span>
                                <span className="text-xs font-semibold text-text-muted">Course / Batch:</span>
                                <span className="text-xs font-bold text-text-heading bg-white px-2 py-0.5 rounded border border-surface-border shadow-xs">
                                  {batchGroup.batchName}
                                </span>
                                <span className="text-[11px] font-semibold text-text-muted">
                                  ({batchGroup.students.length} {batchGroup.students.length === 1 ? "student" : "students"})
                                </span>
                              </div>
                              <div className="text-[11px] text-text-muted flex items-center gap-2">
                                <span>Fee Summary:</span>
                                <span className="font-semibold text-emerald-700">₹{batchGroup.paidFees.toLocaleString("en-IN")}</span>
                                <span>/</span>
                                <span className="font-semibold text-text-heading">₹{batchGroup.totalFees.toLocaleString("en-IN")}</span>
                              </div>
                            </div>
                          </td>
                        </tr>

                        {/* Student Rows in this batch */}
                        {batchGroup.students.map((adm) => {
                          const total = Number(adm.courseTotalFees || adm.totalFee || 0);
                          const paid = Number(adm.paidFees || adm.paidFee || 0);
                          const isFullyPaid = paid >= total && total > 0;

                          return (
                            <tr key={adm.id} className="hover:bg-surface-soft/40 transition-colors">
                              {/* Photo & Name & Login Email */}
                              <td className="px-5 py-3.5 pl-8">
                                <div className="flex items-center gap-3">
                                  {adm.photo ? (
                                    <img
                                      src={adm.photo}
                                      alt={adm.fullName}
                                      className="w-10 h-10 rounded-full object-cover border border-surface-border shadow-sm flex-shrink-0"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-full bg-primary-lightred text-primary-red font-bold flex items-center justify-center text-sm flex-shrink-0">
                                      {(adm.fullName || "S").slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <span className="font-semibold text-text-heading block">
                                      {adm.fullName}
                                    </span>
                                    <span className="text-xs text-text-muted block font-mono">
                                      📧 Login ID: {adm.email}
                                    </span>
                                  </div>
                                </div>
                              </td>

                              {/* Roll Number */}
                              <td className="px-5 py-3.5 font-mono text-xs font-bold text-primary-red">
                                {adm.rollNumber || adm.studentId || "—"}
                              </td>

                              {/* Program & Timing */}
                              <td className="px-5 py-3.5">
                                {adm.courses && adm.courses.length > 1 ? (
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[10px] font-bold text-brand-blue bg-blue-50 px-2 py-0.5 rounded-pill w-fit border border-blue-200">
                                      🎓 {adm.courses.length} Courses Enrolled
                                    </span>
                                    {adm.courses.map((c, i) => (
                                      <span key={i} className="text-xs font-semibold text-text-heading block leading-tight">
                                        💻 {c.courseName} <span className="text-[11px] text-text-muted font-normal">({c.timing})</span>
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <>
                                    <span className="font-medium text-text-heading block">
                                      {adm.programName || "—"}
                                    </span>
                                    <span className="text-xs text-text-muted block">
                                      🕒 {adm.batchTiming || "Regular"}
                                    </span>
                                  </>
                                )}
                              </td>

                              {/* Category & Gender */}
                              <td className="px-5 py-3.5 text-xs text-text-body">
                                <span className="inline-block px-2 py-0.5 rounded bg-surface-soft font-semibold border border-surface-border mr-1.5">
                                  {adm.category || "—"}
                                </span>
                                <span>{adm.gender || "—"}</span>
                              </td>

                              {/* Admission Date */}
                              <td className="px-5 py-3.5 text-xs text-text-body">
                                {adm.admissionDate || "—"}
                              </td>

                              {/* Fees */}
                              <td className="px-5 py-3.5 text-xs">
                                {adm.courses && adm.courses.length > 1 ? (
                                  <div className="flex flex-col gap-1 min-w-[140px]">
                                    {adm.courses.map((c, i) => {
                                      const cFee = Number(c.fee) || 0;
                                      const cPaid = Number(c.paidFee) || 0;
                                      const cDue = Math.max(0, cFee - cPaid);
                                      return (
                                        <div key={i} className="text-[11px] bg-surface-soft/80 p-1.5 rounded border border-surface-border">
                                          <span className="font-semibold text-text-heading block truncate">{c.courseName}:</span>
                                          <div className="flex items-center justify-between gap-1 text-[10px] mt-0.5">
                                            <span className="text-emerald-700 font-semibold">₹{cPaid.toLocaleString("en-IN")}</span>
                                            <span className="text-text-muted">/ ₹{cFee.toLocaleString("en-IN")}</span>
                                            {cDue > 0 ? (
                                              <span className="text-amber-700 font-medium">({cDue.toLocaleString("en-IN")} due)</span>
                                            ) : (
                                              <span className="text-emerald-700 font-medium">(Paid)</span>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                    <div className="text-[10px] text-text-muted pt-0.5 flex justify-between font-semibold">
                                      <span>Total:</span>
                                      <span>₹{paid.toLocaleString("en-IN")} / ₹{total.toLocaleString("en-IN")}</span>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="font-semibold text-text-heading">
                                      ₹{paid.toLocaleString("en-IN")} / ₹{total.toLocaleString("en-IN")}
                                    </div>
                                    <span
                                      className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                        isFullyPaid
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-amber-100 text-amber-800"
                                      }`}
                                    >
                                      {isFullyPaid ? "Fully Paid" : `₹${(total - paid).toLocaleString("en-IN")} Due`}
                                    </span>
                                  </>
                                )}
                              </td>

                              {/* Actions */}
                              <td className="px-5 py-3.5 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => setInspectStudent(adm)}
                                    className="px-2.5 py-1 text-xs font-semibold rounded border border-surface-border text-text-heading hover:bg-surface-soft transition-colors"
                                    title="View Full Admission Form"
                                  >
                                    👁️ View
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleCopyCredentials({
                                        ...adm,
                                        loginId: adm.email,
                                        password: adm.generatedCredentials?.password || adm.password || "(Configured in Portal)",
                                        rollNumber: adm.rollNumber || adm.studentId,
                                        totalFees: adm.courseTotalFees || adm.totalFee,
                                        paidFees: adm.paidFees || adm.paidFee,
                                      })
                                    }
                                    className="px-2.5 py-1 text-xs font-semibold rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                                    title="Copy student Email ID and login credentials"
                                  >
                                    📋 Copy Login
                                  </button>
                                  <button
                                    onClick={() => handleDelete(adm)}
                                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors text-xs"
                                    title="Delete admission"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
          ADMISSION FORM MODAL (All defaults 0 / null, Email ID generator, Add Roll No)
          ========================================================================= */}
      <AnimatePresence>
        {showFormModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-start justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-white rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden my-4 sm:my-8 border border-surface-border"
            >
              {/* Modal Top Bar */}
              <div className="bg-primary-red text-white px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="font-heading font-bold text-xl">Official Student Admission Form</h2>
                  <p className="text-white/80 text-xs mt-0.5">
                    Enter applicant details, add roll number, and generate student Email Login ID and password.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="text-white/80 hover:text-white text-2xl font-bold leading-none p-1"
                >
                  ✕
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmitAdmission} className="p-6 space-y-6">
                {/* Linked Inquiry Banner if any */}
                {form.registrationId && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 flex items-center justify-between">
                    <span>
                      ℹ️ Pre-filled from registration enquiry. Please verify details, add roll no, and complete the form.
                    </span>
                    <span className="font-semibold font-mono">LINKED</span>
                  </div>
                )}

                {/* Section 1: Basic Applicant & Admission Info */}
                <div className="space-y-4">
                  <h3 className="font-heading font-semibold text-sm text-primary-red uppercase tracking-wider pb-1 border-b border-surface-border flex items-center gap-2">
                    <span>👤</span>
                    <span>1. Applicant Personal Details & Photo</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Passport Photo Upload Box */}
                    <div className="sm:col-span-1 flex flex-col items-center justify-center p-4 border-2 border-dashed border-surface-border rounded-lg bg-surface-soft/40 text-center">
                      {form.photo ? (
                        <div className="flex flex-col items-center gap-2">
                          <img
                            src={form.photo}
                            alt="Passport Preview"
                            className="w-28 h-32 object-cover rounded border border-surface-border shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            className="text-xs text-red-600 hover:underline font-semibold"
                          >
                            ✕ Remove Photo
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 py-3">
                          <div className="w-12 h-12 rounded-full bg-primary-lightred text-primary-red flex items-center justify-center text-xl">
                            📷
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-text-heading block">
                              Add Passport Size Photo
                            </span>
                            <span className="text-[10px] text-text-muted block mt-0.5">
                              JPG, PNG under 3MB
                            </span>
                          </div>
                          <label className="cursor-pointer px-3 py-1.5 text-xs font-semibold bg-white border border-surface-border rounded shadow-sm hover:bg-surface-soft text-text-heading">
                            Choose Photo
                            <input
                              ref={photoInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Applicant Main Fields */}
                    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Academic Year Selector */}
                      <div>
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          Academic Year / Session *
                        </label>
                        <select
                          required
                          value={form.academicYear || (selectedYear !== "all" ? selectedYear : "2026")}
                          onChange={(e) => {
                            if (e.target.value === "__add_new__") {
                              const custom = window.prompt("Enter new Academic Year / Session (e.g. 2029 or 2029-2030):");
                              if (custom && custom.trim()) {
                                addAcademicYear(custom.trim());
                                setForm({ ...form, academicYear: custom.trim() });
                              }
                            } else {
                              setForm({ ...form, academicYear: e.target.value });
                            }
                          }}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                        >
                          {availableYears.map((yr) => (
                            <option key={yr} value={yr}>
                              Session {yr}
                            </option>
                          ))}
                          <option value="__add_new__">➕ Add New Year...</option>
                        </select>
                      </div>

                      {/* 1. Admission Date */}
                      <div>
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          Admission Date *
                        </label>
                        <input
                          type="date"
                          required
                          value={form.admissionDate}
                          onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                        />
                      </div>

                      {/* 2. Date of Birth */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          Date of Birth (DOB) *
                        </label>
                        <input
                          type="date"
                          required
                          value={form.dob}
                          onChange={(e) => setForm({ ...form, dob: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                        />
                      </div>

                      {/* 3. Full Name of Applicant */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          Full Name of the Applicant *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Aarav Rakesh Patel"
                          value={form.fullName}
                          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                        />
                      </div>

                      {/* 4. Father's / Husband's Selector & Name */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-text-heading mb-1 flex items-center justify-between">
                          <span>Relation & Name *</span>
                          <span className="flex items-center gap-3 font-normal text-xs">
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name="relationType"
                                value="Father"
                                checked={form.relationType === "Father"}
                                onChange={() => setForm({ ...form, relationType: "Father" })}
                              />
                              Father's Name
                            </label>
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name="relationType"
                                value="Husband"
                                checked={form.relationType === "Husband"}
                                onChange={() => setForm({ ...form, relationType: "Husband" })}
                              />
                              Husband's Name
                            </label>
                          </span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={`Enter ${form.relationType}'s full name`}
                          value={form.fatherOrHusbandName}
                          onChange={(e) => setForm({ ...form, fatherOrHusbandName: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Gender & Category Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    {/* 6. Category: SC/ST, OBC, Widow/Handicap, General */}
                    <div>
                      <label className="block text-xs font-semibold text-text-heading mb-1">
                        Category (SC/ST, OBC, Widow/Handicap, General)
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                      >
                        <option value="">-- Select Category --</option>
                        <option value="General">General</option>
                        <option value="OBC">OBC</option>
                        <option value="SC/ST">SC/ST</option>
                        <option value="Widow/Handicap">Widow / Handicap</option>
                      </select>
                    </div>

                    {/* 7. Gender: Male/Female */}
                    <div>
                      <label className="block text-xs font-semibold text-text-heading mb-1">
                        Gender (Male/Female)
                      </label>
                      <select
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                      >
                        <option value="">-- Select Gender --</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Contact Details & Complete Address */}
                <div className="space-y-4 pt-2">
                  <h3 className="font-heading font-semibold text-sm text-primary-red uppercase tracking-wider pb-1 border-b border-surface-border flex items-center gap-2">
                    <span>📍</span>
                    <span>2. Contact Details & Complete Address</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* 10. Contact No */}
                    <div>
                      <label className="block text-xs font-semibold text-text-heading mb-1">
                        Contact No. (Mobile) *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={form.contactNo}
                        onChange={(e) => setForm({ ...form, contactNo: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                      />
                    </div>

                    {/* 9. Pincode */}
                    <div>
                      <label className="block text-xs font-semibold text-text-heading mb-1">
                        Pincode *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="380015"
                        value={form.pincode}
                        onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                      />
                    </div>

                    {/* 8. Complete Address */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-text-heading mb-1">
                        Complete Address *
                      </label>
                      <textarea
                        rows={2}
                        required
                        placeholder="Flat / House No, Building Name, Society, Area, City"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Details of Qualifying Examination (SSC, HSC, DEGREE) */}
                <div className="space-y-4 pt-2">
                  <h3 className="font-heading font-semibold text-sm text-primary-red uppercase tracking-wider pb-1 border-b border-surface-border flex items-center gap-2">
                    <span>🎓</span>
                    <span>3. Details of Qualifying Examination (SSC, HSC, DEGREE)</span>
                  </h3>

                  <div className="overflow-x-auto border border-surface-border rounded-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-surface-soft text-text-heading font-semibold">
                        <tr>
                          <th className="px-4 py-2.5 text-left w-24">Qualification</th>
                          <th className="px-4 py-2.5 text-left">Name of Board / University</th>
                          <th className="px-4 py-2.5 text-left w-32">Year of Passing</th>
                          <th className="px-4 py-2.5 text-left w-32">% Obtained</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-border">
                        {/* SSC */}
                        <tr>
                          <td className="px-4 py-2.5 font-bold text-text-heading bg-surface-soft/30">
                            SSC
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="Name of Board / Univ"
                              value={form.qualifications.ssc.board}
                              onChange={(e) =>
                                handleQualificationChange("ssc", "board", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="Year of Passing"
                              value={form.qualifications.ssc.year}
                              onChange={(e) =>
                                handleQualificationChange("ssc", "year", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="% Obtained"
                              value={form.qualifications.ssc.percentage}
                              onChange={(e) =>
                                handleQualificationChange("ssc", "percentage", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                        </tr>

                        {/* HSC */}
                        <tr>
                          <td className="px-4 py-2.5 font-bold text-text-heading bg-surface-soft/30">
                            HSC
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="Name of Board / Univ"
                              value={form.qualifications.hsc.board}
                              onChange={(e) =>
                                handleQualificationChange("hsc", "board", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="Year of Passing"
                              value={form.qualifications.hsc.year}
                              onChange={(e) =>
                                handleQualificationChange("hsc", "year", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="% Obtained"
                              value={form.qualifications.hsc.percentage}
                              onChange={(e) =>
                                handleQualificationChange("hsc", "percentage", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                        </tr>

                        {/* DEGREE */}
                        <tr>
                          <td className="px-4 py-2.5 font-bold text-text-heading bg-surface-soft/30">
                            DEGREE
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="Name of Board / Univ"
                              value={form.qualifications.degree.board}
                              onChange={(e) =>
                                handleQualificationChange("degree", "board", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="Year of Passing"
                              value={form.qualifications.degree.year}
                              onChange={(e) =>
                                handleQualificationChange("degree", "year", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              placeholder="% Obtained"
                              value={form.qualifications.degree.percentage}
                              onChange={(e) =>
                                handleQualificationChange("degree", "percentage", e.target.value)
                              }
                              className="w-full rounded border border-surface-border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-red"
                            />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 4: Course Program, Fees & Batch Timing */}
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-surface-border">
                    <h3 className="font-heading font-semibold text-sm text-primary-red uppercase tracking-wider flex items-center gap-2">
                      <span>📚</span>
                      <span>4. Course Program, Fees & Batch Timing</span>
                    </h3>
                    {isComputerForm && (
                      <span className="text-xs font-semibold bg-blue-50 text-brand-blue border border-blue-200 px-2.5 py-0.5 rounded-pill flex items-center gap-1">
                        <span>💻</span> Multi-Course Enrollment Enabled
                      </span>
                    )}
                  </div>

                  {/* Course 1 / Primary Course */}
                  <div className={isComputerForm ? "p-3.5 bg-slate-50 border border-surface-border rounded-lg space-y-3" : ""}>
                    {isComputerForm && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-text-heading flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-brand-blue text-white inline-flex items-center justify-center text-[11px] font-bold">1</span>
                          <span>Primary Course</span>
                        </span>
                        <span className="text-[11px] text-text-muted">First enrolled program</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* 5. Program Name */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          {isComputerForm ? "Course 1 Name *" : "Program Name *"}
                        </label>
                        <select
                          value={form.programId}
                          onChange={(e) => handleProgramSelect(e.target.value)}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                        >
                          <option value="">-- Select Course / Program --</option>
                          {programOptions.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.institute === "computer" ? "💻 " : "📊 "} {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 13. Training Start Date */}
                      <div>
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          Training Start Date
                        </label>
                        <input
                          type="date"
                          value={form.trainingStartDate}
                          onChange={(e) => setForm({ ...form, trainingStartDate: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                        />
                      </div>

                      {/* 14. Course Total Fees (Default 0) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-text-heading">
                            {isComputerForm && form.additionalCourses?.length > 0 ? "Course 1 Total Fees (₹)" : "Course Total Fees (₹)"}
                          </label>
                          {isComputerForm && form.additionalCourses?.length > 0 && (
                            <span className="text-[10px] text-brand-blue bg-blue-50 px-1.5 py-0.2 rounded font-semibold border border-blue-200">
                              Course 1
                            </span>
                          )}
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={form.courseTotalFees}
                          onChange={(e) => setForm({ ...form, courseTotalFees: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 font-semibold text-text-heading"
                        />
                      </div>

                      {/* 15. Paid Fees (Default 0) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-text-heading">
                            {isComputerForm && form.additionalCourses?.length > 0 ? "Course 1 Paid Fees (₹)" : "Paid Fees (₹)"}
                          </label>
                          {isComputerForm && form.additionalCourses?.length > 0 && (
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-semibold border border-emerald-200">
                              Course 1
                            </span>
                          )}
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={form.paidFees}
                          onChange={(e) => setForm({ ...form, paidFees: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 font-semibold text-emerald-700"
                        />
                      </div>

                      {/* 16. Batch Timing */}
                      <div>
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                          {isComputerForm ? "Course 1 Batch Timing" : "Batch Timing"}
                        </label>
                        <select
                          value={form.batchTiming}
                          onChange={(e) => setForm({ ...form, batchTiming: e.target.value })}
                          className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                        >
                          <option value="">-- Select Batch Timing --</option>
                          <option value="Morning (7:00 AM – 9:00 AM)">Morning (7:00 AM – 9:00 AM)</option>
                          <option value="Morning (8:00 AM – 10:00 AM)">Morning (8:00 AM – 10:00 AM)</option>
                          <option value="Afternoon (12:00 PM – 2:00 PM)">Afternoon (12:00 PM – 2:00 PM)</option>
                          <option value="Evening (4:00 PM – 6:00 PM)">Evening (4:00 PM – 6:00 PM)</option>
                          <option value="Evening (5:00 PM – 7:00 PM)">Evening (5:00 PM – 7:00 PM)</option>
                          <option value="Evening (6:00 PM – 8:00 PM)">Evening (6:00 PM – 8:00 PM)</option>
                          <option value="Weekend Special (Sat & Sun)">Weekend Special (Sat & Sun)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Additional Courses for Computer Students */}
                  {isComputerForm && form.additionalCourses && form.additionalCourses.map((ac, idx) => (
                    <div key={ac.id || idx} className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-blue flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-brand-blue text-white inline-flex items-center justify-center text-[11px] font-bold">
                            {idx + 2}
                          </span>
                          <span>Course {idx + 2} (Additional Course)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(idx)}
                          className="text-xs text-primary-red font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>✕</span> Remove Course
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className="block text-[11px] font-semibold text-text-heading mb-1">
                            Course {idx + 2} Name *
                          </label>
                          <select
                            value={ac.programId}
                            onChange={(e) => handleAdditionalCourseChange(idx, "programId", e.target.value)}
                            className="w-full rounded border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white font-medium"
                          >
                            <option value="">-- Select Additional Course --</option>
                            {computerCourses.map((c) => (
                              <option key={c.slug} value={c.slug}>
                                💻 {c.name} ({c.duration})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-text-heading mb-1">
                            Batch Timing
                          </label>
                          <select
                            value={ac.batchTiming}
                            onChange={(e) => handleAdditionalCourseChange(idx, "batchTiming", e.target.value)}
                            className="w-full rounded border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                          >
                            <option value="Morning (7:00 AM – 9:00 AM)">Morning (7:00 AM – 9:00 AM)</option>
                            <option value="Morning (8:00 AM – 10:00 AM)">Morning (8:00 AM – 10:00 AM)</option>
                            <option value="Afternoon (12:00 PM – 2:00 PM)">Afternoon (12:00 PM – 2:00 PM)</option>
                            <option value="Evening (4:00 PM – 6:00 PM)">Evening (4:00 PM – 6:00 PM)</option>
                            <option value="Evening (5:00 PM – 7:00 PM)">Evening (5:00 PM – 7:00 PM)</option>
                            <option value="Evening (6:00 PM – 8:00 PM)">Evening (6:00 PM – 8:00 PM)</option>
                            <option value="Weekend Special (Sat & Sun)">Weekend Special (Sat & Sun)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-text-heading mb-1">
                            Course {idx + 2} Total Fees (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={ac.courseTotalFees}
                            onChange={(e) => handleAdditionalCourseChange(idx, "courseTotalFees", e.target.value)}
                            className="w-full rounded border border-surface-border px-3 py-2 text-xs font-semibold text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                            placeholder="e.g. 20000"
                          />
                        </div>

                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className="block text-[11px] font-semibold text-text-heading mb-1">
                            Course {idx + 2} Paid Fees (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={ac.paidFees || "0"}
                            onChange={(e) => handleAdditionalCourseChange(idx, "paidFees", e.target.value)}
                            className="w-full rounded border border-surface-border px-3 py-2 text-xs font-semibold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                            placeholder="e.g. 10000"
                          />
                        </div>

                        <div className="sm:col-span-2 lg:col-span-2 flex items-center text-[11px] text-text-muted bg-white/80 p-2 rounded border border-blue-100">
                          <span>ℹ️ Single student Roll Number (assigned below) applies to Course {idx + 2}.</span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Course-Wise Fee Breakdown Summary for Multi-Course Enrolled Students */}
                  {isComputerForm && form.additionalCourses && form.additionalCourses.length > 0 && (
                    <div className="bg-gradient-to-r from-blue-50/80 via-white to-blue-50/80 border border-blue-200 rounded-lg p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-text-heading flex-wrap gap-1">
                        <span className="flex items-center gap-1.5 text-brand-blue">
                          <span>💰</span>
                          <span>Course-Wise Fee Breakdown (Separate & Unmerged)</span>
                        </span>
                        <span className="text-text-muted text-[11px] font-normal">
                          Each course maintains its own total and paid records
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs pt-1">
                        {/* Primary Course */}
                        <div className="bg-white p-2.5 rounded border border-blue-100 shadow-2xs">
                          <span className="font-bold text-text-heading block truncate text-xs">
                            1. {form.programName || "Course 1"}
                          </span>
                          <div className="flex items-center justify-between mt-1 text-[11px]">
                            <span className="text-text-muted">Total: <strong className="text-text-heading font-semibold">₹{Number(form.courseTotalFees || 0).toLocaleString("en-IN")}</strong></span>
                            <span className="text-emerald-700 font-semibold">Paid: ₹{Number(form.paidFees || 0).toLocaleString("en-IN")}</span>
                          </div>
                          <div className="text-[10px] text-amber-700 font-medium mt-0.5">
                            Due: ₹{Math.max(0, (Number(form.courseTotalFees) || 0) - (Number(form.paidFees) || 0)).toLocaleString("en-IN")}
                          </div>
                        </div>
                        {/* Additional Courses */}
                        {form.additionalCourses.map((ac, i) => (
                          <div key={ac.id || i} className="bg-white p-2.5 rounded border border-blue-100 shadow-2xs">
                            <span className="font-bold text-text-heading block truncate text-xs">
                              {i + 2}. {ac.programName || `Course ${i + 2}`}
                            </span>
                            <div className="flex items-center justify-between mt-1 text-[11px]">
                              <span className="text-text-muted">Total: <strong className="text-text-heading font-semibold">₹{Number(ac.courseTotalFees || 0).toLocaleString("en-IN")}</strong></span>
                              <span className="text-emerald-700 font-semibold">Paid: ₹{Number(ac.paidFees || 0).toLocaleString("en-IN")}</span>
                            </div>
                            <div className="text-[10px] text-amber-700 font-medium mt-0.5">
                              Due: ₹{Math.max(0, (Number(ac.courseTotalFees) || 0) - (Number(ac.paidFees) || 0)).toLocaleString("en-IN")}
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Overall Totals */}
                      {(() => {
                        const tot = (Number(form.courseTotalFees) || 0) + form.additionalCourses.reduce((s, c) => s + (Number(c.courseTotalFees) || 0), 0);
                        const pd = (Number(form.paidFees) || 0) + form.additionalCourses.reduce((s, c) => s + (Number(c.paidFees) || 0), 0);
                        const bl = Math.max(0, tot - pd);
                        return (
                          <div className="flex items-center justify-between pt-2 border-t border-blue-200 text-xs font-semibold flex-wrap gap-2">
                            <span className="text-text-heading">Total Across All {1 + form.additionalCourses.length} Courses:</span>
                            <div className="flex items-center gap-3">
                              <span>Total: <strong className="text-text-heading font-bold">₹{tot.toLocaleString("en-IN")}</strong></span>
                              <span className="text-emerald-700">Paid: <strong className="font-bold">₹{pd.toLocaleString("en-IN")}</strong></span>
                              <span className={bl > 0 ? "text-primary-red" : "text-emerald-700"}>Due: <strong className="font-bold">₹{bl.toLocaleString("en-IN")}</strong></span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Add Course Button for Computer Students */}
                  {isComputerForm && (
                    <div className="pt-2 flex items-center justify-between flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleAddCourse}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-blue-50 hover:bg-blue-100 text-brand-blue border border-blue-300 text-xs font-semibold transition-all hover:shadow-xs active:scale-95 cursor-pointer"
                      >
                        <span className="text-sm font-bold">➕</span>
                        <span>Add Another Course (Multi-Course Enrollment)</span>
                      </button>
                      {form.additionalCourses?.length > 0 && (
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-pill flex items-center gap-1.5">
                          <span>✓</span>
                          <span>{1 + form.additionalCourses.length} Courses Selected</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 5: Add Roll No & Generate Student Email Login ID */}
                <div className="bg-primary-lightred/20 border border-primary-red/20 rounded-lg p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-heading font-semibold text-xs text-primary-red uppercase tracking-wider flex items-center gap-1.5">
                      <span>🔑</span>
                      <span>Roll Number & Student Portal Login (Email ID)</span>
                    </span>
                    <span className="text-[11px] text-text-muted">
                      Student logs in using Email ID and Password
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Add Roll No */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-text-heading">
                          Roll Number (Add Roll No)
                        </label>
                        <button
                          type="button"
                          onClick={handleSuggestRollNo}
                          className="text-[11px] text-primary-red hover:underline font-medium"
                          title="Auto-suggest next roll number"
                        >
                          Suggest Next
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. 12C-014 or WD-101"
                        value={form.rollNumber}
                        onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm font-mono font-bold text-primary-red focus:outline-none bg-white"
                      />
                    </div>

                    {/* Student Login ID (Email) */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-text-heading">
                          Student Login ID (Email) *
                        </label>
                        <button
                          type="button"
                          onClick={handleGenerateEmail}
                          className="text-[11px] text-primary-red hover:underline font-medium"
                          title="Generate email ID from applicant name"
                        >
                          ✨ Generate Email
                        </button>
                      </div>
                      <input
                        type="email"
                        placeholder="student@shreeji.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm focus:outline-none bg-white font-mono"
                      />
                    </div>

                    {/* Password */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-text-heading">
                          Portal Password
                        </label>
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="text-[11px] text-primary-red hover:underline font-medium"
                          title="Generate secure password"
                        >
                          ✨ Generate Pass
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Leave blank to auto-generate"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="w-full rounded border border-surface-border px-3 py-2 text-sm font-mono text-text-heading focus:outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    className="px-5 py-2.5 text-sm font-semibold text-text-muted hover:text-text-heading transition-colors"
                  >
                    Cancel
                  </button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    className="shadow-md inline-flex items-center gap-2"
                  >
                    {submitting ? "Admitting Student..." : "Complete Admission & Generate Login ID"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          CREDENTIALS GENERATED SLIP MODAL (Login ID = Email ID)
          ========================================================================= */}
      <AnimatePresence>
        {credentialsModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-surface-border"
            >
              <div className="bg-emerald-600 text-white p-6 text-center">
                <div className="w-14 h-14 rounded-full bg-white text-emerald-600 text-2xl font-bold flex items-center justify-center mx-auto shadow-md">
                  ✓
                </div>
                <h3 className="font-heading font-bold text-xl mt-3">
                  Student Successfully Admitted!
                </h3>
                <p className="text-emerald-100 text-xs mt-1">
                  Student portal account created. Student will use their <strong>Email ID</strong> to log into the portal.
                </p>
              </div>

              <div className="p-6 space-y-4">
                <div className="bg-surface-soft rounded-lg p-4 border border-surface-border space-y-2.5 text-sm font-mono">
                  <div className="flex justify-between items-center pb-2 border-b border-surface-border">
                    <span className="text-xs text-text-muted font-sans font-semibold">Student Name:</span>
                    <span className="font-bold text-text-heading">{credentialsModal.fullName}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-surface-border bg-emerald-50/60 p-1.5 rounded">
                    <span className="text-xs text-emerald-800 font-sans font-bold">
                      🔑 Login ID (Email):
                    </span>
                    <span className="font-bold text-emerald-800 text-xs sm:text-sm">
                      {credentialsModal.loginId || credentialsModal.email}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-surface-border">
                    <span className="text-xs text-text-muted font-sans font-semibold">Password:</span>
                    <span className="font-bold text-text-heading bg-white px-2 py-0.5 rounded border border-surface-border">
                      {credentialsModal.password}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-surface-border">
                    <span className="text-xs text-text-muted font-sans font-semibold">Roll Number:</span>
                    <span className="font-bold text-primary-red font-mono">{credentialsModal.rollNumber || "—"}</span>
                  </div>
                  {credentialsModal.courses && credentialsModal.courses.length > 1 ? (
                    <div className="flex flex-col gap-1.5 pt-2 border-t border-surface-border">
                      <span className="text-xs text-text-muted font-sans font-semibold">
                        Enrolled Courses ({credentialsModal.courses.length}):
                      </span>
                      {credentialsModal.courses.map((c, i) => (
                        <div key={i} className="flex justify-between items-center text-xs bg-white p-2 rounded border border-surface-border">
                          <div>
                            <span className="font-semibold text-text-heading block">💻 {c.courseName}</span>
                            <span className="text-[11px] text-text-muted">🕒 {c.timing}</span>
                          </div>
                          <div className="text-right text-[11px]">
                            <span className="text-text-muted block">Total: <strong>₹{Number(c.fee || 0).toLocaleString("en-IN")}</strong></span>
                            <span className="text-emerald-700 font-semibold block">Paid: ₹{Number(c.paidFee || 0).toLocaleString("en-IN")}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-text-muted font-sans font-semibold">Program:</span>
                      <span className="text-text-heading text-xs font-semibold">{credentialsModal.programName}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <Button
                    variant="primary"
                    onClick={() => handleCopyCredentials(credentialsModal)}
                    className="flex-1 inline-flex items-center justify-center gap-2"
                  >
                    <span>{copied ? "✓ Copied!" : "📋 Copy Login Info"}</span>
                  </Button>
                  <button
                    onClick={() => setCredentialsModal(null)}
                    className="px-4 py-2.5 text-sm font-semibold rounded-md border border-surface-border hover:bg-surface-soft"
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          VIEW FULL ADMISSION FORM MODAL
          ========================================================================= */}
      <AnimatePresence>
        {inspectStudent && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-start justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-white rounded-xl shadow-2xl max-w-3xl w-full overflow-hidden my-4 sm:my-8 border border-surface-border"
            >
              <div className="bg-surface-soft px-6 py-4 border-b border-surface-border flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-lg text-text-heading">
                    Admission Form Record — {inspectStudent.fullName}
                  </h3>
                  <span className="text-xs font-mono text-primary-red font-semibold">
                    Roll No: {inspectStudent.rollNumber || inspectStudent.studentId || "—"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectStudent(null)}
                  className="text-text-muted hover:text-text-heading text-xl font-bold p-1"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6 text-sm">
                {/* Header with Photo & Basic */}
                <div className="flex items-start gap-4">
                  {inspectStudent.photo ? (
                    <img
                      src={inspectStudent.photo}
                      alt={inspectStudent.fullName}
                      className="w-24 h-28 object-cover rounded border border-surface-border shadow-sm flex-shrink-0"
                    />
                  ) : (
                    <div className="w-24 h-28 rounded bg-surface-soft border border-surface-border flex items-center justify-center text-3xl text-text-muted flex-shrink-0">
                      👤
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 flex-1 text-xs">
                    <div>
                      <span className="text-text-muted block">Applicant Name</span>
                      <span className="font-bold text-text-heading text-sm">
                        {inspectStudent.fullName}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block">
                        {inspectStudent.relationType || "Father"}'s Name
                      </span>
                      <span className="font-semibold text-text-heading">
                        {inspectStudent.fatherOrHusbandName || inspectStudent.parentName || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block">Student Login ID (Email)</span>
                      <span className="font-bold text-primary-red text-xs font-mono">
                        {inspectStudent.email || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block">Roll Number</span>
                      <span className="font-bold text-text-heading text-xs font-mono">
                        {inspectStudent.rollNumber || inspectStudent.studentId || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block">Date of Birth</span>
                      <span className="font-medium text-text-heading">{inspectStudent.dob || "—"}</span>
                    </div>
                    <div>
                      <span className="text-text-muted block">Gender & Category</span>
                      <span className="font-medium text-text-heading">
                        {inspectStudent.gender || "—"} · {inspectStudent.category || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block">Contact No</span>
                      <span className="font-medium text-text-heading">
                        {inspectStudent.contactNo || inspectStudent.mobile || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="bg-surface-soft p-3 rounded-lg border border-surface-border text-xs">
                  <span className="font-semibold text-text-heading block mb-1">Complete Address:</span>
                  <p className="text-text-body">
                    {inspectStudent.address || "—"}{" "}
                    {inspectStudent.pincode ? `(Pincode: ${inspectStudent.pincode})` : ""}
                  </p>
                </div>

                {/* Examination Table */}
                <div>
                  <span className="font-semibold text-text-heading text-xs uppercase tracking-wider block mb-2">
                    Qualifying Examination Record
                  </span>
                  <div className="border border-surface-border rounded-lg overflow-x-auto text-xs">
                    <table className="w-full">
                      <thead className="bg-surface-soft font-semibold text-text-heading">
                        <tr>
                          <th className="px-3 py-2 text-left">Level</th>
                          <th className="px-3 py-2 text-left">Board / University</th>
                          <th className="px-3 py-2 text-left">Year</th>
                          <th className="px-3 py-2 text-left">%</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-border">
                        <tr>
                          <td className="px-3 py-2 font-semibold">SSC</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.ssc?.board || "—"}</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.ssc?.year || "—"}</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.ssc?.percentage || "—"}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">HSC</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.hsc?.board || "—"}</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.hsc?.year || "—"}</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.hsc?.percentage || "—"}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">DEGREE</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.degree?.board || "—"}</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.degree?.year || "—"}</td>
                          <td className="px-3 py-2">{inspectStudent.qualifications?.degree?.percentage || "—"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Multi-Course details if applicable */}
                {inspectStudent.courses && inspectStudent.courses.length > 1 && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-brand-blue block">
                        🎓 Enrolled Courses ({inspectStudent.courses.length}):
                      </span>
                      <span className="font-mono text-[11px] text-primary-red font-bold">
                        Single Roll #{inspectStudent.rollNumber || inspectStudent.studentId}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {inspectStudent.courses.map((c, i) => {
                        const cFee = Number(c.fee) || 0;
                        const cPaid = Number(c.paidFee) || 0;
                        const cDue = Math.max(0, cFee - cPaid);
                        return (
                          <div key={i} className="p-2.5 bg-white rounded border border-blue-100 flex flex-col gap-1 shadow-2xs">
                            <span className="font-bold text-text-heading text-xs">💻 {c.courseName}</span>
                            <span className="text-[11px] text-text-muted">🕒 Timing: {c.timing}</span>
                            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                              <span className="text-text-muted">Total: <strong className="text-text-heading">₹{cFee.toLocaleString("en-IN")}</strong></span>
                              <span className="text-emerald-700 font-semibold">Paid: ₹{cPaid.toLocaleString("en-IN")}</span>
                              {cDue > 0 ? (
                                <span className="text-amber-700 font-medium">({cDue.toLocaleString("en-IN")} due)</span>
                              ) : (
                                <span className="text-emerald-700 font-medium">(Paid)</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Program & Fee Details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-soft p-3 rounded-lg border border-surface-border text-xs">
                  <div>
                    <span className="text-text-muted block">Program</span>
                    <span className="font-semibold text-text-heading">{inspectStudent.programName || "—"}</span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Batch Timing</span>
                    <span className="font-semibold text-text-heading">{inspectStudent.batchTiming || "—"}</span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Total Fees</span>
                    <span className="font-semibold text-text-heading">
                      ₹{Number(inspectStudent.courseTotalFees || inspectStudent.totalFee || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Paid Fees</span>
                    <span className="font-semibold text-emerald-700">
                      ₹{Number(inspectStudent.paidFees || inspectStudent.paidFee || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-border">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      handleCopyCredentials({
                        ...inspectStudent,
                        loginId: inspectStudent.email,
                        rollNumber: inspectStudent.rollNumber || inspectStudent.studentId,
                        password: inspectStudent.generatedCredentials?.password || inspectStudent.password || "(Configured in Portal)",
                        totalFees: inspectStudent.courseTotalFees || inspectStudent.totalFee,
                        paidFees: inspectStudent.paidFees || inspectStudent.paidFee,
                      })
                    }
                  >
                    📋 Copy Login Slip
                  </Button>
                  <button
                    onClick={() => setInspectStudent(null)}
                    className="px-4 py-2 text-xs font-semibold rounded border border-surface-border hover:bg-surface-soft"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
