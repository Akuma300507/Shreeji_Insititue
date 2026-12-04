import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import FormField from "../components/form/FormField.jsx";
import FormSelect from "../components/form/FormSelect.jsx";
import { courses as fallbackCourses } from "../data/courses.js";
import { useDynamicComputerCourses } from "../services/siteContentService.js";
import { addAdmissionRegistration, getActiveRegistrationYears } from "../services/localDataService.js";

export default function RegistrationComputer() {
  const courses = useDynamicComputerCourses();
  const [searchParams] = useSearchParams();
  const preselectedSlug = searchParams.get("course") || searchParams.get("slug") || "";
  const preselectedCourse = courses.find(
    (c) =>
      c.slug === preselectedSlug ||
      c.id === preselectedSlug ||
      (c.name && c.name.toLowerCase() === preselectedSlug.toLowerCase()) ||
      (c.title && c.title.toLowerCase() === preselectedSlug.toLowerCase())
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
    qualification: "12th",
    courseName: preselectedCourse?.name || preselectedCourse?.title || courses[0]?.name || courses[0]?.title || "Web Development",
    preferredTiming: "Morning (8:00 AM – 10:00 AM)",
    additionalDetails: "",
  });

  React.useEffect(() => {
    if (preselectedCourse) {
      setForm((prev) => ({ ...prev, courseName: preselectedCourse.name || preselectedCourse.title }));
    } else if (!form.courseName && (courses[0]?.name || courses[0]?.title)) {
      setForm((prev) => ({ ...prev, courseName: courses[0]?.name || courses[0]?.title }));
    }
  }, [preselectedCourse, courses]);

  const [additionalCourses, setAdditionalCourses] = useState([]);
  const [createdApp, setCreatedApp] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const getCourseTimings = (cName) => {
    const found = courses.find((c) => c.name === cName);
    if (found?.timings && Array.isArray(found.timings) && found.timings.length > 0) {
      return [...found.timings, "Flexible / Any Slot"];
    }
    if (typeof found?.timingsText === "string" && found.timingsText.trim()) {
      return [...found.timingsText.split("\n").map((t) => t.trim()).filter(Boolean), "Flexible / Any Slot"];
    }
    return [
      "Morning (8:00 AM – 10:00 AM)",
      "Afternoon (2:00 PM – 4:00 PM)",
      "Evening (6:00 PM – 8:00 PM)",
      "Flexible / Any Slot",
    ];
  };

  const mainTimings = getCourseTimings(form.courseName);

  const handleAddCourse = () => {
    const alreadySelected = [form.courseName, ...additionalCourses.map((c) => c.courseName)];
    const nextCourse = courses.find((c) => !alreadySelected.includes(c.name)) || courses[1] || courses[0];
    const nextTimings = getCourseTimings(nextCourse?.name);
    setAdditionalCourses([
      ...additionalCourses,
      {
        id: Date.now() + Math.random(),
        courseName: nextCourse?.name || "Python Programming",
        preferredTiming: nextTimings[0] || "Evening (6:00 PM – 8:00 PM)",
      },
    ]);
  };

  const handleRemoveCourse = (index) => {
    setAdditionalCourses(additionalCourses.filter((_, i) => i !== index));
  };

  const handleAdditionalCourseChange = (index, field, value) => {
    const updated = [...additionalCourses];
    if (updated[index]) {
      updated[index][field] = value;
      if (field === "courseName") {
        const timings = getCourseTimings(value);
        if (timings.length > 0) {
          updated[index].preferredTiming = timings[0];
        }
      }
      setAdditionalCourses(updated);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "courseName") {
      const timings = getCourseTimings(value);
      setForm((prev) => ({
        ...prev,
        courseName: value,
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
      const selectedCourse = courses.find((c) => c.name === form.courseName);
      const allSelectedCourses = [
        {
          courseSlug: selectedCourse?.slug || "web-development",
          courseName: form.courseName,
          timing: form.preferredTiming,
          fee: parseInt(String(selectedCourse?.fees || "").replace(/\D/g, ""), 10) || 25000,
        },
        ...additionalCourses.map((ac) => {
          const match = courses.find((c) => c.name === ac.courseName);
          return {
            courseSlug: match?.slug || "python-programming",
            courseName: ac.courseName,
            timing: ac.preferredTiming,
            fee: parseInt(String(match?.fees || "").replace(/\D/g, ""), 10) || 25000,
          };
        }),
      ];

      const combinedClassName = allSelectedCourses.length > 1
        ? allSelectedCourses.map((c) => c.courseName).join(" & ")
        : form.courseName;

      const totalFee = allSelectedCourses.reduce((sum, c) => sum + (Number(c.fee) || 25000), 0);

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
        qualification: form.qualification,
        institute: "computer",
        classOrCourse: selectedCourse?.slug || "web-development",
        className: combinedClassName,
        courses: allSelectedCourses,
        additionalCourses: additionalCourses,
        preferredTiming: form.preferredTiming,
        totalFee: totalFee,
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
        <div className="min-h-screen bg-surface-soft flex items-center justify-center px-4 sm:px-6 py-10 sm:py-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-lg shadow-elevated p-5 sm:p-8 md:p-12 max-w-lg w-full flex flex-col items-center gap-5 sm:gap-6 text-center"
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
              Welcome to Shreeji Institute, <strong>{form.fullName}</strong>! You have been enrolled in <strong>{form.courseName}</strong>. Your Student Portal account and Roll Number are ready.
            </motion.p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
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
                  Keep these credentials safe. You can log into the student dashboard right away to view your course curriculum, schedules, and fee receipts.
                </p>
              </div>
            )}

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="flex flex-col sm:flex-row gap-3 justify-center w-full">
              <Button
                as={Link}
                to="/login/computer"
                variant="primary"
                size="lg"
                className="w-full sm:flex-1"
              >
                Log In to Student Portal →
              </Button>
              <Button as={Link} to="/" variant="secondary" size="lg" className="w-full sm:w-auto">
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

        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 pt-10 sm:pt-16 pb-4 text-center flex flex-col items-center gap-3">
          <span className="text-primary-red text-xs sm:text-sm font-semibold tracking-wider">
            💻 COMPUTER COURSES · INSTANT ADMISSION &amp; REGISTRATION
          </span>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-text-heading">
            Register for Computer Courses
          </h1>
          <p className="text-text-muted text-sm sm:text-[15px] max-w-xl">
            Fill in your details below. Your Student Portal account, Official Roll Number, and Course Enrollment will be created automatically.
          </p>
        </section>

        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-8 sm:py-16 flex justify-center">
          <Reveal
            as="form"
            onSubmit={handleSubmit}
            className="bg-white rounded-lg shadow-elevated p-5 sm:p-8 md:p-12 max-w-[920px] w-full flex flex-col gap-7 sm:gap-9"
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
                  placeholder="Enter parent or guardian's name"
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

            {/* 2. Academic Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                2. Academic Background
              </h2>
              <div className="flex flex-wrap gap-5">
                <FormSelect
                  label="Highest Qualification"
                  name="qualification"
                  value={form.qualification}
                  onChange={handleChange}
                  options={["Under 10th", "10th", "11th", "12th", "UG (Pursuing)", "UG (Completed)", "PG", "Diploma"]}
                  required
                />
              </div>
            </div>

            <hr className="border-surface-border" />

            {/* 3. Course Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                3. Course &amp; Batch Preference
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
                  label="Interested Course (Course 1)"
                  name="courseName"
                  value={form.courseName}
                  onChange={handleChange}
                  options={courses.map((c) => c.name || c.title)}
                  required
                />
                <FormSelect
                  label="Preferred Batch Timing"
                  name="preferredTiming"
                  value={form.preferredTiming}
                  onChange={handleChange}
                  options={mainTimings}
                  required
                />
              </div>

              {/* Additional Enrolled Courses */}
              {additionalCourses.map((ac, idx) => (
                <div key={ac.id || idx} className="p-4 bg-blue-50/70 border border-blue-200 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brand-blue flex items-center gap-1.5">
                      <span>💻</span>
                      <span>Course {idx + 2} (Additional Course)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCourse(idx)}
                      className="text-xs text-primary-red font-semibold hover:underline cursor-pointer"
                    >
                      ✕ Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div className="min-w-0 w-full">
                      <label className="block text-xs font-semibold text-text-heading mb-1.5">
                        Interested Course *
                      </label>
                      <select
                        value={ac.courseName}
                        onChange={(e) => handleAdditionalCourseChange(idx, "courseName", e.target.value)}
                        className="w-full rounded border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                      >
                        {courses.map((c) => (
                          <option key={c.slug} value={c.name}>
                            💻 {c.name} ({c.duration})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 w-full">
                      <label className="block text-xs font-semibold text-text-heading mb-1.5">
                        Preferred Batch Timing *
                      </label>
                      <select
                        value={ac.preferredTiming}
                        onChange={(e) => handleAdditionalCourseChange(idx, "preferredTiming", e.target.value)}
                        className="w-full rounded border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30 bg-white"
                      >
                        {getCourseTimings(ac.courseName).map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAddCourse}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-blue-50 hover:bg-blue-100 text-brand-blue border border-blue-300 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                >
                  <span className="text-sm font-bold">➕</span>
                  <span>Add Another Course (Taking Multiple Courses)</span>
                </button>
                {additionalCourses.length > 0 && (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-pill">
                    ✓ Total {1 + additionalCourses.length} Courses Selected
                  </span>
                )}
              </div>
              <label className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-text-heading">
                  Additional Details &amp; Career Goals
                </span>
                <textarea
                  rows={3}
                  name="additionalDetails"
                  value={form.additionalDetails}
                  onChange={handleChange}
                  placeholder="Any specific questions, prior coding knowledge, or career objectives..."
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
                className="w-full"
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
