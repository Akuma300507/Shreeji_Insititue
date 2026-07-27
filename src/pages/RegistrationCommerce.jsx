import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import FormField from "../components/form/FormField.jsx";
import FormSelect from "../components/form/FormSelect.jsx";
import { commerceBatches } from "../data/commerce.js";

export default function RegistrationCommerce() {
  const [searchParams] = useSearchParams();
  const preselectedBatchId = searchParams.get("batch") || "";
  const preselectedBatch = commerceBatches.find((b) => b.id === preselectedBatchId);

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
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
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
              Thank you for registering for our Commerce Classes. Our team will contact you
              shortly to confirm your batch and schedule.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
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
            📘 COMMERCE CLASSES REGISTRATION
          </span>
          <h1 className="font-heading font-bold text-3xl lg:text-4xl">
            Register for 11th / 12th Commerce (GSEB)
          </h1>
          <p className="text-text-muted text-[15px]">
            Fill in your details and our team will reach out to confirm your batch.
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
                <FormField label="Full Name" placeholder="Enter your full name" required />
                <FormSelect label="Gender" options={["Male", "Female", "Other"]} />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField label="Father's Name" placeholder="Enter father's name" />
                <FormField label="Mother's Name" placeholder="Enter mother's name" />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField label="Date of Birth" type="date" />
                <FormField label="Mobile Number" type="tel" placeholder="+91 00000 00000" required />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField label="Email Address" type="email" placeholder="you@example.com" required />
                <FormField label="City" placeholder="Enter your city" />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField label="Address" placeholder="House no, street, area" />
                <FormField label="State" placeholder="Select state" />
              </div>
              <FormField label="Pincode" placeholder="Enter pincode" className="max-w-[412px]" />
            </div>

            <hr className="border-surface-border" />

            {/* School Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                School Information
              </h2>
              <div className="flex flex-wrap gap-5">
                <FormSelect label="Current School" options={["GSEB School", "CBSE School", "Other Board"]} />
                <FormField label="School Name" placeholder="Enter school name" />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField label="Last Year's Percentage" placeholder="e.g. 78%" />
                <FormField label="Seat / GR Number (if known)" placeholder="Optional" />
              </div>
            </div>

            <hr className="border-surface-border" />

            {/* Batch Information */}
            <div className="flex flex-col gap-5">
              <h2 className="font-heading font-semibold text-lg text-primary-red">
                Batch Information
              </h2>
              <div className="flex flex-wrap gap-5">
                <FormSelect
                  label="Commerce Batch"
                  options={commerceBatches.map((b) => ({ value: b.id, label: b.name }))}
                  defaultValue={preselectedBatch?.id || ""}
                />
                <FormSelect
                  label="Preferred Timing"
                  options={["Morning (7:00–9:00 AM)", "Evening Batch (if available)"]}
                />
              </div>
              <div className="flex flex-wrap gap-5">
                <FormField label="Preferred Meeting Date" type="date" />
                <FormField label="Preferred Meeting Time" type="time" />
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
                  placeholder="Any subject you'd like extra focus on, or questions for us..."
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
              <Button
                type="reset"
                variant="outline"
                size="lg"
                className="!border-surface-border !text-text-heading"
              >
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
