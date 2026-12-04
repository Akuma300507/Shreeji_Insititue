import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";
import { addContactInquiry } from "../services/localDataService.js";

const defaultContactCards = [
  ["Visit Us", "123 Education Road,\nSurat, Gujarat 395007"],
  ["Call Us", "+91 98765 43210\n+91 91234 56789"],
  ["Email Us", "info@shreejiinstitute.edu\nadmissions@shreejiinstitute.edu"],
  ["Working Hours", "Mon–Sat: 9:00 AM–7:00 PM\nSunday: Closed"],
];

const Field = ({ label, ...props }) => (
  <label className="flex flex-col gap-2 flex-1 min-w-0 w-full sm:min-w-[200px]">
    <span className="text-[13px] font-medium text-text-heading">{label}</span>
    <input
      className="rounded-sm border border-surface-border px-4 py-3.5 text-sm text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
      {...props}
    />
  </label>
);

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const { content } = useSiteContent();
  const contact = content.contact || {};
  const hero = contact.hero || {};
  const cards = contact.cards || defaultContactCards;
  const mapPreview = contact.mapPreview || images.mapPreview;
  const wa = content.whatsapp || {};
  const waPhone = (wa.phone || "919876543210").replace(/[^\d]/g, "");
  const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    wa.defaultMessage || "Hello! I am interested in courses at Shreeji Institute."
  )}`;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await addContactInquiry(formData);
      setSubmitted(true);
      setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      console.error("Error submitting contact inquiry:", err);
    } finally {
      setSubmitting(false);
    }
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
          {hero.badge || "GET IN TOUCH"}
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          {hero.title || "We'd Love to Hear From You"}
        </h1>
        <p className="text-white/80">
          {hero.subtitle ||
            "Questions about courses, admissions, or campus visits? Reach out anytime."}
        </p>
      </motion.section>

      {/* Contact cards */}
      <section className="px-6 md:px-10 lg:px-20 pt-14 pb-6">
        <Stagger className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map(([title, detail]) => (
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
      <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-10 sm:py-12">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row gap-8 sm:gap-12 items-start">
          <Reveal className="flex-1 w-full bg-surface-soft rounded-lg p-5 sm:p-8 md:p-10">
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
                  <p className="text-lg font-semibold text-text-heading max-w-sm">
                    Inquiry Received Successfully!
                  </p>
                  <p className="text-sm text-text-body max-w-sm">
                    Thank you for reaching out. Our administration office has received your message and will contact you shortly.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSubmitted(false)}
                    className="mt-2"
                  >
                    Send Another Message
                  </Button>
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
                    <Field
                      label="Full Name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Enter your name"
                      required
                    />
                    <Field
                      label="Email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <div className="flex flex-wrap gap-5">
                    <Field
                      label="Phone Number"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 00000 00000"
                    />
                    <Field
                      label="Subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="e.g. Course details, Fees, Timings"
                    />
                  </div>
                  <label className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium text-text-heading">Message</span>
                    <textarea
                      rows={4}
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      required
                      placeholder="Type your message here..."
                      className="rounded-sm border border-surface-border px-4 py-3.5 text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                  <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                    {submitting ? "Sending Message..." : "Send Message"}
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>
          </Reveal>

          <Reveal className="flex-1 w-full flex flex-col gap-6" delay={0.15}>
            <div className="relative w-full h-[340px] rounded-lg overflow-hidden">
              <motion.img
                src={mapPreview}
                alt="Campus Location Map Preview"
                className="absolute inset-0 w-full h-full object-cover"
                whileHover={{ scale: 1.06 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
              <div className="absolute bottom-3 left-3 bg-white/90 rounded-md px-3 py-1.5 text-[11px] text-text-muted">
                Shreeji Institute Campus Location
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
              <Button as="a" href={waUrl} target="_blank" rel="noopener noreferrer" variant="white" size="sm">
                Message Us
              </Button>
            </motion.div>
          </Reveal>
        </div>
      </section>
    </div>
    </PageTransition>
  );
}
