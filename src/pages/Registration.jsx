import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { courses } from "../data/courses.js";

const Field = ({ label, ...props }) => (
  <label className="flex flex-col gap-2 flex-1 min-w-[220px]">
    <span className="text-[13px] font-medium text-text-heading">{label}</span>
    <input
      className="rounded-sm border border-surface-border px-4 py-3.5 text-sm text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
      {...props}
    />
  </label>
);

const Select = ({ label, options, ...props }) => (
  <label className="flex flex-col gap-2 flex-1 min-w-[220px]">
    <span className="text-[13px] font-medium text-text-heading">{label}</span>
    <select
      className="rounded-sm border border-surface-border px-4 py-3.5 text-sm text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30"
      {...props}
    >
      <option value="">Select {label.toLowerCase()}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  </label>
);

export default function Registration() {
  const [submitted, setSubmitted] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!agreed) return;
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <PageTransition>
      <div className="min-h-screen bg-surface-soft flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-lg shadow-elevated p-14 max-w-lg w-full flex flex-col items-center gap-6 text-center"
        >
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
            className="w-[88px] h-[88px] rounded-full bg-primary-red flex items-center justify-center text-white text-4xl font-bold"
          >
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              ✓
            </motion.span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="font-heading font-bold text-2xl lg:text-3xl"
          >
            Registration Successful!
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="text-text-body leading-relaxed"
          >
            Thank you for registering with Shreeji Institute. Our counseling team will contact
            you shortly to confirm your meeting slot.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            <Button as={Link} to="/" variant="primary" size="lg">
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
          BOOK YOUR SPOT
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-4xl">
          Register for a Free Counseling Session
        </h1>
        <p className="text-text-muted text-[15px]">
          Fill in your details and our team will reach out to schedule your meeting.
        </p>
      </section>

      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-16 flex justify-center">
        <Reveal
          as="form"
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-elevated p-8 md:p-12 max-w-[920px] w-full flex flex-col gap-9"
        >
          {/* Personal Information */}
          <div className="flex flex-col gap-5">
            <h2 className="font-heading font-semibold text-lg text-primary-red">
              Personal Information
            </h2>
            <div className="flex flex-wrap gap-5">
              <Field label="Full Name" placeholder="Enter your full name" required />
              <Select label="Gender" options={["Male", "Female", "Other"]} />
            </div>
            <div className="flex flex-wrap gap-5">
              <Field label="Father's Name" placeholder="Enter father's name" />
              <Field label="Mother's Name" placeholder="Enter mother's name" />
            </div>
            <div className="flex flex-wrap gap-5">
              <Field label="Date of Birth" type="date" />
              <Field label="Mobile Number" type="tel" placeholder="+91 00000 00000" required />
            </div>
            <div className="flex flex-wrap gap-5">
              <Field label="Email Address" type="email" placeholder="you@example.com" required />
              <Field label="City" placeholder="Enter your city" />
            </div>
            <div className="flex flex-wrap gap-5">
              <Field label="Address" placeholder="House no, street, area" />
              <Field label="State" placeholder="Select state" />
            </div>
            <Field label="Pincode" placeholder="Enter pincode" className="max-w-[412px]" />
          </div>

          <hr className="border-surface-border" />

          {/* Academic Information */}
          <div className="flex flex-col gap-5">
            <h2 className="font-heading font-semibold text-lg text-primary-red">
              Academic Information
            </h2>
            <div className="flex flex-wrap gap-5">
              <Select
                label="Highest Qualification"
                options={["10th", "12th", "Diploma", "Graduate", "Post Graduate"]}
              />
              <Field label="School / College Name" placeholder="Enter institution name" />
            </div>
          </div>

          <hr className="border-surface-border" />

          {/* Course Information */}
          <div className="flex flex-col gap-5">
            <h2 className="font-heading font-semibold text-lg text-primary-red">
              Course Information
            </h2>
            <div className="flex flex-wrap gap-5">
              <Select label="Interested Course" options={courses.map((c) => c.name)} />
              <Select label="Preferred Batch" options={["Morning", "Afternoon", "Evening"]} />
            </div>
            <div className="flex flex-wrap gap-5">
              <Field label="Preferred Meeting Date" type="date" />
              <Field label="Preferred Meeting Time" type="time" />
            </div>
          </div>

          <hr className="border-surface-border" />

          {/* Additional */}
          <div className="flex flex-col gap-5">
            <h2 className="font-heading font-semibold text-lg text-primary-red">
              Additional Details
            </h2>
            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-text-heading">
                Message (Optional)
              </span>
              <textarea
                rows={4}
                placeholder="Tell us anything else we should know..."
                className="rounded-sm border border-surface-border px-4 py-3.5 text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
            </label>
            <label className="flex items-center gap-2.5 text-[13px] text-text-body">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                className="w-5 h-5 rounded accent-primary-red"
              />
              I agree to the Terms & Conditions and Privacy Policy
            </label>
          </div>

          <hr className="border-surface-border" />

          <div className="flex gap-4 flex-wrap">
            <Button type="submit" variant="primary" size="lg" className="flex-1 min-w-[280px]">
              Submit Registration
            </Button>
            <Button type="reset" variant="outline" size="lg" className="!border-surface-border !text-text-heading">
              Reset
            </Button>
          </div>
        </Reveal>
      </section>

      <Footer />
    </div>
    </PageTransition>
  );
}
