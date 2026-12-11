import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageHero from "../components/PageHero.jsx";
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

const contactIcons = [
  <svg key="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.33-6-10a6 6 0 1112 0c0 4.67-6 10-6 10z" />
    <circle cx="12" cy="11" r="2.2" />
  </svg>,
  <svg key="phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>,
  <svg key="mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>,
  <svg key="clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-white">
    <circle cx="12" cy="12" r="9" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
  </svg>,
];

const Field = ({ label, ...props }) => (
  <label className="flex flex-col gap-2 flex-1 min-w-0 w-full sm:min-w-[200px]">
    <span className="text-[13px] font-medium text-text-heading">{label}</span>
    <input
      className="rounded-sm border border-surface-border bg-white px-4 py-3.5 text-sm text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30 focus:border-primary-red transition-colors"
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

        <PageHero
          badge={hero.badge || "GET IN TOUCH"}
          title={hero.title || "We'd Love to Hear From You"}
          subtitle={
            hero.subtitle ||
            "Questions about courses, admissions, or campus visits? Reach out anytime."
          }
        />

        {/* Contact cards */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 pt-14 pb-6 bg-white">
          <Stagger className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {cards.map(([title, detail], idx) => (
              <StaggerItem key={title}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  className="group bg-surface-soft/80 hover:bg-white rounded-lg border border-surface-border hover:border-primary-red/30 shadow-card hover:shadow-elevated p-7 flex flex-col gap-3.5 h-full transition-colors duration-300"
                >
                  <motion.div
                    whileHover={{ rotate: 8, scale: 1.08 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                    className="w-12 h-12 rounded-md bg-gradient-to-br from-primary-red to-primary-darkred shadow-soft flex items-center justify-center"
                  >
                    {contactIcons[idx % contactIcons.length]}
                  </motion.div>
                  <h3 className="font-heading font-semibold text-[17px] text-text-heading group-hover:text-primary-red transition-colors">
                    {title}
                  </h3>
                  <p className="text-sm text-text-body leading-relaxed whitespace-pre-line">
                    {detail}
                  </p>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </section>

        {/* Form + Map */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-10 sm:py-16 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row gap-8 sm:gap-12 items-start">
            <Reveal className="flex-1 w-full bg-surface-soft/80 rounded-lg border border-surface-border shadow-card p-5 sm:p-8 md:p-10">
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
                      className="w-16 h-16 rounded-full bg-status-success flex items-center justify-center text-white text-2xl font-bold shadow-soft"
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
                        className="rounded-sm border border-surface-border bg-white px-4 py-3.5 text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30 focus:border-primary-red transition-colors"
                      />
                    </label>
                    <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                      {submitting ? "Sending Message..." : "Send Message"}
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>
            </Reveal>

            <Reveal className="flex-1 w-full flex flex-col gap-6" delay={0.12}>
              <div className="group relative w-full h-[340px] rounded-lg overflow-hidden border border-surface-border shadow-card">
                <img
                  src={mapPreview}
                  alt="Campus Location Map Preview"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
                />
                <div className="absolute bottom-3 left-3 glass-surface border border-white/60 rounded-md px-3.5 py-2 text-xs font-semibold text-text-heading shadow-sm">
                  📍 Shreeji Institute Campus Location
                </div>
              </div>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                className="bg-gradient-to-r from-status-success to-emerald-700 rounded-lg p-7 flex items-center justify-between gap-4 flex-wrap shadow-soft"
              >
                <div>
                  <h3 className="font-heading font-semibold text-[17px] text-white">
                    Chat on WhatsApp
                  </h3>
                  <p className="text-sm text-white/90">Get instant answers to your questions</p>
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
