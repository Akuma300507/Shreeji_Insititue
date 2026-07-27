import React from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { courses, benefits, faqs, reviews } from "../data/courses.js";
import { images } from "../data/images.js";
import { seatsLeft, emiFor } from "../data/alumni.js";

export default function CourseDetail() {
  const { slug } = useParams();
  const course = courses.find((c) => c.slug === slug);

  if (!course) return <Navigate to="/courses" replace />;

  const seats = seatsLeft[course.slug];

  return (
    <PageTransition>
    <div>
      <Navbar />

      {/* Banner */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-14 flex flex-col gap-5"
      >
        <div className="max-w-[1280px] mx-auto w-full flex flex-col gap-5">
          <span className="text-white/60 text-[13px]">
            Home&nbsp;&nbsp;/&nbsp;&nbsp;Courses&nbsp;&nbsp;/&nbsp;&nbsp;{course.name}
          </span>
          <div className="flex flex-col lg:flex-row items-center gap-10 justify-between">
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 flex flex-col gap-4 max-w-xl"
            >
              <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
                {course.tagline}
              </h1>
              <p className="text-white/85 leading-relaxed">{course.desc}</p>
              <div className="flex gap-6 mt-2">
                {[
                  ["Duration", course.duration],
                  ["Mode", course.mode],
                  ["Rating", `${course.rating} ★`],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div className="text-xs text-white/60">{label}</div>
                    <div className="font-semibold text-[15px] text-white">{val}</div>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.img
              src={images.courseBanner(course.slug)}
              alt={course.name}
              initial={{ opacity: 0, scale: 0.92, x: 24 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full lg:w-[440px] h-[260px] lg:h-[300px] rounded-lg object-cover flex-shrink-0"
            />
          </div>
        </div>
      </motion.section>

      {/* Body */}
      <section className="px-6 md:px-10 lg:px-20 py-16">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row gap-14 items-start">
          {/* Left column */}
          <div className="flex-1 flex flex-col gap-14 w-full">
            <Reveal className="flex flex-col gap-4">
              <h2 className="font-heading font-semibold text-2xl">Course Overview</h2>
              <p className="text-text-body leading-relaxed">{course.overview}</p>
            </Reveal>

            <Reveal className="flex flex-col gap-4" delay={0.1}>
              <h2 className="font-heading font-semibold text-2xl">Curriculum</h2>
              <Stagger className="flex flex-col gap-3">
                {course.modules.map((mod, i) => (
                  <StaggerItem key={mod}>
                    <motion.div
                      whileHover={{ x: 6 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="flex items-center gap-4 bg-surface-soft rounded-md px-5 py-4"
                    >
                      <span className="bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1.5">
                        Module {i + 1}
                      </span>
                      <span className="font-medium text-[15px] text-text-heading">{mod}</span>
                    </motion.div>
                  </StaggerItem>
                ))}
              </Stagger>
            </Reveal>

            <Reveal className="flex flex-col gap-4" delay={0.15}>
              <h2 className="font-heading font-semibold text-2xl">Benefits</h2>
              <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {benefits.map((b) => (
                  <StaggerItem key={b} className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-primary-red flex-shrink-0" />
                    <span className="text-sm text-text-body">{b}</span>
                  </StaggerItem>
                ))}
              </Stagger>
            </Reveal>
          </div>

          {/* Right column: Enroll card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4 }}
            className="w-full lg:w-[360px] flex-shrink-0 border border-surface-border rounded-lg shadow-elevated bg-white p-7 flex flex-col gap-5 lg:sticky lg:top-24"
          >
            <div className="flex items-baseline gap-2.5">
              <span className="font-heading font-bold text-3xl text-primary-red">
                {course.fees}
              </span>
              <span className="text-text-muted line-through">{course.oldFees}</span>
            </div>
            <span className="text-[13px] text-text-muted -mt-3">
              or {emiFor(course.fees)} EMI available
            </span>
            {seats && seats <= 8 && (
              <span className="self-start bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1.5">
                🔥 Only {seats} seats left in this batch
              </span>
            )}
            {[
              ["Batch Timing", "Mon–Fri, 6:00–8:00 PM"],
              ["Next Batch", "5 August 2026"],
              ["Certification", "Yes, Industry Recognized"],
              ["Faculty", "Institute Faculty Team"],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-[13px]">
                <span className="text-text-muted">{label}</span>
                <span className="font-semibold text-text-heading">{val}</span>
              </div>
            ))}
            <Button
              as={Link}
              to={`/register/computer?course=${course.slug}`}
              variant="primary"
              className="w-full"
            >
              Register Now
            </Button>
            <Button as="a" href="#" variant="outline" className="w-full">
              📄 Download Brochure
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-16">
        <div className="max-w-[1280px] mx-auto flex flex-col gap-8">
          <Reveal>
            <h2 className="font-heading font-semibold text-2xl">Student Reviews</h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((r) => (
              <StaggerItem key={r.name}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="bg-white rounded-md shadow-card hover:shadow-soft p-6 flex flex-col gap-3.5 h-full"
                >
                  <span className="text-status-gold text-[13px]">★★★★★</span>
                  <p className="text-sm text-text-body leading-relaxed">"{r.quote}"</p>
                  <span className="font-heading font-semibold text-sm">{r.name}</span>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* FAQs */}
      <section className="px-6 md:px-10 lg:px-20 py-20 flex flex-col items-center gap-8">
        <Reveal>
          <h2 className="font-heading font-bold text-3xl">Frequently Asked Questions</h2>
        </Reveal>
        <Stagger className="max-w-[900px] w-full flex flex-col gap-3">
          {faqs.map((f) => (
            <StaggerItem
              key={f.q}
              className="bg-surface-soft rounded-md px-6 py-5 flex flex-col gap-1.5"
            >
              <span className="font-semibold text-[15px] text-text-heading">Q. {f.q}</span>
              <span className="text-sm text-text-body leading-relaxed">{f.a}</span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <Footer />
    </div>
    </PageTransition>
  );
}
