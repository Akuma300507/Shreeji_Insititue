import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import AnimatedCounter from "../components/AnimatedCounter.jsx";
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
  const achievements = Array.isArray(about.achievements) && about.achievements.length > 0
    ? about.achievements
    : [
        ["Best Institute Award", "Regional Excellence in Education, 2024"],
        ["ISO Certified", "Quality-assured training standards"],
        ["15+ Years Experience", "Delivering educational excellence"],
        ["4.9/5 Rating", "Average student satisfaction score"],
      ];
  const campusHighlights = Array.isArray(about.campusHighlights) && about.campusHighlights.length > 0
    ? about.campusHighlights
    : [
        { label: "Computer Lab", image: images.campusHighlights?.["Computer Lab"] },
        { label: "Seminar Hall", image: images.campusHighlights?.["Seminar Hall"] },
        { label: "Library Corner", image: images.campusHighlights?.["Library Corner"] },
        { label: "Cafeteria", image: images.campusHighlights?.["Cafeteria"] },
      ];
  return (
    <PageTransition>
    <div>
      <Navbar />

      {/* Page hero */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-16 text-center flex flex-col items-center gap-3"
      >
        <span className="text-primary-lightred text-sm font-semibold tracking-wider">
          {about.hero?.badge || about.badge || "ABOUT SHREEJI INSTITUTE"}
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          {about.hero?.title || about.title || "Empowering Ambition Since 2010"}
        </h1>
        <p className="text-white/80">
          {about.hero?.subtitle ||
            about.subtitle ||
            "A story of relentless focus on quality education, mentorship, and student success."}
        </p>
      </motion.section>

      {/* Introduction */}
      <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-10 sm:gap-16">
          <Reveal className="flex-1 w-full" y={40}>
            <img
              src={intro.image || images.aboutIntro}
              alt="Shreeji Institute campus"
              className="w-full h-[250px] sm:h-[380px] lg:h-[440px] rounded-lg object-cover"
            />
          </Reveal>
          <Reveal className="flex-1 flex flex-col gap-4 sm:gap-5" delay={0.15}>
            <span className="text-primary-red text-xs sm:text-sm font-semibold tracking-wider">
              {intro.badge || "WHO WE ARE"}
            </span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
              {intro.heading || "Practical Education for Real-World Success"}
            </h2>
            <p className="text-text-body leading-relaxed">
              {intro.p1 ||
                "Founded in 2010, Shreeji Institute began with a simple belief: education should prepare students for real careers, not just exams."}
            </p>
            <p className="text-text-body leading-relaxed">
              {intro.p2 ||
                "Today, thousands of successful graduates pursue bright careers, carrying forward the practical, hands-on approach that defines a Shreeji education."}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Vision Mission Values */}
      <section className="px-4 sm:px-6 md:px-10 lg:px-20 pb-14 sm:pb-20 lg:pb-28">
        <Stagger className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7">
          <StaggerItem>
            <motion.div
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-primary-red text-white rounded-lg p-6 sm:p-9 flex flex-col gap-4 h-full"
            >
              <h3 className="font-heading font-semibold text-xl">Our Vision</h3>
              <p className="text-sm text-white/90 leading-relaxed">
                To be the region's most trusted institute for career-transforming education,
                recognized for producing industry-ready professionals.
              </p>
            </motion.div>
          </StaggerItem>
          <StaggerItem>
            <motion.div
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-surface-soft rounded-lg p-6 sm:p-9 flex flex-col gap-4 h-full"
            >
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
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-surface-soft rounded-lg p-6 sm:p-9 flex flex-col gap-4 h-full"
            >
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
      <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-8 sm:gap-12 lg:gap-16">
          <Reveal y={40} className="w-full lg:w-[480px] xl:w-[540px] flex-shrink-0">
            <div className="relative w-full rounded-2xl overflow-hidden shadow-elevated border border-surface-border bg-white p-2">
              <img
                src={director.image || images.directorPortrait}
                alt={director.name || "Director"}
                className="w-full h-[280px] sm:h-[420px] lg:h-[520px] rounded-xl object-cover"
              />
            </div>
          </Reveal>
          <Reveal className="flex flex-col gap-5 sm:gap-6 flex-1" delay={0.15}>
            <span className="text-primary-red font-heading font-bold text-5xl sm:text-6xl leading-none">
              “
            </span>
            <p className="font-heading font-semibold text-xl sm:text-2xl lg:text-[28px] leading-snug text-text-heading">
              {director.quote ||
                "Our mission has never been to just teach subjects — it's to build confident, capable professionals ready to lead in a fast-changing world."}
            </p>
            <div className="pt-2 border-t border-surface-border">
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
      <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
          <Reveal className="text-center flex flex-col gap-4">
            <span className="text-primary-red text-sm font-semibold tracking-wider">
              OUR JOURNEY
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl">
              Milestones Along the Way
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-2 md:grid-cols-5 gap-8 w-full">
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
                      transition={{ type: "spring", stiffness: 400, damping: 15, delay: i * 0.1 }}
                      className="w-3.5 h-3.5 rounded-full bg-primary-red flex-shrink-0"
                    />
                    {i < milestones.length - 1 && (
                      <div className="hidden md:block h-0.5 flex-1 bg-surface-border ml-1" />
                    )}
                  </div>
                  <div className="font-heading font-bold text-xl text-primary-red">{year}</div>
                  <div className="font-semibold text-[15px]">{title}</div>
                  <div className="text-[13px] text-text-muted leading-relaxed">{desc}</div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Faculty */}
      <section className="px-6 md:px-10 lg:px-20 pb-20 lg:pb-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
          <Reveal className="text-center flex flex-col gap-4">
            <span className="text-primary-red text-sm font-semibold tracking-wider">
              MEET OUR FACULTY
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl">
              Mentors Who've Been There
            </h2>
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
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-surface-soft rounded-lg p-7 flex flex-col items-center gap-1 text-center h-full"
                  >
                    <img
                      src={img || images.faculty?.[name] || `https://picsum.photos/seed/${name || i}/300/300`}
                      alt={name}
                      className="w-[88px] h-[88px] rounded-full object-cover mb-3.5"
                    />
                    <div className="font-heading font-semibold text-[17px]">{name}</div>
                    <div className="text-[13px] text-primary-red">{role}</div>
                    <div className="text-xs text-text-muted">{tag}</div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Achievements */}
      <section className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-20">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-16">
          <Reveal className="flex-1 flex flex-col gap-5">
            <span className="text-primary-lightred text-sm font-semibold tracking-wider">
              ACHIEVEMENTS & STUDENT SUCCESS
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl text-white">
              Recognized for Results, Not Just Promises
            </h2>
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
                    whileHover={{ scale: 1.03 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="bg-white/10 rounded-md p-5 flex flex-col gap-1.5 h-full"
                  >
                    <div className="font-heading font-semibold text-white">{title}</div>
                    <div className="text-[13px] text-white/70">{desc}</div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Campus Highlights */}
      <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10">
          <Reveal className="text-center flex flex-col gap-4">
            <span className="text-primary-red text-sm font-semibold tracking-wider">
              CAMPUS HIGHLIGHTS
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl">
              A Space Designed To Inspire
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-2 lg:grid-cols-4 gap-5 w-full">
            {campusHighlights.map((item, i) => {
              const label = typeof item === "string" ? item : (item.label || `Highlight ${i + 1}`);
              const img = (typeof item === "object" && item.image)
                ? item.image
                : (images.campusHighlights?.[label] || `https://picsum.photos/seed/highlight-${i}/500/400`);
              return (
                <StaggerItem
                  key={label + i}
                  className={`relative rounded-lg overflow-hidden flex items-end p-4 ${
                    i % 2 === 0 ? "h-[260px]" : "h-[200px]"
                  }`}
                >
                  <motion.img
                    src={img}
                    alt={label}
                    className="absolute inset-0 w-full h-full object-cover"
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <span className="relative bg-white/85 rounded-md px-3 py-1.5 text-primary-red text-[13px] font-medium shadow-sm">
                    {label}
                  </span>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* CTA */}
      <Reveal
        as="section"
        className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20 text-center flex flex-col items-center gap-7"
      >
        <h2 className="font-heading font-bold text-3xl lg:text-4xl">
          Ready to Begin Your Journey With Us?
        </h2>
        <Button as={Link} to="/register" variant="primary" size="lg">
          Register Online Today
        </Button>
      </Reveal>
    </div>
    </PageTransition>
  );
}
