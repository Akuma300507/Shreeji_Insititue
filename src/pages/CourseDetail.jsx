import React from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal, { TextReveal, ParallaxMedia } from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";
import {
  courses as fallbackCourses,
  benefits as fallbackBenefits,
  reviews as fallbackReviews,
} from "../data/courses.js";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function CourseDetail() {
  const { slug } = useParams();
  const { content } = useSiteContent();
  const courseList =
    content.courses?.list && content.courses.list.length > 0
      ? content.courses.list
      : fallbackCourses;
  const course = courseList.find((c) => c.slug === slug);

  if (!course) return <Navigate to="/courses" replace />;

  const courseBenefits =
    content.courses?.benefits && content.courses.benefits.length > 0
      ? content.courses.benefits
      : fallbackBenefits;

  const courseReviews =
    content.courses?.reviews && content.courses.reviews.length > 0
      ? content.courses.reviews
      : fallbackReviews;

  const courseModules = Array.isArray(course.modules)
    ? course.modules
    : (course.modulesText || "")
        .split("\n")
        .map((m) => m.trim())
        .filter(Boolean);

  const courseTimings =
    Array.isArray(course.timings) && course.timings.length > 0
      ? course.timings
      : course.timingsText
      ? course.timingsText
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean)
      : course.timing
      ? course.timing
          .split("|")
          .map((t) => t.trim())
          .filter(Boolean)
      : [
          "Morning: 8:00 AM – 10:00 AM",
          "Afternoon: 2:00 PM – 4:00 PM",
          "Evening: 6:00 PM – 8:00 PM",
        ];

  const bannerImg =
    course.bannerImage ||
    (images.courseBanner
      ? images.courseBanner(course.slug)
      : `https://picsum.photos/seed/banner-${course.slug}/900/600`);

  return (
    <PageTransition>
      <div>
        <Navbar />

        {/* Banner */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#4D0408] via-primary-darkred to-[#2C0204] px-4 sm:px-6 md:px-10 lg:px-20 py-12 sm:py-16">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-35 pointer-events-none" />
          <div className="relative z-10 max-w-[1280px] mx-auto w-full flex flex-col gap-6">
            <nav aria-label="Breadcrumb" className="text-white/65 text-xs sm:text-[13px] truncate flex items-center gap-2">
              <Link to="/" className="hover:text-white transition-colors">Home</Link>
              <span>/</span>
              <Link to="/courses" className="hover:text-white transition-colors">Courses</Link>
              <span>/</span>
              <span className="text-white font-medium truncate">{course.name}</span>
            </nav>

            <div className="flex flex-col lg:flex-row items-center gap-8 sm:gap-12 justify-between">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 flex flex-col gap-4 max-w-xl w-full"
              >
                <TextReveal as="h1" immediate delay={0.1} className="font-heading font-bold text-2xl sm:text-3xl lg:text-5xl text-white leading-tight">
                  {course.tagline}
                </TextReveal>
                <p className="text-white/85 text-sm sm:text-base leading-relaxed">{course.desc}</p>
                <div className="flex flex-wrap gap-4 mt-2">
                  {[
                    ["Duration", course.duration],
                    ["Rating", `${course.rating} ★`],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-md bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5"
                    >
                      <div className="text-[11px] uppercase tracking-wider text-white/65">{label}</div>
                      <div className="font-semibold text-[15px] text-white mt-0.5">{val}</div>
                    </div>
                  ))}
                </div>
              </motion.div>

              <div className="w-full lg:w-[460px] flex-shrink-0 rounded-lg p-1.5 bg-white/10 backdrop-blur-md border border-white/20 shadow-elevated">
                <ParallaxMedia className="rounded-md" offset={18}>
                  <img
                    src={bannerImg}
                    alt={course.name}
                    className="w-full h-[210px] sm:h-[260px] lg:h-[310px] rounded-md object-cover transition-transform duration-700 hover:scale-105"
                  />
                </ParallaxMedia>
              </div>
            </div>
          </div>
        </section>

        {/* Body */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-12 sm:py-16 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row gap-10 lg:gap-14 items-start">
            {/* Left column */}
            <div className="flex-1 flex flex-col gap-10 sm:gap-14 w-full min-w-0">
              <Reveal className="flex flex-col gap-4">
                <h2 className="font-heading font-semibold text-2xl">Course Overview</h2>
                <p className="text-text-body leading-relaxed text-[15px] sm:text-base">{course.overview}</p>
              </Reveal>

              <Reveal className="flex flex-col gap-4" delay={0.08}>
                <h2 className="font-heading font-semibold text-2xl">Curriculum</h2>
                <Stagger className="flex flex-col gap-3">
                  {courseModules.map((mod, i) => (
                    <StaggerItem key={mod}>
                      <motion.div
                        whileHover={{ x: 6 }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        className="group flex items-start sm:items-center gap-3 sm:gap-4 bg-surface-soft hover:bg-white rounded-md border border-transparent hover:border-primary-red/25 hover:shadow-card px-4 sm:px-5 py-3.5 sm:py-4 transition-all"
                      >
                        <span className="bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1.5 shrink-0 whitespace-nowrap">
                          Module {i + 1}
                        </span>
                        <span className="font-medium text-sm sm:text-[15px] text-text-heading group-hover:text-primary-red transition-colors">
                          {mod}
                        </span>
                      </motion.div>
                    </StaggerItem>
                  ))}
                </Stagger>
              </Reveal>

              <Reveal className="flex flex-col gap-4" delay={0.12}>
                <h2 className="font-heading font-semibold text-2xl">Benefits</h2>
                <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {courseBenefits.map((b, bIdx) => (
                    <StaggerItem
                      key={b + bIdx}
                      className="flex items-center gap-3 bg-surface-soft/70 rounded-md border border-surface-border/70 px-4 py-3"
                    >
                      <span className="w-5 h-5 rounded-full bg-primary-lightred text-primary-red text-xs font-bold flex items-center justify-center flex-shrink-0">
                        ✓
                      </span>
                      <span className="text-sm text-text-heading font-medium">{b}</span>
                    </StaggerItem>
                  ))}
                </Stagger>
              </Reveal>
            </div>

            {/* Right column: Enroll card */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className="w-full lg:w-[370px] flex-shrink-0 border border-surface-border rounded-lg shadow-elevated bg-white p-6 sm:p-7 flex flex-col gap-5 lg:sticky lg:top-24"
            >
              <div className="flex flex-col gap-1 pb-3 border-b border-surface-border">
                <span className="font-heading font-bold text-2xl text-text-heading">
                  Batch Enrollment
                </span>
                <span className="text-[13px] text-text-muted">
                  Industry-recognized certificate &amp; mentorship
                </span>
              </div>
              <div className="flex flex-col gap-2 py-2 border-b border-surface-border">
                <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                  Daily Batch Timings (Choose Any Slot)
                </span>
                <div className="flex flex-col gap-1.5">
                  {courseTimings.map((t) => (
                    <div
                      key={t}
                      className="flex items-center gap-2 text-[12px] bg-surface-soft px-3 py-2 rounded-sm border border-surface-border"
                    >
                      <span className="w-2 h-2 rounded-full bg-status-success flex-shrink-0" />
                      <span className="font-semibold text-text-heading">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
              {[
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
            </motion.div>
          </div>
        </section>

        {/* Reviews */}
        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-16 border-t border-surface-border/70">
          <div className="max-w-[1280px] mx-auto flex flex-col gap-8">
            <Reveal>
              <h2 className="font-heading font-semibold text-2xl">Student Reviews</h2>
            </Reveal>
            <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {courseReviews.map((r, rIdx) => (
                <StaggerItem key={(r.name || "review") + rIdx}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="bg-white rounded-lg border border-surface-border shadow-card hover:shadow-soft p-6 flex flex-col gap-3.5 h-full"
                  >
                    <span className="text-status-gold text-[13px]">★★★★★</span>
                    <p className="text-sm text-text-body leading-relaxed flex-1">"{r.quote}"</p>
                    <span className="font-heading font-semibold text-sm text-text-heading pt-2 border-t border-surface-border/70">
                      {r.name}
                    </span>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
