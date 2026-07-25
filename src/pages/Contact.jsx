import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";

const contactCards = [
  ["Visit Us", "123 Education Road,\nSurat, Gujarat 395007"],
  ["Call Us", "+91 98765 43210\n+91 91234 56789"],
  ["Email Us", "info@shreejiinstitute.edu\nadmissions@shreejiinstitute.edu"],
  ["Working Hours", "Mon–Sat: 9:00 AM–7:00 PM\nSunday: Closed"],
];

const faqs = [
  ["What are your office hours?", "We're open Monday to Saturday, 9:00 AM to 7:00 PM. Closed on Sundays."],
  ["Can I schedule a campus visit?", "Yes, use the registration form or call us directly to book a visit."],
  ["How fast will I get a response?", "Our team typically replies within 24 hours on business days."],
];

const Field = ({ label, ...props }) => (
  <label className="flex flex-col gap-2 flex-1 min-w-[200px]">
    <span className="text-[13px] font-medium text-text-heading">{label}</span>
    <input
      className="rounded-sm border border-surface-border px-4 py-3.5 text-sm text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
      {...props}
    />
  </label>
);

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <PageTransition>
    <div>
      <Navbar />

      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-16 text-center flex flex-col items-center gap-3"
      >
        <span className="text-primary-lightred text-sm font-semibold tracking-wider">
          GET IN TOUCH
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          We'd Love to Hear From You
        </h1>
        <p className="text-white/80">
          Questions about courses, admissions, or campus visits? Reach out anytime.
        </p>
      </motion.section>

      {/* Contact cards */}
      <section className="px-6 md:px-10 lg:px-20 pt-14 pb-6">
        <Stagger className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {contactCards.map(([title, detail]) => (
            <StaggerItem key={title}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="bg-surface-soft rounded-lg p-7 flex flex-col gap-3.5 h-full"
              >
                <motion.div
                  whileHover={{ rotate: 8, scale: 1.08 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  className="w-12 h-12 rounded-md bg-primary-red flex items-center justify-center"
                >
                  <div className="w-[18px] h-[18px] rounded-full bg-white" />
                </motion.div>
                <h3 className="font-heading font-semibold text-[17px]">{title}</h3>
                <p className="text-sm text-text-body leading-relaxed whitespace-pre-line">
                  {detail}
                </p>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Form + Map */}
      <section className="px-6 md:px-10 lg:px-20 py-12">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row gap-12 items-start">
          <Reveal className="flex-1 w-full bg-surface-soft rounded-lg p-8 md:p-10">
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center text-center gap-4 py-12"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -30 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
                    className="w-16 h-16 rounded-full bg-status-success flex items-center justify-center text-white text-2xl font-bold"
                  >
                    ✓
                  </motion.div>
                  <p className="text-lg font-medium text-text-heading max-w-sm">
                    Thank you for contacting us. Our team will get in touch with you soon.
                  </p>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-5"
                >
                  <h2 className="font-heading font-semibold text-2xl">Send Us a Message</h2>
                  <div className="flex flex-wrap gap-5">
                    <Field label="Full Name" placeholder="Enter your name" required />
                    <Field label="Email" type="email" placeholder="you@example.com" required />
                  </div>
                  <div className="flex flex-wrap gap-5">
                    <Field label="Phone Number" type="tel" placeholder="+91 00000 00000" />
                    <Field label="Subject" placeholder="How can we help?" />
                  </div>
                  <label className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium text-text-heading">Message</span>
                    <textarea
                      rows={4}
                      required
                      placeholder="Type your message here..."
                      className="rounded-sm border border-surface-border px-4 py-3.5 text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                  <Button type="submit" variant="primary" size="lg">
                    Send Message
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>
          </Reveal>

          <Reveal className="flex-1 w-full flex flex-col gap-6" delay={0.15}>
            <div className="relative w-full h-[340px] rounded-lg overflow-hidden">
              <motion.img
                src={images.mapPreview}
                alt="Map preview — replace with a real Google Maps embed"
                className="absolute inset-0 w-full h-full object-cover"
                whileHover={{ scale: 1.06 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
              <div className="absolute bottom-3 left-3 bg-white/90 rounded-md px-3 py-1.5 text-[11px] text-text-muted">
                Preview image — swap for a real Google Maps iframe embed
              </div>
            </div>
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-status-success rounded-lg p-7 flex items-center justify-between gap-4 flex-wrap"
            >
              <div>
                <h3 className="font-heading font-semibold text-[17px] text-white">
                  Chat on WhatsApp
                </h3>
                <p className="text-sm text-white/85">Get instant answers to your questions</p>
              </div>
              <Button variant="white" size="sm">
                Message Us
              </Button>
            </motion.div>
          </Reveal>
        </div>
      </section>

      {/* FAQs */}
      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20 flex flex-col items-center gap-8">
        <Reveal>
          <h2 className="font-heading font-bold text-3xl">Common Questions</h2>
        </Reveal>
        <Stagger className="max-w-[900px] w-full flex flex-col gap-3">
          {faqs.map(([q, a]) => (
            <StaggerItem
              key={q}
              className="bg-white rounded-md px-6 py-5 flex flex-col gap-1.5"
            >
              <span className="font-semibold text-[15px] text-text-heading">Q. {q}</span>
              <span className="text-sm text-text-body leading-relaxed">{a}</span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <Footer />
    </div>
    </PageTransition>
  );
}
