import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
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

export default function CommerceClasses() {
  const latestResult = boardResultStats[boardResultStats.length - 1];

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
            COMMERCE CLASSES · 11th & 12th (GSEB)
          </span>
          <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
            Board Exam Success Starts Here
          </h1>
          <p className="text-white/80 max-w-xl">
            Focused, exam-oriented coaching in Accounts, Economics, OCM, and Statistics —
            built around the GSEB board syllabus.
          </p>
        </motion.section>

        {/* Result stat strip */}
        <section className="bg-primary-red px-6 md:px-10 lg:px-20 py-10">
          <div className="max-w-[1280px] mx-auto flex flex-wrap justify-around gap-8 text-center">
            <Reveal>
              <AnimatedCounter
                value={`${latestResult.passPercent}%`}
                className="font-heading font-bold text-4xl text-white block"
              />
              <div className="text-white/80 text-sm mt-1">Latest Board Pass Rate</div>
            </Reveal>
            <Reveal delay={0.1}>
              <AnimatedCounter
                value="15+"
                className="font-heading font-bold text-4xl text-white block"
              />
              <div className="text-white/80 text-sm mt-1">Years of Coaching</div>
            </Reveal>
            <Reveal delay={0.2}>
              <AnimatedCounter
                value="500+"
                className="font-heading font-bold text-4xl text-white block"
              />
              <div className="text-white/80 text-sm mt-1">Commerce Students Guided</div>
            </Reveal>
          </div>
        </section>

        {/* Batches */}
        <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
            <Reveal className="text-center flex flex-col gap-4">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                BATCHES
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl">
                Choose Your Batch
              </h2>
            </Reveal>

            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
              {commerceBatches.map((batch) => (
                <StaggerItem key={batch.id}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-surface-soft rounded-lg shadow-card hover:shadow-soft p-8 flex flex-col gap-5 h-full"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-primary-red text-xs font-semibold tracking-wide">
                          {batch.tagline.toUpperCase()}
                        </span>
                        <h3 className="font-heading font-bold text-2xl text-text-heading mt-1">
                          {batch.name}
                        </h3>
                      </div>
                      {batch.seats <= 10 && (
                        <span className="bg-primary-lightred text-primary-red text-[11px] font-semibold rounded-pill px-3 py-1.5 whitespace-nowrap">
                          🔥 {batch.seats} seats left
                        </span>
                      )}
                    </div>
                    <p className="text-text-body text-sm leading-relaxed">{batch.desc}</p>
                    <div className="flex flex-wrap gap-2">
                      {batch.subjects.map((s) => (
                        <span
                          key={s}
                          className="text-[12px] font-medium text-text-muted bg-white rounded-pill px-3 py-1.5 border border-surface-border"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-surface-border">
                      <div>
                        <div className="text-xs text-text-muted">Timing</div>
                        <div className="text-sm font-semibold text-text-heading">
                          {batch.timing}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-text-muted">Fees</div>
                        <div className="font-heading font-bold text-lg text-primary-red">
                          {batch.fees}
                        </div>
                      </div>
                    </div>
                    <Button
                      as={Link}
                      to={`/register/commerce?batch=${batch.id}`}
                      variant="primary"
                      className="w-full"
                    >
                      Enroll in {batch.name.split(" ")[0]}
                    </Button>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Toppers */}
        <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20 lg:py-28">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
            <Reveal className="text-center flex flex-col gap-4">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                BOARD TOPPERS
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl">
                Proud of Every Percentage Point
              </h2>
              <p className="text-text-muted text-sm max-w-lg mx-auto">
                Illustrative placeholder results shown below — real topper names, photos, and
                marks can replace these anytime.
              </p>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-3 gap-7 w-full">
              {toppers.map((t) => (
                <StaggerItem key={t.name}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-white rounded-lg shadow-card hover:shadow-soft p-7 flex flex-col items-center text-center gap-2 h-full"
                  >
                    <img
                      src={images.toppers[t.name]}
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
        <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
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
              {commerceSubjectFaculty.map((f) => (
                <StaggerItem key={f.name}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-surface-soft rounded-lg p-7 flex flex-col items-center text-center gap-1 h-full"
                  >
                    <img
                      src={images.commerceFaculty[f.name]}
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
        <section className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-20">
          <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-16">
            <Reveal className="flex-1 flex flex-col gap-5">
              <span className="text-primary-lightred text-sm font-semibold tracking-wider">
                WHAT'S INCLUDED
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl text-white">
                Everything Needed for Board Success
              </h2>
            </Reveal>
            <Stagger className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              {[
                ["Weekly Unit Tests", "Regular testing to track progress against the syllabus."],
                ["GSEB Paper Practice", "Previous years' board papers solved and reviewed in class."],
                ["Study Notes Included", "Comprehensive subject-wise notes and worksheets."],
                ["Mock Board Exams", "Full-length mock exams with rank lists before finals."],
              ].map(([title, desc]) => (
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

        <Footer />
      </div>
    </PageTransition>
  );
}
