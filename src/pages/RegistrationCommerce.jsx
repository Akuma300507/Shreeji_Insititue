import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import FormField from "../components/form/FormField.jsx";
import FormSelect from "../components/form/FormSelect.jsx";
import { commerceBatches } from "../data/commerce.js";
import { useDynamicCommerceBatches } from "../services/siteContentService.js";
import { addAdmissionRegistration, getActiveRegistrationYears } from "../services/localDataService.js";

export default function RegistrationCommerce() {
  const batches = useDynamicCommerceBatches();
  const [searchParams] = useSearchParams();
  const preselectedBatchId = searchParams.get("batch") || searchParams.get("class") || "";
  const preselectedBatch = batches.find(
    (b) =>
      b.id === preselectedBatchId ||
      b.standard === preselectedBatchId ||
      (preselectedBatchId && b.title && b.title.toLowerCase().includes(preselectedBatchId.toLowerCase()))
  );

  const registrationYears = React.useMemo(() => getActiveRegistrationYears(), []);

  const [form, setForm] = useState({
    academicYear: registrationYears[0]?.value || String(new Date().getFullYear()),
    fullName: "",
    gender: "Male",
    dob: "",
    mobile: "",
    email: "",
    parentName: "",
    parentMobile: "",
    area: "",
    board: "GSEB (Gujarat Board)",
    schoolName: "",
    passedStandard: "11th",
    percentage: "",
    batchId: preselectedBatch?.id || batches[0]?.id || "12th-commerce",
    preferredTiming: "Morning (7:00 AM – 9:00 AM)",
    additionalDetails: "",
  });

  React.useEffect(() => {
    if (preselectedBatch) {
      setForm((prev) => ({ ...prev, batchId: preselectedBatch.id }));
    } else if (!form.batchId && batches[0]?.id) {
      setForm((prev) => ({ ...prev, batchId: batches[0].id }));
    }
  }, [preselectedBatch, batches]);

  const [createdApp, setCreatedApp] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const getBatchTimings = (batchId) => {
    const found = batches.find((b) => b.id === batchId);
    if (found?.timings && Array.isArray(found.timings) && found.timings.length > 0) {
      return [...found.timings, "Flexible / Any Slot"];
    }
    if (typeof found?.timingsText === "string" && found.timingsText.trim()) {
      return [...found.timingsText.split("\n").map((t) => t.trim()).filter(Boolean), "Flexible / Any Slot"];
    }
    return [
      "Morning (7:00 AM – 9:00 AM)",
      "Afternoon (12:00 PM – 2:00 PM)",
      "Evening (5:00 PM – 7:00 PM)",
      "Flexible / Any Slot",
    ];
  };

  const batchTimings = getBatchTimings(form.batchId);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "batchId") {
      const timings = getBatchTimings(value);
      setForm((prev) => ({
        ...prev,
        batchId: value,
        preferredTiming: timings[0] || prev.preferredTiming,
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCopyCredentials = () => {
    const text = `Shreeji Institute Student Portal Credentials\nName: ${form.fullName}\nRoll Number: ${createdApp?.assignedRollNumber || ""}\nLogin Email ID: ${createdApp?.generatedCredentials?.email || ""}\nPassword: ${createdApp?.generatedCredentials?.password || ""}\nPortal Link: ${window.location.origin}/login`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rawMobile = (form.mobile || "").replace(/\D/g, "");
    if (rawMobile.length < 10) {
      alert("Please enter a valid 10-digit mobile number for communication and login credentials.");
      return;
    }
    setSubmitting(true);
    try {
      const selectedBatch = batches.find((b) => b.id === form.batchId);
      const app = await addAdmissionRegistration({
        academicYear: form.academicYear || "2026",
        fullName: form.fullName,
        gender: form.gender,
        dob: form.dob,
        mobile: form.mobile,
        email: form.email,
        parentName: form.parentName,
        parentMobile: form.parentMobile,
        area: form.area,
        board: form.board,
        schoolName: form.schoolName,
        passedStandard: form.passedStandard,
        percentage: form.percentage,
        institute: "commerce",
        classOrCourse: form.batchId,
        className: selectedBatch?.name || "12th Commerce (GSEB)",
        preferredTiming: form.preferredTiming,
        totalFee: 22000,
        additionalDetails: form.additionalDetails,
      });
      setCreatedApp(app);
      setSubmitted(true);
    } catch (err) {
      alert("Failed to submit registration: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-surface-soft flex items-center justify-center px-6 py-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-lg shadow-elevated p-8 md:p-12 max-w-lg w-full flex flex-col items-center gap-6 text-center"
          >
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
              className="w-[84px] h-[84px] rounded-full bg-emerald-600 flex items-center justify-center text-white text-4xl font-bold shadow-md"
            >
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                ✓
              </motion.span>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="font-heading font-bold text-2xl lg:text-3xl text-text-heading"
            >
              Registration &amp; Admission Confirmed!
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-text-body leading-relaxed text-sm max-w-md"
            >
              Welcome to Shreeji Institute, <strong>{form.fullName}</strong>! You have been enrolled in <strong>{batches.find((b) => b.id === form.batchId)?.name || "Commerce Classes"}</strong>. Your Student Portal account and Roll Number are ready.
            </motion.p>

            <div className="grid grid-cols-2 gap-3 w-full">
              {createdApp?.applicationNumber && (
                <div className="bg-surface-soft border border-surface-border p-3 rounded-md text-left">
                  <span className="text-[11px] text-text-muted uppercase tracking-wider block font-semibold">
                    Application Number
                  </span>
                  <span className="font-mono font-bold text-base text-primary-red block mt-0.5">
                    {createdApp.applicationNumber}
                  </span>
                </div>
              )}
              {createdApp?.assignedRollNumber && (
                <div className="bg-surface-soft border border-surface-border p-3 rounded-md text-left">
                  <span className="text-[11px] text-text-muted uppercase tracking-wider block font-semibold">
                    Assigned Roll Number
                  </span>
                  <span className="font-mono font-bold text-base text-brand-blue block mt-0.5">
                    {createdApp.assignedRollNumber}
                  </span>
                </div>
              )}
            </div>

            {createdApp?.generatedCredentials && (
              <div className="bg-amber-50/80 border border-amber-300 rounded-lg p-5 w-full text-left space-y-3">
                <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                  <span className="text-xs font-bold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                    <span>🔑</span>
                    <span>Student Portal Login Credentials</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCredentials}
                    className="text-xs font-semibold text-primary-red hover:underline cursor-pointer"
                  >
                    {copied ? "✓ Copied!" : "📋 Copy Login Info"}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-amber-800/80 block">Login Email ID:</span>
                    <span className="font-mono font-bold text-text-heading text-sm select-all">
                      {createdApp.generatedCredentials.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-amber-800/80 block">Portal Password:</span>
                    <span className="font-mono font-bold text-primary-red text-sm select-all">
                      {createdApp.generatedCredentials.password}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-amber-800/90 italic">
                  Keep these credentials safe. You can log into the student dashboard right away to view your board curriculum, timetables, and notes.
                </p>
              </div>
            )}

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="flex gap-3 flex-wrap justify-center w-full">
              <Button
                as={Link}
                to={`/login/commerce?email=${encodeURIComponent(createdApp?.generatedCredentials?.email || "")}&password=${encodeURIComponent(createdApp?.generatedCredentials?.password || "")}`}
                variant="primary"
                size="lg"
                className="flex-1 min-w-[200px]"
              >
                Log In to Student Portal →
              </Button>
              <Button as={Link} to="/" variant="secondary" size="lg">
                Back to Home
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div>
        <Navbar />

        <section className="bg-surface-soft px-6 md:px-10 lg:px-20 pt-16 pb-4 text-center flex flex-col items-center gap-3">
          <span className="text-primary-red text-sm font-semibold tracking-wider">
            📘 COMMERCE CLASSES · INSTANT ADMISSION &amp; REGISTRATION
          </span>
          <h1 className="font-heading font-bold text-3xl lg:text-4xl text-text-heading">
            Register for Commerce Classes
          </h1>
          <p className="text-text-muted text-[15px] max-w-xl">
            Fill in your details below. Your Student Portal account, Official Roll Number, and Class Enrollment will be created automatically.
          </p>
        </section>

        <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-16 flex justify-center">
          <Reveal
            as="form"
            onSubmit={handleSubmit}
            className="bg-white rounded-lg shadow-elevated p-8 md:p-12 max-w-[920px] w-full flex flex-col gap-9"
          >
            {/* 1. Personal Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                1. Personal Information
              </h2>
              <div className="flex flex-wrap gap-5">
                <FormField
                  label="Full Name"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter candidate's full name"
                  required
                />
                <FormSelect
                  label="Gender"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  options={["Male", "Female", "Other"]}
                  required
                />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField
                  label="Date of Birth"
                  name="dob"
                  value={form.dob}
                  onChange={handleChange}
                  type="date"
                  required
                />
                <FormField
                  label="Student Mobile Number"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  type="tel"
                  placeholder="+91 98765 00000"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField
                  label="Email Address (for Student Portal Login)"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  type="email"
                  placeholder="student@example.com"
                  required
                />
                <FormField
                  label="Residential Area / Locality"
                  name="area"
                  value={form.area}
                  onChange={handleChange}
                  placeholder="e.g. Maninagar, Ahmedabad"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField
                  label="Parent / Guardian Full Name"
                  name="parentName"
                  value={form.parentName}
                  onChange={handleChange}
                  placeholder="Enter parent's full name"
                  required
                />
                <FormField
                  label="Parent Contact Mobile"
                  name="parentMobile"
                  value={form.parentMobile}
                  onChange={handleChange}
                  type="tel"
                  placeholder="+91 98980 00000"
                  required
                />
              </div>
            </div>

            <hr className="border-surface-border" />

            {/* 2. School Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                2. Academic &amp; School Information
              </h2>
              <div className="flex flex-wrap gap-5">
                <FormSelect
                  label="Board"
                  name="board"
                  value={form.board}
                  onChange={handleChange}
                  options={["GSEB (Gujarat Board)", "CBSE", "ICSE", "Other Board"]}
                  required
                />
                <FormField
                  label="School Name"
                  name="schoolName"
                  value={form.schoolName}
                  onChange={handleChange}
                  placeholder="Enter previous / current school name"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormSelect
                  label="Passed Standard"
                  name="passedStandard"
                  value={form.passedStandard}
                  onChange={handleChange}
                  options={["10th", "11th"]}
                  required
                />
                <FormField
                  label="Previous Year Percentage"
                  name="percentage"
                  value={form.percentage}
                  onChange={handleChange}
                  placeholder="e.g. 85%"
                  required
                />
              </div>
            </div>

            <hr className="border-surface-border" />

            {/* 3. Batch Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                3. Course &amp; Batch Information
              </h2>
              <div className="flex flex-wrap gap-5">
                <FormSelect
                  label="Academic Session / Year"
                  name="academicYear"
                  value={form.academicYear}
                  onChange={handleChange}
                  options={registrationYears.map((y) => ({ value: y.value, label: y.label }))}
                  required
                />
                <FormSelect
                  label="Commerce Class / Batch"
                  name="batchId"
                  value={form.batchId}
                  onChange={handleChange}
                  options={batches.map((b) => ({ value: b.id, label: b.name }))}
                  required
                />
                <FormSelect
                  label="Preferred Batch Timing"
                  name="preferredTiming"
                  value={form.preferredTiming}
                  onChange={handleChange}
                  options={batchTimings}
                  required
                />
              </div>
              <label className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-text-heading">
                  Additional Notes / Subject Preferences
                </span>
                <textarea
                  rows={3}
                  name="additionalDetails"
                  value={form.additionalDetails}
                  onChange={handleChange}
                  placeholder="Any subject you'd like extra focus on, previous marks, or questions for our counseling team..."
                  className="rounded-sm border border-surface-border px-4 py-3.5 text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
              </label>
            </div>

            <hr className="border-surface-border" />

            <div className="flex gap-4 flex-wrap">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="flex-1 min-w-[280px]"
              >
                {submitting ? "Submitting Registration..." : "Submit Registration & Get Application Number"}
              </Button>
            </div>
          </Reveal>
        </section>
      </div>
    </PageTransition>
  );
}
