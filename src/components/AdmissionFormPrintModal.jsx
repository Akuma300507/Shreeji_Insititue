import React, { useState, useEffect, useRef } from "react";
import logo from "../assets/logo.svg";
import Button from "./Button.jsx";
import {
  getPdfTemplate,
  savePdfTemplate,
  removePdfTemplate,
  fillPdfAdmissionForm,
} from "../services/pdfTemplateStorage.js";

export default function AdmissionFormPrintModal({ app, onClose, onSave }) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [customTemplate, setCustomTemplate] = useState(null);
  const [activeMode, setActiveMode] = useState("html"); // "html" | "pdf"
  const [pdfUrl, setPdfUrl] = useState(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const fileInputRef = useRef(null);

  // Initialize form data from applicant's existing registration details or saved staff details
  const [formData, setFormData] = useState(() => {
    if (app?.formDetails) {
      return { ...app.formDetails };
    }

    const isCommerce = app?.institute === "commerce";
    const isComp = !isCommerce;

    // Map passed standard and qualification to SSC, HSC, Degree rows
    const passed = (app?.passedStandard || "").toLowerCase();
    const qual = (app?.qualification || "").toLowerCase();

    let sscBoard = "";
    let sscYear = "";
    let sscPercentage = "";

    let hscBoard = "";
    let hscYear = "";
    let hscPercentage = "";

    let degreeBoard = "";
    let degreeYear = "";
    let degreePercentage = "";

    if (passed.includes("10") || qual.includes("10")) {
      sscBoard = app?.board || "GSEB";
      sscYear = "2024";
      sscPercentage = app?.percentage || "";
    } else if (passed.includes("11") || passed.includes("12") || qual.includes("12")) {
      sscBoard = "GSEB";
      sscYear = "2023";
      sscPercentage = "";
      hscBoard = app?.board || "GSEB";
      hscYear = "2025";
      hscPercentage = app?.percentage || "";
    } else if (qual.includes("ug") || qual.includes("degree") || qual.includes("b.com") || qual.includes("bca") || qual.includes("graduate")) {
      sscBoard = "GSEB";
      sscYear = "2021";
      hscBoard = "GSEB";
      hscYear = "2023";
      degreeBoard = app?.schoolName || "GUJARAT UNIVERSITY";
      degreeYear = "2026";
      degreePercentage = app?.percentage || "";
    } else {
      sscBoard = app?.board || "GSEB";
      sscYear = "2024";
      sscPercentage = app?.percentage || "";
    }

    const shortNum = (app?.applicationNumber || "").replace(/[^0-9]/g, "").slice(-4) || "9363";
    const todayStr = new Date().toLocaleDateString("en-GB");

    return {
      formNo: app?.formNo || shortNum,
      admissionDate: app?.registrationDate
        ? new Date(app.registrationDate).toLocaleDateString("en-GB")
        : todayStr,
      centreCode: "AIMCVT-558",
      dob: app?.dob ? new Date(app.dob).toLocaleDateString("en-GB") : "",
      fullName: (app?.fullName || "").toUpperCase(),
      guardianType: "Father",
      parentName: (app?.parentName || "").toUpperCase(),
      programName: (app?.className || app?.classOrCourse || "").toUpperCase(),
      category: app?.category || "General",
      gender: app?.gender || "Male",
      addressLine1: (app?.area || "AHMEDABAD, GUJARAT").toUpperCase(),
      addressLine2: "",
      pinCode: app?.pinCode || "380007",
      contactNo: app?.mobile || "",
      email: app?.email || "",
      // Qualifying Examination Table
      sscBoard,
      sscYear,
      sscPercentage,
      hscBoard,
      hscYear,
      hscPercentage,
      degreeBoard,
      degreeYear,
      degreePercentage,
      // Declaration date
      declarationDate: todayStr,
      // Office Use Only Section
      trainingStartDate: todayStr,
      batchTime: app?.preferredTiming || (isComp ? "Morning: 8:00 AM – 10:00 AM" : "Morning: 7:00 AM – 9:00 AM"),
      courseTotalFees: String(app?.totalFee || (isComp ? "25000" : "22000")),
      paidFees: String(app?.paidFees || "0"),
      feesDate: todayStr,
      staffSign: "Pragnesh Sir",
    };
  });

  // Check if a custom PDF template is stored in browser storage
  useEffect(() => {
    let mounted = true;
    getPdfTemplate().then((tpl) => {
      if (mounted && tpl) {
        setCustomTemplate(tpl);
        setActiveMode("pdf");
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Generate filled PDF whenever in PDF mode and template or data changes
  const generatePdf = async (tpl, data) => {
    if (!tpl?.buffer) return;
    setGeneratingPdf(true);
    try {
      const bytes = await fillPdfAdmissionForm(tpl.buffer, data);
      const blob = new Blob([bytes], { type: "application/pdf" });
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
    } catch (err) {
      console.error("Failed to generate PDF overlay", err);
      alert("Error generating PDF overlay: " + err.message);
    } finally {
      setGeneratingPdf(false);
    }
  };

  useEffect(() => {
    if (activeMode === "pdf" && customTemplate) {
      generatePdf(customTemplate, formData);
    }
  }, [activeMode, customTemplate]);

  // Clean up object URL when component unmounts
  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePrint = () => {
    if (activeMode === "pdf" && pdfUrl) {
      // Open the generated filled PDF in a new tab for native printing / download
      const printWindow = window.open(pdfUrl, "_blank");
      if (printWindow) {
        printWindow.focus();
      }
    } else {
      window.print();
    }
  };

  const handleDownloadPdf = () => {
    if (!pdfUrl) return;
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = `Admission_Form_${(formData.fullName || "Student").replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSaveStaffDetails = async () => {
    if (onSave) {
      await onSave(formData);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
    if (activeMode === "pdf" && customTemplate) {
      generatePdf(customTemplate, formData);
    }
  };

  // Upload custom PDF template
  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      alert("Please select a valid PDF file.");
      return;
    }
    try {
      const meta = await savePdfTemplate(file);
      const tpl = await getPdfTemplate();
      setCustomTemplate(tpl);
      setActiveMode("pdf");
      alert(`Admission Form PDF Template "${meta.name}" saved successfully!\nIt will be preserved until explicitly removed.`);
    } catch (err) {
      alert("Failed to save PDF template: " + err.message);
    }
  };

  // Remove custom PDF template
  const handleRemoveTemplate = async () => {
    if (!window.confirm("Remove this custom PDF template? The system will revert to the built-in printable form.")) return;
    await removePdfTemplate();
    setCustomTemplate(null);
    setActiveMode("html");
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
    }
  };

  const isCommerce = app?.institute === "commerce";

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-elevated max-w-5xl w-full p-4 sm:p-6 max-h-[96vh] overflow-y-auto flex flex-col gap-4">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="flex items-center justify-between pb-3 border-b border-surface-border print:hidden flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📄</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-bold text-text-heading text-sm sm:text-base">
                  Official Admission Form
                </h3>
                {customTemplate ? (
                  <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1">
                    <span>✓</span> Using Custom PDF ({customTemplate.meta?.name})
                  </span>
                ) : (
                  <span className="text-[11px] font-medium bg-blue-50 text-blue-800 px-2 py-0.5 rounded border border-blue-200">
                    Built-in Paper Form
                  </span>
                )}
              </div>
              <p className="text-[11px] text-text-muted mt-0.5">
                Auto-filled from candidate registration. Staff can fill/edit any details before printing.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Template Upload / Remove Controls */}
            {customTemplate ? (
              <div className="flex items-center gap-1 bg-surface-soft p-1 rounded border border-surface-border">
                <button
                  type="button"
                  onClick={() => setActiveMode(activeMode === "pdf" ? "html" : "pdf")}
                  className="px-2 py-1 text-xs font-semibold text-text-heading hover:bg-white rounded transition-colors"
                  title="Switch between uploaded PDF and interactive HTML form"
                >
                  {activeMode === "pdf" ? "✏️ Edit on HTML Form" : "👁️ View PDF Template"}
                </button>
                <button
                  type="button"
                  onClick={handleRemoveTemplate}
                  className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded font-semibold transition-colors"
                  title="Remove this uploaded PDF template"
                >
                  ✕ Remove PDF
                </button>
              </div>
            ) : (
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="application/pdf"
                  onChange={handleUploadTemplate}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold border-dashed"
                >
                  ➕ Upload PDF Template
                </Button>
              </div>
            )}

            {savedNotice && (
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                ✓ Saved!
              </span>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSaveStaffDetails}
              className="text-xs font-semibold"
            >
              💾 Save Details
            </Button>

            {activeMode === "pdf" && pdfUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadPdf}
                className="text-xs font-semibold"
              >
                ⬇️ Download PDF
              </Button>
            )}

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handlePrint}
              className="text-xs font-semibold"
            >
              🖨️ Print Form (PDF)
            </Button>

            <button
              type="button"
              onClick={onClose}
              className="text-text-muted hover:text-text-heading font-bold text-lg px-2"
              title="Close modal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ================= VIEW 1: UPLOADED PDF PREVIEW (PDF-LIB OVERLAY MODE) ================= */}
        {activeMode === "pdf" && customTemplate ? (
          <div className="flex flex-col lg:flex-row gap-4 max-h-[82vh]">
            {/* Left: Quick Details Editor for Staff */}
            <div className="w-full lg:w-80 bg-surface-soft p-3 rounded-lg border border-surface-border text-xs flex flex-col gap-3 overflow-y-auto max-h-[78vh]">
              <div className="flex items-center justify-between pb-2 border-b border-surface-border">
                <span className="font-bold text-text-heading uppercase tracking-wider text-[11px]">
                  ✏️ Edit Details for PDF
                </span>
                <button
                  type="button"
                  onClick={() => generatePdf(customTemplate, formData)}
                  disabled={generatingPdf}
                  className="text-[11px] font-semibold text-primary-red hover:underline"
                >
                  {generatingPdf ? "Updating..." : "🔄 Refresh PDF"}
                </button>
              </div>

              <label className="flex flex-col gap-0.5">
                <span className="font-semibold text-text-heading">Form No:</span>
                <input
                  type="text"
                  value={formData.formNo}
                  onChange={(e) => updateField("formNo", e.target.value)}
                  className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className="font-semibold text-text-heading">Candidate Full Name:</span>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => updateField("fullName", e.target.value.toUpperCase())}
                  className="rounded border border-surface-border px-2 py-1 text-xs bg-white uppercase"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Guardian:</span>
                  <select
                    value={formData.guardianType}
                    onChange={(e) => updateField("guardianType", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  >
                    <option value="Father">Father</option>
                    <option value="Husband">Husband</option>
                  </select>
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Gender:</span>
                  <select
                    value={formData.gender}
                    onChange={(e) => updateField("gender", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-0.5">
                <span className="font-semibold text-text-heading">Father&apos;s / Guardian&apos;s Name:</span>
                <input
                  type="text"
                  value={formData.parentName}
                  onChange={(e) => updateField("parentName", e.target.value.toUpperCase())}
                  className="rounded border border-surface-border px-2 py-1 text-xs bg-white uppercase"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className="font-semibold text-text-heading">Program Name:</span>
                <input
                  type="text"
                  value={formData.programName}
                  onChange={(e) => updateField("programName", e.target.value.toUpperCase())}
                  className="rounded border border-surface-border px-2 py-1 text-xs bg-white uppercase"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Admission Date:</span>
                  <input
                    type="text"
                    value={formData.admissionDate}
                    onChange={(e) => updateField("admissionDate", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Date of Birth:</span>
                  <input
                    type="text"
                    value={formData.dob}
                    onChange={(e) => updateField("dob", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Category:</span>
                  <select
                    value={formData.category}
                    onChange={(e) => updateField("category", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  >
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="Widow">Widow</option>
                    <option value="Handicap">Handicap</option>
                  </select>
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Pin code:</span>
                  <input
                    type="text"
                    value={formData.pinCode}
                    onChange={(e) => updateField("pinCode", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-0.5">
                <span className="font-semibold text-text-heading">Complete Address:</span>
                <input
                  type="text"
                  value={formData.addressLine1}
                  onChange={(e) => updateField("addressLine1", e.target.value.toUpperCase())}
                  className="rounded border border-surface-border px-2 py-1 text-xs bg-white uppercase"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Contact No:</span>
                  <input
                    type="text"
                    value={formData.contactNo}
                    onChange={(e) => updateField("contactNo", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Email:</span>
                  <input
                    type="text"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  />
                </label>
              </div>

              {/* Office Use Section Fields */}
              <div className="border-t border-surface-border pt-2 flex flex-col gap-2">
                <span className="font-bold text-text-heading uppercase tracking-wider text-[11px]">
                  Office Use Details
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5">
                    <span className="font-semibold text-text-heading">Start Date:</span>
                    <input
                      type="text"
                      value={formData.trainingStartDate}
                      onChange={(e) => updateField("trainingStartDate", e.target.value)}
                      className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="font-semibold text-text-heading">Batch Time:</span>
                    <input
                      type="text"
                      value={formData.batchTime}
                      onChange={(e) => updateField("batchTime", e.target.value)}
                      className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5">
                    <span className="font-semibold text-text-heading">Total Fee (₹):</span>
                    <input
                      type="text"
                      value={formData.courseTotalFees}
                      onChange={(e) => updateField("courseTotalFees", e.target.value)}
                      className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="font-semibold text-text-heading">Paid Fee (₹):</span>
                    <input
                      type="text"
                      value={formData.paidFees}
                      onChange={(e) => updateField("paidFees", e.target.value)}
                      className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-0.5">
                  <span className="font-semibold text-text-heading">Staff Sign:</span>
                  <input
                    type="text"
                    value={formData.staffSign}
                    onChange={(e) => updateField("staffSign", e.target.value)}
                    className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                  />
                </label>
              </div>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => generatePdf(customTemplate, formData)}
                className="w-full justify-center mt-2"
              >
                Apply Changes &amp; Refresh PDF
              </Button>
            </div>

            {/* Right: Live Filled PDF Document Viewer */}
            <div className="flex-1 min-h-[500px] h-[78vh] bg-gray-100 rounded-lg border border-surface-border overflow-hidden relative">
              {generatingPdf && (
                <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10 font-semibold text-xs">
                  Generating filled PDF...
                </div>
              )}
              {pdfUrl ? (
                <iframe
                  src={pdfUrl}
                  title="Filled Admission Form PDF"
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-xs text-text-muted">
                  Loading PDF template...
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ================= VIEW 2: EXACT HTML/CSS REPLICA FORM ================= */
          <div
            id="printable-admission-form"
            className="relative bg-white text-black font-sans text-xs p-4 sm:p-6 border-[3px] border-double border-black shadow-sm mx-auto w-full max-w-[820px] select-text"
          >
            {/* Corner Ornamental Squares */}
            <div className="absolute top-1 left-1 w-2.5 h-2.5 bg-black"></div>
            <div className="absolute top-1 right-1 w-2.5 h-2.5 bg-black"></div>
            <div className="absolute bottom-1 left-1 w-2.5 h-2.5 bg-black"></div>
            <div className="absolute bottom-1 right-1 w-2.5 h-2.5 bg-black"></div>

            {/* 1. Header Section */}
            <div className="flex items-start justify-between gap-2 border-b border-black pb-2">
              <div className="w-20 pt-1 flex-shrink-0 flex items-center justify-center">
                <img src={logo} alt="Shree Logo" className="w-16 h-16 object-contain" />
              </div>

              <div className="flex-1 text-center flex flex-col items-center">
                <h1 className="font-serif font-black text-2xl sm:text-3xl tracking-wide text-black leading-none">
                  SHREEJI
                </h1>
                <h2 className="font-serif font-bold text-lg sm:text-xl text-black leading-tight mt-0.5">
                  {isCommerce ? "Commerce Institute" : "Computer Institute"}
                </h2>
                <p className="font-serif italic text-xs text-black leading-tight mt-0.5">
                  -E-knowledge for All
                </p>
                <p className="font-sans font-bold text-[10px] text-black tracking-tight mt-0.5">
                  AUTHORISED TRAINING PARTNER- REGD NO. AIMCVT-558
                </p>
                <p className="font-sans font-bold text-[10px] text-black mt-0.5">
                  GOVT. Approved Courses- Govt. of India Certificate
                </p>
                <p className="font-sans font-bold text-[9px] text-black tracking-wider uppercase mt-0.5">
                  ISO CERTIFIED ORGANIZATION
                </p>
                <div className="mt-1 border-2 border-black rounded-md px-5 py-0.5 inline-block">
                  <span className="font-sans font-black text-xs tracking-wider uppercase">
                    REGISTRATION FORM
                  </span>
                </div>
              </div>

              <div className="w-22 h-26 sm:w-24 sm:h-28 border-2 border-black rounded-xl flex items-center justify-center text-center p-1 text-[11px] font-bold text-gray-500 tracking-wider flex-shrink-0">
                PHOTO
              </div>
            </div>

            {/* 2. Form Number & Instruction */}
            <div className="flex items-center justify-between text-xs font-bold pt-1.5">
              <div className="flex items-center">
                <span>FORM NO: </span>
                <input
                  type="text"
                  value={formData.formNo}
                  onChange={(e) => updateField("formNo", e.target.value)}
                  className="font-bold underline uppercase bg-transparent outline-none w-20 text-xs px-1 text-black"
                />
              </div>
            </div>
            <div className="text-xs font-bold pt-0.5">
              Fill the Complete Form in BLOCK CAPITAL LETTERS(English)
            </div>

            {/* 3. Admission Date, Centre Code & Date of Birth */}
            <div className="flex items-center justify-between text-xs pt-1.5 flex-wrap gap-y-1">
              <div className="flex items-center">
                <span className="font-bold">Admission Date :</span>
                <input
                  type="text"
                  value={formData.admissionDate}
                  onChange={(e) => updateField("admissionDate", e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="border-b border-black font-semibold text-xs px-1 bg-transparent outline-none w-28 text-center text-black"
                />
              </div>
              <div>
                <span className="font-bold">Centre Code: </span>
                <span className="font-bold">{formData.centreCode || "AIMCVT-558"}</span>
              </div>
              <div className="flex items-center">
                <span className="font-bold">Date of Birth:</span>
                <input
                  type="text"
                  value={formData.dob}
                  onChange={(e) => updateField("dob", e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="border-b border-black font-semibold text-xs px-1 bg-transparent outline-none w-24 text-center text-black"
                />
                <span className="text-[10px] text-gray-700 ml-1 font-semibold">(DD/MM/YY)</span>
              </div>
            </div>

            {/* 4. Full Name of Applicant */}
            <div className="flex items-center text-xs pt-1.5">
              <span className="font-bold whitespace-nowrap">Full Name of the Applicant:</span>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => updateField("fullName", e.target.value.toUpperCase())}
                className="border-b border-black font-bold text-xs px-2 flex-1 bg-transparent outline-none uppercase text-black"
              />
            </div>

            {/* 5. Father's / Husband's Name */}
            <div className="flex items-center text-xs pt-1.5 flex-wrap gap-1">
              <span
                onClick={() => updateField("guardianType", "Father")}
                className="inline-flex items-center gap-1 cursor-pointer font-bold"
              >
                <span className="w-3.5 h-3.5 border border-black inline-flex items-center justify-center font-bold text-[10px] leading-none bg-white text-black">
                  {formData.guardianType === "Father" ? "✓" : ""}
                </span>
                Father&apos;s /
              </span>
              <span
                onClick={() => updateField("guardianType", "Husband")}
                className="inline-flex items-center gap-1 cursor-pointer font-bold ml-1"
              >
                <span className="w-3.5 h-3.5 border border-black inline-flex items-center justify-center font-bold text-[10px] leading-none bg-white text-black">
                  {formData.guardianType === "Husband" ? "✓" : ""}
                </span>
                Husband&apos;s Name :
              </span>
              <input
                type="text"
                value={formData.parentName}
                onChange={(e) => updateField("parentName", e.target.value.toUpperCase())}
                className="border-b border-black font-bold text-xs px-2 flex-1 bg-transparent outline-none uppercase text-black"
              />
            </div>

            {/* 6. Program Name */}
            <div className="flex items-center text-xs pt-1.5">
              <span className="font-bold whitespace-nowrap">Program Name :</span>
              <input
                type="text"
                value={formData.programName}
                onChange={(e) => updateField("programName", e.target.value.toUpperCase())}
                className="border-b border-black font-bold text-xs px-2 flex-1 bg-transparent outline-none uppercase text-black"
              />
            </div>

            {/* 7. Category & Gender */}
            <div className="flex items-center justify-between text-xs pt-1.5 flex-wrap gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="font-bold">Category :</span>
                {["SC", "ST", "OBC", "Widow", "Handicap", "General"].map((cat, idx) => (
                  <span key={cat} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => updateField("category", cat)}
                      className={`font-bold transition-all px-1 py-0.2 rounded text-xs ${
                        formData.category === cat
                          ? "border border-black bg-gray-200 underline font-black text-black"
                          : "text-black hover:underline"
                      }`}
                      title={`Click to select ${cat}`}
                    >
                      {cat}
                    </button>
                    {idx < 5 && <span className="mx-0.5">/</span>}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="font-bold">Gender :</span>
                <span
                  onClick={() => updateField("gender", "Male")}
                  className="inline-flex items-center gap-1 cursor-pointer font-bold"
                >
                  <span className="w-3.5 h-3.5 border border-black inline-flex items-center justify-center font-bold text-[10px] leading-none bg-white text-black">
                    {formData.gender?.toLowerCase() === "male" ? "✓" : ""}
                  </span>
                  Male/
                </span>
                <span
                  onClick={() => updateField("gender", "Female")}
                  className="inline-flex items-center gap-1 cursor-pointer font-bold ml-1"
                >
                  <span className="w-3.5 h-3.5 border border-black inline-flex items-center justify-center font-bold text-[10px] leading-none bg-white text-black">
                    {formData.gender?.toLowerCase() === "female" ? "✓" : ""}
                  </span>
                  Female
                </span>
              </div>
            </div>

            {/* 8. Complete Address (2 lines) */}
            <div className="flex items-center text-xs pt-1.5">
              <span className="font-bold whitespace-nowrap">Complete Address:</span>
              <input
                type="text"
                value={formData.addressLine1}
                onChange={(e) => updateField("addressLine1", e.target.value.toUpperCase())}
                className="border-b border-black font-semibold text-xs px-2 flex-1 bg-transparent outline-none uppercase text-black"
              />
            </div>
            <div className="pt-1">
              <input
                type="text"
                value={formData.addressLine2}
                onChange={(e) => updateField("addressLine2", e.target.value.toUpperCase())}
                placeholder="Address line 2 (Area, Landmark, City)"
                className="border-b border-black font-semibold text-xs px-2 w-full bg-transparent outline-none uppercase text-black"
              />
            </div>

            {/* 9. Pin code, Contact No, Email */}
            <div className="flex items-center justify-between text-xs pt-1.5 flex-wrap gap-2">
              <div className="flex items-center">
                <span className="font-bold">Pin code:</span>
                <input
                  type="text"
                  value={formData.pinCode}
                  onChange={(e) => updateField("pinCode", e.target.value)}
                  className="border-b border-black font-semibold text-xs px-2 bg-transparent outline-none w-24 text-center text-black"
                />
              </div>
              <div className="flex items-center">
                <span className="font-bold">Contact No:</span>
                <input
                  type="text"
                  value={formData.contactNo}
                  onChange={(e) => updateField("contactNo", e.target.value)}
                  className="border-b border-black font-semibold text-xs px-2 bg-transparent outline-none w-28 text-black"
                />
              </div>
              <div className="flex items-center flex-1">
                <span className="font-bold">E-Mail:</span>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="border-b border-black font-semibold text-xs px-2 flex-1 bg-transparent outline-none text-black"
                />
              </div>
            </div>

            {/* 10. Detail of Qualifying Examination Table */}
            <div className="pt-2">
              <div className="font-bold text-xs mb-1">Detail of Qualifying Examination:</div>
              <table className="w-full border-collapse border border-black text-xs text-center">
                <thead>
                  <tr className="border-b border-black font-bold">
                    <th className="border-r border-black p-1 w-1/4">Qualification</th>
                    <th className="border-r border-black p-1 w-2/5">Name of Board/ University</th>
                    <th className="border-r border-black p-1 w-1/5">Year of Passing</th>
                    <th className="p-1 w-1/5">% Obtained</th>
                  </tr>
                </thead>
                <tbody>
                  {/* SSC */}
                  <tr className="border-b border-black h-7">
                    <td className="border-r border-black p-1 font-bold text-left pl-3">SSC</td>
                    <td className="border-r border-black p-1">
                      <input
                        type="text"
                        value={formData.sscBoard}
                        onChange={(e) => updateField("sscBoard", e.target.value.toUpperCase())}
                        className="w-full bg-transparent outline-none text-center font-semibold uppercase text-xs text-black"
                      />
                    </td>
                    <td className="border-r border-black p-1">
                      <input
                        type="text"
                        value={formData.sscYear}
                        onChange={(e) => updateField("sscYear", e.target.value)}
                        className="w-full bg-transparent outline-none text-center font-semibold text-xs text-black"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="text"
                        value={formData.sscPercentage}
                        onChange={(e) => updateField("sscPercentage", e.target.value)}
                        className="w-full bg-transparent outline-none text-center font-bold text-xs text-black"
                      />
                    </td>
                  </tr>

                  {/* HSC/ Inter */}
                  <tr className="border-b border-black h-7">
                    <td className="border-r border-black p-1 font-bold text-left pl-3">HSC/ Inter</td>
                    <td className="border-r border-black p-1">
                      <input
                        type="text"
                        value={formData.hscBoard}
                        onChange={(e) => updateField("hscBoard", e.target.value.toUpperCase())}
                        className="w-full bg-transparent outline-none text-center font-semibold uppercase text-xs text-black"
                      />
                    </td>
                    <td className="border-r border-black p-1">
                      <input
                        type="text"
                        value={formData.hscYear}
                        onChange={(e) => updateField("hscYear", e.target.value)}
                        className="w-full bg-transparent outline-none text-center font-semibold text-xs text-black"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="text"
                        value={formData.hscPercentage}
                        onChange={(e) => updateField("hscPercentage", e.target.value)}
                        className="w-full bg-transparent outline-none text-center font-bold text-xs text-black"
                      />
                    </td>
                  </tr>

                  {/* Degree */}
                  <tr className="h-7">
                    <td className="border-r border-black p-1 font-bold text-left pl-3">Degree</td>
                    <td className="border-r border-black p-1">
                      <input
                        type="text"
                        value={formData.degreeBoard}
                        onChange={(e) => updateField("degreeBoard", e.target.value.toUpperCase())}
                        className="w-full bg-transparent outline-none text-center font-semibold uppercase text-xs text-black"
                      />
                    </td>
                    <td className="border-r border-black p-1">
                      <input
                        type="text"
                        value={formData.degreeYear}
                        onChange={(e) => updateField("degreeYear", e.target.value)}
                        className="w-full bg-transparent outline-none text-center font-semibold text-xs text-black"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="text"
                        value={formData.degreePercentage}
                        onChange={(e) => updateField("degreePercentage", e.target.value)}
                        className="w-full bg-transparent outline-none text-center font-bold text-xs text-black"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 11. Note Section */}
            <div className="pt-2 text-[10px] text-black leading-tight">
              <div className="font-bold">Note:</div>
              <div>Fee once paid will neither refundable nor transferable.</div>
              <div>Students will be attending the class on their own risk.(For any mishappening institute is not responsible)</div>
              <div>Parents should be in touch with institute for the betterment of their ward.</div>
              <div>Strict discipline should be maintained in Lab. Students must be punctual.</div>
              <div>Park your vehicle at your own risk. Institution is not responsible for your vehicles.</div>
              <div>Fees should be paid according to our norms and conditions as per stated date.</div>
              <div>Installment should be paid within 1st to 10th Day of Month</div>
            </div>

            {/* 12. DECLARATION BY THE APPLICANT */}
            <div className="pt-2">
              <div className="text-center font-bold text-xs tracking-wider uppercase underline mb-1">
                DECLARATION BY THE APPLICANT
              </div>
              <p className="text-[10px] text-justify leading-tight">
                I have read all the rules and regulations of the institution and admission of the course applied for. I declare that the above information is true and correct to my knowledge and belief and I fully understand that my admission will be cancelled if any information by me is found to be false or twisted.
              </p>
              <div className="flex items-end justify-between pt-5 text-xs font-bold">
                <div className="flex items-center">
                  <span>Date: </span>
                  <input
                    type="text"
                    value={formData.declarationDate}
                    onChange={(e) => updateField("declarationDate", e.target.value)}
                    className="border-b border-black font-semibold text-xs px-2 bg-transparent outline-none w-28 text-center text-black"
                  />
                </div>
                <div className="text-center">
                  <div className="h-6"></div>
                  <span>Signature of Parent/Guardian</span>
                </div>
                <div className="text-center">
                  <div className="h-6"></div>
                  <span>Signature of Applicant</span>
                </div>
              </div>
            </div>

            {/* 13. Divider */}
            <div className="border-b-2 border-black my-2"></div>

            {/* 14. OFFICE USE ONLY Section */}
            <div className="pt-0.5">
              <div className="flex items-center justify-between text-xs font-bold pb-1">
                <div>
                  <span>FORM NO: </span>
                  <span>{formData.formNo}</span>
                </div>
                <div className="underline text-xs tracking-wider">
                  OFFICE USE ONLY
                </div>
                <div className="w-16"></div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-y-1">
                <div className="flex items-center flex-1">
                  <span className="font-bold whitespace-nowrap">Student’s Name :</span>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => updateField("fullName", e.target.value.toUpperCase())}
                    className="border-b border-black font-bold text-xs px-2 flex-1 bg-transparent outline-none uppercase text-black"
                  />
                </div>
                <div className="flex items-center ml-4">
                  <span className="font-bold whitespace-nowrap">Training Start Date :</span>
                  <input
                    type="text"
                    value={formData.trainingStartDate}
                    onChange={(e) => updateField("trainingStartDate", e.target.value)}
                    placeholder="DD/MM/YYYY"
                    className="border-b border-black font-semibold text-xs px-2 bg-transparent outline-none w-28 text-center text-black"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-y-1">
                <div className="flex items-center flex-1">
                  <span className="font-bold whitespace-nowrap">Program Name :</span>
                  <input
                    type="text"
                    value={formData.programName}
                    onChange={(e) => updateField("programName", e.target.value.toUpperCase())}
                    className="border-b border-black font-bold text-xs px-2 flex-1 bg-transparent outline-none uppercase text-black"
                  />
                </div>
                <div className="flex items-center ml-4">
                  <span className="font-bold whitespace-nowrap">Batch Time :</span>
                  <input
                    type="text"
                    value={formData.batchTime}
                    onChange={(e) => updateField("batchTime", e.target.value)}
                    className="border-b border-black font-semibold text-xs px-2 bg-transparent outline-none w-32 text-center text-black"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-y-1">
                <div className="flex items-center">
                  <span className="font-bold whitespace-nowrap">Course Total Fees :</span>
                  <input
                    type="text"
                    value={formData.courseTotalFees}
                    onChange={(e) => updateField("courseTotalFees", e.target.value)}
                    className="border-b border-black font-bold text-xs px-2 bg-transparent outline-none w-24 text-center text-black"
                  />
                </div>
                <div className="flex items-center">
                  <span className="font-bold whitespace-nowrap">Paid Fees:</span>
                  <input
                    type="text"
                    value={formData.paidFees}
                    onChange={(e) => updateField("paidFees", e.target.value)}
                    className="border-b border-black font-bold text-xs px-2 bg-transparent outline-none w-24 text-center text-black"
                  />
                </div>
                <div className="flex items-center">
                  <span className="font-bold whitespace-nowrap">Date:</span>
                  <input
                    type="text"
                    value={formData.feesDate}
                    onChange={(e) => updateField("feesDate", e.target.value)}
                    className="border-b border-black font-semibold text-xs px-2 bg-transparent outline-none w-24 text-center text-black"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 flex-wrap gap-y-1">
                <div>
                  <span className="font-bold">Contact No: </span>
                  <span>Pragnesh Sir: 9904873276</span>
                </div>
                <div className="flex items-center">
                  <span className="font-bold">Sign:</span>
                  <input
                    type="text"
                    value={formData.staffSign}
                    onChange={(e) => updateField("staffSign", e.target.value)}
                    placeholder="Sign"
                    className="border-b border-black text-center text-xs px-2 bg-transparent outline-none w-28 text-black"
                  />
                </div>
                <div>
                  <span className="font-bold">Mail us at: </span>
                  <span>info.shreeji.institute@gmail.com</span>
                </div>
              </div>

              <div className="text-center pt-2">
                <div className="font-bold text-[10px] tracking-widest uppercase">
                  AUTHORISED TRAINING PARTNER
                </div>
                <div className="font-black text-base sm:text-lg tracking-widest uppercase mt-0.5">
                  {isCommerce ? "SHREEJI COMMERCE INSTITUTE" : "SHREEJI COMPUTER INSTITUTE"}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
