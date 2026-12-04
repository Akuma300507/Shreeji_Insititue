import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import AnimatedCounter from "../components/AnimatedCounter.jsx";
import PageTransition from "../components/PageTransition.jsx";
import {
  commerceBatches,
  commerceSubjectFaculty,
  boardResultStats,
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
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-16 text-center flex flex-col items-center gap-3"
        >
          <span className="text-primary-lightred text-sm font-semibold tracking-wider">
            {hero.badge || "COMMERCE CLASSES · 11th & 12th (GSEB)"}
          </span>
          <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
            {hero.title || "Board Exam Success Starts Here"}
          </h1>
          <p className="text-white/80 max-w-xl">
            {hero.subtitle ||
              "Focused, exam-oriented coaching in Accounts, Economics, OCM, and Statistics — built around the GSEB board syllabus."}
          </p>
        </motion.section>

        {/* Result stat strip */}
        <section className="bg-primary-red px-4 sm:px-6 md:px-10 lg:px-20 py-8 sm:py-10">
          <div className="max-w-[1280px] mx-auto grid grid-cols-2 sm:flex sm:flex-wrap justify-around gap-5 sm:gap-8 text-center">
            {stats.map((st, i) => (
              <Reveal key={st.label || i} delay={i * 0.1}>
                <AnimatedCounter
                  value={st.value || "98%"}
                  className="font-heading font-bold text-4xl text-white block"
                />
                <div className="text-white/80 text-sm mt-1">{st.label}</div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Batches */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 sm:gap-4">
              <span className="text-primary-red text-xs sm:text-sm font-semibold tracking-wider">
                BATCHES
              </span>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Choose Your Batch
              </h2>
            </Reveal>

            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 w-full">
              {batches.map((batch) => {
                const subList = Array.isArray(batch.subjects)
                  ? batch.subjects
                  : (batch.subjectsText || "").split(",").map((s) => s.trim()).filter(Boolean);

                const timingsList = Array.isArray(batch.timings) && batch.timings.length > 0
                  ? batch.timings
                  : (batch.timingsText
                      ? batch.timingsText.split("\n").map((t) => t.trim()).filter(Boolean)
                      : (batch.timing
                          ? batch.timing.split("|").map((t) => t.trim()).filter(Boolean)
                          : [
                              "Morning: 7:00 AM – 9:00 AM",
                              "Afternoon: 12:00 PM – 2:00 PM",
                              "Evening: 5:00 PM – 7:00 PM",
                            ]));

                return (
                  <StaggerItem key={batch.id || batch.name}>
                    <motion.div
                      whileHover={{ y: -6 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="bg-surface-soft rounded-lg shadow-card hover:shadow-soft p-5 sm:p-8 flex flex-col gap-5 h-full"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-primary-red text-xs font-semibold tracking-wide">
                            {(batch.tagline || "").toUpperCase()}
                          </span>
                          <h3 className="font-heading font-bold text-2xl text-text-heading mt-1">
                            {batch.name}
                          </h3>
                        </div>
                      </div>
                      <p className="text-text-body text-sm leading-relaxed">{batch.desc}</p>
                      <div className="flex flex-wrap gap-2">
                        {subList.map((s) => (
                          <span
                            key={s}
                            className="text-[12px] font-medium text-text-muted bg-white rounded-pill px-3 py-1.5 border border-surface-border"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                      <div className="pt-3 border-t border-surface-border flex flex-col gap-2">
                        <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                          Daily Batch Timings (Choose Any Slot)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {timingsList.map((t) => (
                            <div
                              key={t}
                              className="bg-white border border-surface-border rounded-md px-2.5 py-2 text-center text-xs font-semibold text-text-heading shadow-xs flex items-center justify-center gap-1.5"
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
        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
            <Reveal className="text-center flex flex-col gap-4">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                BOARD TOPPERS
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl">
                Proud of Every Percentage Point
              </h2>
              <p className="text-text-muted text-sm max-w-lg mx-auto">
                Real student achievements and GSEB board results from Shreeji Commerce Classes.
              </p>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-3 gap-7 w-full">
              {toppersList.map((t) => (
                <StaggerItem key={t.name}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-white rounded-lg shadow-card hover:shadow-soft p-7 flex flex-col items-center text-center gap-2 h-full"
                  >
                    <img
                      src={t.image || images.toppers[t.name] || `https://picsum.photos/seed/${t.name}/300/300`}
                      alt={t.name}
                      className="w-20 h-20 rounded-full object-cover mb-2"
                    />
                    <span className="font-heading font-bold text-2xl text-primary-red">
                      {t.percentage}
                    </span>
                    <span className="font-semibold text-text-heading">{t.name}</span>
                    <span className="text-xs text-text-muted">{t.batch}</span>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Faculty */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
            <Reveal className="text-center flex flex-col gap-4">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                SUBJECT FACULTY
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl">
                Learn From Subject Specialists
              </h2>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-3 gap-7 w-full">
              {faculty.map((f) => (
                <StaggerItem key={f.name}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-surface-soft rounded-lg p-7 flex flex-col items-center text-center gap-1 h-full"
                  >
                    <img
                      src={f.image || images.commerceFaculty[f.name] || `https://picsum.photos/seed/${f.name}/300/300`}
                      alt={f.name}
                      className="w-[88px] h-[88px] rounded-full object-cover mb-3.5"
                    />
                    <div className="font-heading font-semibold text-[17px]">{f.name}</div>
                    <div className="text-[13px] text-primary-red">{f.subject}</div>
                    <div className="text-xs text-text-muted">{f.tag}</div>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* What's included */}
        <section className="bg-primary-darkred px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20">
          <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-10 lg:gap-16">
            <Reveal className="flex-1 flex flex-col gap-5">
              <span className="text-primary-lightred text-sm font-semibold tracking-wider">
                {whatsIncluded.badge || "WHAT'S INCLUDED"}
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl text-white">
                {whatsIncluded.title || "Everything Needed for Board Success"}
              </h2>
            </Reveal>
            <Stagger className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              {(whatsIncluded.items || []).map(([title, desc]) => (
                <StaggerItem key={title}>
                  <div className="bg-white/10 rounded-md p-5 flex flex-col gap-1.5 h-full">
                    <div className="font-heading font-semibold text-white">{title}</div>
                    <div className="text-[13px] text-white/70">{desc}</div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* CTA */}
        <Reveal
          as="section"
          className="px-6 md:px-10 lg:px-20 py-20 text-center flex flex-col items-center gap-7"
        >
          <h2 className="font-heading font-bold text-3xl lg:text-4xl">
            Ready to Start Your Board Prep?
          </h2>
          <Button as={Link} to="/register/commerce" variant="primary" size="lg">
            Register for Commerce Classes
          </Button>
        </Reveal>
      </div>
    </PageTransition>
  );
}
