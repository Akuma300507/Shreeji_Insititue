import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageHero from "../components/PageHero.jsx";
import Button from "../components/Button.jsx";
import Reveal, { TextReveal, ParallaxMedia } from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function About() {
  const { content } = useSiteContent();
  const about = content.about || {};
  const intro = about.intro || {};
  const director = about.director || {};
  const milestones = Array.isArray(about.milestones) ? about.milestones : [];
  const faculty = Array.isArray(about.faculty) ? about.faculty : [];
  const achievements =
    Array.isArray(about.achievements) && about.achievements.length > 0
      ? about.achievements
      : [
          ["Best Institute Award", "Regional Excellence in Education, 2024"],
          ["ISO Certified", "Quality-assured training standards"],
          ["15+ Years Experience", "Delivering educational excellence"],
          ["4.9/5 Rating", "Average student satisfaction score"],
        ];
  const campusHighlights =
    Array.isArray(about.campusHighlights) && about.campusHighlights.length > 0
      ? about.campusHighlights
      : [
          { label: "Computer Lab", image: images.campusHighlights?.["Computer Lab"] },
          { label: "Seminar Hall", image: images.campusHighlights?.["Seminar Hall"] },
          { label: "Library Corner", image: images.campusHighlights?.["Library Corner"] },
          { label: "Cafeteria", image: images.campusHighlights?.["Cafeteria"] },
        ];

  const [previewFacility, setPreviewFacility] = useState(null);

  return (
    <PageTransition>
      <div>
        <Navbar />

        {/* Page hero */}
        <PageHero
          badge={about.hero?.badge || about.badge || "ABOUT SHREEJI INSTITUTE"}
          title={about.hero?.title || about.title || "Empowering Ambition Since 2010"}
          subtitle={
            about.hero?.subtitle ||
            about.subtitle ||
            "A story of relentless focus on quality education, mentorship, and student success."
          }
        />

        {/* Introduction */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-10 sm:gap-16">
            <div className="flex-1 w-full">
              <div className="rounded-lg p-2 bg-surface-soft border border-surface-border shadow-elevated">
                <ParallaxMedia className="rounded-md" offset={26}>
                  <img
                    src={intro.image || images.aboutIntro}
                    alt="Shreeji Institute campus"
                    className="w-full h-[260px] sm:h-[380px] lg:h-[440px] rounded-md object-cover transition-transform duration-700 hover:scale-105"
                  />
                </ParallaxMedia>
              </div>
            </div>
            <Reveal className="flex-1 flex flex-col gap-4 sm:gap-5" delay={0.12}>
              <span className="self-start inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                {intro.badge || "WHO WE ARE"}
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                {intro.heading || "Practical Education for Real-World Success"}
              </TextReveal>
              <p className="text-text-body leading-relaxed text-[15px] sm:text-base">
                {intro.p1 ||
                  "Founded in 2010, Shreeji Institute began with a simple belief: education should prepare students for real careers, not just exams."}
              </p>
              <p className="text-text-body leading-relaxed text-[15px] sm:text-base">
                {intro.p2 ||
                  "Today, thousands of successful graduates pursue bright careers, carrying forward the practical, hands-on approach that defines a Shreeji education."}
              </p>
            </Reveal>
          </div>
        </section>

        {/* Vision Mission Values */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 pb-14 sm:pb-20 lg:pb-28 bg-white">
          <Stagger className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7">
            <StaggerItem>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                className="bg-gradient-to-br from-primary-red to-primary-darkred text-white rounded-lg p-7 sm:p-9 flex flex-col gap-4 h-full shadow-soft"
              >
                <span className="w-10 h-10 rounded-md bg-white/15 flex items-center justify-center text-lg">
                  🎯
                </span>
                <h3 className="font-heading font-semibold text-xl text-white">Our Vision</h3>
                <p className="text-sm text-white/90 leading-relaxed">
                  To be the region's most trusted institute for career-transforming education,
                  recognized for producing industry-ready professionals.
                </p>
              </motion.div>
            </StaggerItem>
            <StaggerItem>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                className="bg-surface-soft rounded-lg border border-surface-border shadow-card hover:shadow-soft p-7 sm:p-9 flex flex-col gap-4 h-full transition-shadow"
              >
                <span className="w-10 h-10 rounded-md bg-primary-lightred text-primary-red flex items-center justify-center text-lg">
                  🚀
                </span>
                <h3 className="font-heading font-semibold text-xl">Our Mission</h3>
                <p className="text-sm text-text-body leading-relaxed">
                  To deliver practical, mentor-led learning experiences that bridge the gap between
                  education and employability for every student.
                </p>
              </motion.div>
            </StaggerItem>
            <StaggerItem>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                className="bg-surface-soft rounded-lg border border-surface-border shadow-card hover:shadow-soft p-7 sm:p-9 flex flex-col gap-4 h-full transition-shadow"
              >
                <span className="w-10 h-10 rounded-md bg-primary-lightred text-primary-red flex items-center justify-center text-lg">
                  ⭐
                </span>
                <h3 className="font-heading font-semibold text-xl">Core Values</h3>
                <p className="text-sm text-text-body leading-relaxed">
                  Integrity, Excellence, Innovation, and Student-First thinking guide every decision
                  we make, every single day.
                </p>
              </motion.div>
            </StaggerItem>
          </Stagger>
        </section>

        {/* Director's message */}
        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-24 border-y border-surface-border/70">
          <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-8 sm:gap-12 lg:gap-16">
            <div className="w-full lg:w-[480px] xl:w-[540px] flex-shrink-0">
              <div className="relative w-full rounded-lg overflow-hidden shadow-elevated border border-surface-border bg-white p-2">
                <ParallaxMedia className="rounded-md" offset={22}>
                  <img
                    src={director.image || images.directorPortrait}
                    alt={director.name || "Director"}
                    className="w-full h-[280px] sm:h-[420px] lg:h-[520px] rounded-md object-cover transition-transform duration-700 hover:scale-105"
                  />
                </ParallaxMedia>
              </div>
            </div>
            <Reveal className="flex flex-col gap-5 sm:gap-6 flex-1" delay={0.12}>
              <span className="text-primary-red font-heading font-bold text-5xl sm:text-6xl leading-none select-none">
                “
              </span>
              <p className="font-heading font-semibold text-xl sm:text-2xl lg:text-[28px] leading-snug text-text-heading">
                {director.quote ||
                  "Our mission has never been to just teach subjects — it's to build confident, capable professionals ready to lead in a fast-changing world."}
              </p>
              <div className="pt-4 border-t border-surface-border">
                <div className="font-heading font-bold text-lg text-text-heading">
                  {director.name || "Mr. Rajesh Trivedi"}
                </div>
                <div className="text-sm font-medium text-primary-red">
                  {director.role || "Founder & Academic Director, Shreeji Institute"}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Timeline */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-24 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-12 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                OUR JOURNEY
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Milestones Along the Way
              </TextReveal>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6 sm:gap-7 w-full">
              {milestones.map((m, i) => {
                const year = Array.isArray(m) ? m[0] : m?.year || "";
                const title = Array.isArray(m) ? m[1] : m?.title || "";
                const desc = Array.isArray(m) ? m[2] : m?.desc || "";
                return (
                  <StaggerItem key={year || i} className="flex flex-col gap-3">
                    <div className="flex items-center">
                      <motion.div
                        initial={{ scale: 0 }}
                        whileInView={{ scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ type: "spring", stiffness: 360, damping: 16, delay: i * 0.08 }}
                        className="w-4 h-4 rounded-full bg-primary-red ring-4 ring-primary-lightred flex-shrink-0"
                      />
                      {i < milestones.length - 1 && (
                        <div className="hidden md:block h-0.5 flex-1 bg-gradient-to-r from-primary-red/50 to-surface-border ml-2" />
                      )}
                    </div>
                    <div className="bg-surface-soft/80 rounded-md border border-surface-border p-4 flex-1 hover:border-primary-red/30 hover:shadow-card transition-all">
                      <div className="font-heading font-bold text-xl text-primary-red">{year}</div>
                      <div className="font-semibold text-[15px] text-text-heading mt-1">{title}</div>
                      <div className="text-[13px] text-text-muted leading-relaxed mt-1.5">{desc}</div>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </section>

        {/* Faculty */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 pb-16 sm:pb-24 lg:pb-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-12 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                MEET OUR FACULTY
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Mentors Who've Been There
              </TextReveal>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
              {faculty.map((f, i) => {
                const name = Array.isArray(f) ? f[0] : f?.name || "";
                const role = Array.isArray(f) ? f[1] : f?.role || "";
                const tag = Array.isArray(f) ? f[2] : f?.tag || "";
                const img = Array.isArray(f) ? f[3] : f?.image || "";
                return (
                  <StaggerItem key={name || i}>
                    <motion.div
                      whileHover={{ y: -7 }}
                      transition={{ type: "spring", stiffness: 280, damping: 20 }}
                      className="group bg-surface-soft hover:bg-white rounded-lg border border-surface-border hover:border-primary-red/30 shadow-card hover:shadow-elevated p-7 flex flex-col items-center gap-1.5 text-center h-full transition-colors duration-300"
                    >
                      <div className="w-[94px] h-[94px] rounded-full overflow-hidden ring-4 ring-white shadow-card group-hover:ring-primary-lightred transition-all mb-3.5">
                        <img
                          src={img || images.faculty?.[name] || `https://picsum.photos/seed/${name || i}/300/300`}
                          alt={name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </div>
                      <div className="font-heading font-semibold text-[17px] text-text-heading group-hover:text-primary-red transition-colors">
                        {name}
                      </div>
                      <div className="text-[13px] font-medium text-primary-red">{role}</div>
                      <div className="text-xs text-text-muted bg-white px-3 py-1 rounded-pill border border-surface-border mt-2">
                        {tag}
                      </div>
                    </motion.div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </section>

        {/* Achievements */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#4D0408] via-primary-darkred to-[#2C0204] px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-20">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-35 pointer-events-none" />
          <div className="relative z-10 max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-10 lg:gap-16">
            <Reveal className="flex-1 flex flex-col gap-5">
              <span className="self-start inline-block bg-white/10 border border-white/15 text-primary-lightred text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                ACHIEVEMENTS &amp; STUDENT SUCCESS
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-white">
                Recognized for Results, Not Just Promises
              </TextReveal>
              <p className="text-white/80 leading-relaxed">
                From regional awards to consistently high academic results, our track record speaks for
                our teaching quality — and for the students who put in the work.
              </p>
            </Reveal>
            <Stagger className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              {achievements.map((item, i) => {
                const title = Array.isArray(item) ? item[0] : item?.title || "";
                const desc = Array.isArray(item) ? item[1] : item?.desc || "";
                return (
                  <StaggerItem key={title || i}>
                    <motion.div
                      whileHover={{ y: -4, scale: 1.02 }}
                      transition={{ type: "spring", stiffness: 300, damping: 18 }}
                      className="bg-white/10 backdrop-blur-md border border-white/15 rounded-md p-6 flex flex-col gap-2 h-full shadow-card hover:bg-white/15 transition-colors"
                    >
                      <div className="font-heading font-semibold text-white text-base">{title}</div>
                      <div className="text-[13px] text-white/75 leading-relaxed">{desc}</div>
                    </motion.div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </section>

        {/* Campus Highlights / Facilities */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-24 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-12">
            <Reveal className="text-center flex flex-col gap-3 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                CAMPUS HIGHLIGHTS &amp; FACILITIES
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                A Space Designed To Inspire
              </TextReveal>
            </Reveal>
            <Stagger className="grid grid-cols-2 lg:grid-cols-4 gap-5 w-full items-end">
              {campusHighlights.map((item, i) => {
                const label = typeof item === "string" ? item : item.label || `Highlight ${i + 1}`;
                const img =
                  typeof item === "object" && item.image
                    ? item.image
                    : images.campusHighlights?.[label] ||
                      `https://picsum.photos/seed/highlight-${i}/500/400`;
                return (
                  <StaggerItem
                    key={label + i}
                    className={`group relative rounded-lg overflow-hidden flex items-end p-4 shadow-card hover:shadow-elevated cursor-pointer ${
                      i % 2 === 0 ? "h-[240px] sm:h-[280px]" : "h-[200px] sm:h-[230px]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewFacility({ label, img })}
                      className="absolute inset-0 w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-red"
                      aria-label={`View ${label}`}
                    >
                      <img
                        src={img}
                        alt={label}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
                      />
                      <span className="relative z-10 m-4 inline-flex items-center gap-2 glass-surface rounded-md px-3.5 py-1.5 text-primary-red text-[13px] font-semibold shadow-sm border border-white/60">
                        {label}
                      </span>
                    </button>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </section>

        {/* CTA */}
        <Reveal
          as="section"
          className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20 text-center flex flex-col items-center gap-7 border-t border-surface-border"
        >
          <TextReveal as="h2" className="font-heading font-bold text-3xl lg:text-4xl">
            Ready to Begin Your Journey With Us?
          </TextReveal>
          <Button as={Link} to="/register" variant="primary" size="lg">
            Register Online Today
          </Button>
        </Reveal>

        {/* Facility Lightbox Preview */}
        <AnimatePresence>
          {previewFacility && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewFacility(null)}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-lg overflow-hidden max-w-2xl w-full shadow-2xl border border-surface-border"
              >
                <div className="relative h-[320px] sm:h-[420px]">
                  <img
                    src={previewFacility.img}
                    alt={previewFacility.label}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-5 py-4 flex items-center justify-between bg-white">
                  <span className="font-heading font-semibold text-base text-text-heading">
                    {previewFacility.label}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewFacility(null)}
                  >
                    Close
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
