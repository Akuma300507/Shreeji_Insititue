import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageHero from "../components/PageHero.jsx";
import Button from "../components/Button.jsx";
import Reveal, { TextReveal } from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import AnimatedCounter from "../components/AnimatedCounter.jsx";
import PageTransition from "../components/PageTransition.jsx";
import {
  commerceBatches,
  commerceSubjectFaculty,
  toppers,
} from "../data/commerce.js";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function CommerceClasses() {
  const { content } = useSiteContent();
  const comm = content.commerce || {};
  const hero = comm.hero || {};
  const stats = comm.stats || [
    { value: "98%", label: "Latest Board Pass Rate" },
    { value: "15+", label: "Years of Coaching" },
    { value: "500+", label: "Commerce Students Guided" },
  ];
  const batches = comm.batches && comm.batches.length > 0 ? comm.batches : commerceBatches;
  const faculty = comm.faculty && comm.faculty.length > 0 ? comm.faculty : commerceSubjectFaculty;
  const toppersList = comm.toppers && comm.toppers.length > 0 ? comm.toppers : toppers;
  const whatsIncluded = comm.whatsIncluded || {
    badge: "WHAT'S INCLUDED",
    title: "Everything Needed for Board Success",
    items: [
      ["Weekly Unit Tests", "Regular testing to track progress against the syllabus."],
      ["GSEB Paper Practice", "Previous years' board papers solved and reviewed in class."],
      ["Study Notes Included", "Comprehensive subject-wise notes and worksheets."],
      ["Mock Board Exams", "Full-length mock exams with rank lists before finals."],
    ],
  };

  return (
    <PageTransition>
      <div>
        <Navbar />

        {/* Hero */}
        <PageHero
          badge={hero.badge || "COMMERCE CLASSES · 11th & 12th (GSEB)"}
          title={hero.title || "Board Exam Success Starts Here"}
          subtitle={
            hero.subtitle ||
            "Focused, exam-oriented coaching in Accounts, Economics, OCM, and Statistics — built around the GSEB board syllabus."
          }
        />

        {/* Result stat strip */}
        <section className="relative overflow-hidden bg-gradient-to-r from-primary-red via-[#C21620] to-primary-darkred px-4 sm:px-6 md:px-10 lg:px-20 py-9 sm:py-12">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-35 pointer-events-none" />
          <div className="relative z-10 max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-7 text-center">
            {stats.map((st, i) => (
              <Reveal
                key={st.label || i}
                delay={i * 0.08}
                className="rounded-lg bg-white/10 backdrop-blur-md border border-white/15 px-5 py-5"
              >
                <AnimatedCounter
                  value={st.value || "98%"}
                  className="font-heading font-bold text-3xl sm:text-4xl text-white block"
                />
                <div className="text-white/85 text-xs sm:text-sm mt-1.5 font-medium">{st.label}</div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Batches */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 sm:gap-4 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                BATCHES
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Choose Your Batch
              </TextReveal>
            </Reveal>

            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 w-full">
              {batches.map((batch) => {
                const subList = Array.isArray(batch.subjects)
                  ? batch.subjects
                  : (batch.subjectsText || "")
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean);

                const timingsList =
                  Array.isArray(batch.timings) && batch.timings.length > 0
                    ? batch.timings
                    : batch.timingsText
                    ? batch.timingsText
                        .split("\n")
                        .map((t) => t.trim())
                        .filter(Boolean)
                    : batch.timing
                    ? batch.timing
                        .split("|")
                        .map((t) => t.trim())
                        .filter(Boolean)
                    : [
                        "Morning: 7:00 AM – 9:00 AM",
                        "Afternoon: 12:00 PM – 2:00 PM",
                        "Evening: 5:00 PM – 7:00 PM",
                      ];

                return (
                  <StaggerItem key={batch.id || batch.name}>
                    <motion.div
                      whileHover={{ y: -7 }}
                      transition={{ type: "spring", stiffness: 280, damping: 20 }}
                      className="group bg-surface-soft/80 hover:bg-white rounded-lg border border-surface-border hover:border-primary-red/30 shadow-card hover:shadow-elevated p-6 sm:p-8 flex flex-col gap-5 h-full transition-colors duration-300"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-primary-red text-xs font-semibold tracking-wide uppercase">
                            {batch.tagline || ""}
                          </span>
                          <h3 className="font-heading font-bold text-2xl text-text-heading mt-1 group-hover:text-primary-red transition-colors">
                            {batch.name}
                          </h3>
                        </div>
                      </div>
                      <p className="text-text-body text-sm leading-relaxed">{batch.desc}</p>
                      <div className="flex flex-wrap gap-2">
                        {subList.map((s) => (
                          <span
                            key={s}
                            className="text-[12px] font-medium text-text-heading bg-white rounded-pill px-3 py-1.5 border border-surface-border"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                      <div className="pt-3 border-t border-surface-border flex flex-col gap-2 mt-auto">
                        <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                          Daily Batch Timings (Choose Any Slot)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {timingsList.map((t) => (
                            <div
                              key={t}
                              className="bg-white border border-surface-border rounded-sm px-2.5 py-2 text-center text-xs font-semibold text-text-heading shadow-2xs flex items-center justify-center gap-1.5"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-status-success flex-shrink-0" />
                              <span>{t}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <Button
                        as={Link}
                        to={`/register/commerce?batch=${batch.id || "12th-commerce"}`}
                        variant="primary"
                        className="w-full"
                      >
                        Enroll in {(batch.name || "Commerce").split(" ")[0]}
                      </Button>
                    </motion.div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </section>

        {/* Toppers */}
        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28 border-y border-surface-border/70">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-12 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                BOARD TOPPERS
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Proud of Every Percentage Point
              </TextReveal>
              <p className="text-text-muted text-sm max-w-lg mx-auto">
                Real student achievements and GSEB board results from Shreeji Commerce Classes.
              </p>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-3 gap-7 w-full">
              {toppersList.map((t, idx) => (
                <StaggerItem key={t.name + idx}>
                  <motion.div
                    whileHover={{ y: -7 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="group relative bg-white rounded-lg border border-surface-border hover:border-status-gold/60 shadow-card hover:shadow-elevated p-7 flex flex-col items-center text-center gap-2.5 h-full transition-colors duration-300"
                  >
                    <div className="relative w-24 h-24 rounded-full overflow-hidden ring-4 ring-amber-100 group-hover:ring-status-gold/60 transition-all mb-2">
                      <img
                        src={t.image || images.toppers[t.name] || `https://picsum.photos/seed/${t.name}/300/300`}
                        alt={t.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <span className="inline-block bg-primary-lightred text-primary-red font-heading font-bold text-xl px-4 py-1 rounded-pill">
                      {t.percentage}
                    </span>
                    <span className="font-heading font-semibold text-base text-text-heading mt-1">
                      {t.name}
                    </span>
                    <span className="text-xs text-text-muted">{t.batch}</span>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Faculty */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-12 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                SUBJECT FACULTY
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Learn From Subject Specialists
              </TextReveal>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-3 gap-7 w-full">
              {faculty.map((f) => (
                <StaggerItem key={f.name}>
                  <motion.div
                    whileHover={{ y: -7 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="group bg-surface-soft hover:bg-white rounded-lg border border-surface-border hover:border-primary-red/30 shadow-card hover:shadow-elevated p-7 flex flex-col items-center text-center gap-1.5 h-full transition-colors duration-300"
                  >
                    <div className="w-[92px] h-[92px] rounded-full overflow-hidden ring-4 ring-white shadow-card group-hover:ring-primary-lightred transition-all mb-3.5">
                      <img
                        src={f.image || images.commerceFaculty[f.name] || `https://picsum.photos/seed/${f.name}/300/300`}
                        alt={f.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <div className="font-heading font-semibold text-[17px] text-text-heading group-hover:text-primary-red transition-colors">
                      {f.name}
                    </div>
                    <div className="text-[13px] font-medium text-primary-red">{f.subject}</div>
                    <div className="text-xs text-text-muted bg-white px-3 py-1 rounded-pill border border-surface-border mt-2">
                      {f.tag}
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* What's included */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#4D0408] via-primary-darkred to-[#2C0204] px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-20">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-35 pointer-events-none" />
          <div className="relative z-10 max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-10 lg:gap-16">
            <Reveal className="flex-1 flex flex-col gap-5">
              <span className="self-start inline-block bg-white/10 border border-white/15 text-primary-lightred text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                {whatsIncluded.badge || "WHAT'S INCLUDED"}
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-white">
                {whatsIncluded.title || "Everything Needed for Board Success"}
              </TextReveal>
            </Reveal>
            <Stagger className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              {(whatsIncluded.items || []).map(([title, desc]) => (
                <StaggerItem key={title}>
                  <motion.div
                    whileHover={{ y: -4, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="bg-white/10 backdrop-blur-md border border-white/15 rounded-md p-6 flex flex-col gap-2 h-full shadow-card hover:bg-white/15 transition-colors"
                  >
                    <div className="font-heading font-semibold text-white">{title}</div>
                    <div className="text-[13px] text-white/75 leading-relaxed">{desc}</div>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* CTA */}
        <Reveal
          as="section"
          className="px-6 md:px-10 lg:px-20 py-20 text-center flex flex-col items-center gap-7 bg-white"
        >
          <TextReveal as="h2" className="font-heading font-bold text-3xl lg:text-4xl">
            Ready to Start Your Board Prep?
          </TextReveal>
          <Button as={Link} to="/register/commerce" variant="primary" size="lg">
            Register for Commerce Classes
          </Button>
        </Reveal>
      </div>
    </PageTransition>
  );
}
