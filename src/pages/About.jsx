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
import { images } from "../data/images.js";

const milestones = [
  ["2010", "Institute Founded", "Started with 2 courses and a vision for practical education."],
  ["2015", "Campus Expansion", "Opened our dedicated computer labs and expanded faculty."],
  ["2019", "5,000 Alumni", "Crossed 5,000 successfully placed graduates."],
  ["2023", "Digital Transformation", "Launched hybrid online-offline learning formats."],
  ["2026", "12,000+ Students", "Recognized as a leading regional training institute."],
];

const faculty = [
  ["Neha Kapoor", "Web Development Lead", "8+ yrs @ Infosys"],
  ["Amit Verma", "Data Science Head", "Ex-Data Scientist, TCS"],
  ["Sonal Desai", "Design Faculty", "Freelance UI/UX, 6+ yrs"],
  ["Rohit Nair", "Digital Marketing Lead", "Growth Marketer, 7+ yrs"],
];

const achievements = [
  ["Best Institute Award", "Regional Excellence in Education, 2024"],
  ["ISO Certified", "Quality-assured training standards"],
  ["500+ Hiring Partners", "Direct recruiter network"],
  ["4.9/5 Rating", "Average student satisfaction score"],
];

export default function About() {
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
          ABOUT SHREEJI INSTITUTE
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          Empowering Ambition Since 2010
        </h1>
        <p className="text-white/80">
          A story of relentless focus on quality education, mentorship, and student success.
        </p>
      </motion.section>

      {/* Introduction */}
      <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-16">
          <Reveal className="flex-1 w-full" y={40}>
            <img
              src={images.aboutIntro}
              alt="Shreeji Institute campus"
              className="w-full h-[380px] lg:h-[440px] rounded-lg object-cover"
            />
          </Reveal>
          <Reveal className="flex-1 flex flex-col gap-5" delay={0.15}>
            <span className="text-primary-red text-sm font-semibold tracking-wider">
              OUR STORY
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl">
              A Legacy of Practical, Career-First Education
            </h2>
            <p className="text-text-body leading-relaxed">
              Founded in 2010, Shreeji Institute began with a simple belief: education should
              prepare students for real careers, not just exams. Over 15 years, we've grown into
              a trusted name in technical and professional training — combining rigorous
              curriculum with mentorship from industry veterans.
            </p>
            <p className="text-text-body leading-relaxed">
              Today, thousands of alumni work across leading companies, carrying forward the
              practical, hands-on approach that defines a Shreeji education.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Vision Mission Values */}
      <section className="px-6 md:px-10 lg:px-20 pb-20 lg:pb-28">
        <Stagger className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-7">
          <StaggerItem>
            <motion.div
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-primary-red text-white rounded-lg p-9 flex flex-col gap-4 h-full"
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
              className="bg-surface-soft rounded-lg p-9 flex flex-col gap-4 h-full"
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
              className="bg-surface-soft rounded-lg p-9 flex flex-col gap-4 h-full"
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
      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-16">
          <Reveal y={40}>
            <img
              src={images.directorPortrait}
              alt="Mr. Kishor Shah, Director"
              className="w-[280px] h-[340px] rounded-lg object-cover flex-shrink-0"
            />
          </Reveal>
          <Reveal className="flex flex-col gap-5" delay={0.15}>
            <span className="text-primary-red font-heading font-bold text-5xl leading-none">
              "
            </span>
            <p className="font-heading font-semibold text-2xl lg:text-[26px] leading-snug text-text-heading">
              Our mission has never been to just teach subjects — it's to build confident,
              capable professionals ready to lead in a fast-changing world.
            </p>
            <div>
              <div className="font-semibold text-text-heading">Mr. Kishor Shah</div>
              <div className="text-sm text-text-muted">Founder & Director, Shreeji Institute</div>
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
            {milestones.map(([year, title, desc], i) => (
              <StaggerItem key={year} className="flex flex-col gap-3">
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
            ))}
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
            {faculty.map(([name, role, tag]) => (
              <StaggerItem key={name}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="bg-surface-soft rounded-lg p-7 flex flex-col items-center gap-1 text-center h-full"
                >
                  <img
                    src={images.faculty[name]}
                    alt={name}
                    className="w-[88px] h-[88px] rounded-full object-cover mb-3.5"
                  />
                  <div className="font-heading font-semibold text-[17px]">{name}</div>
                  <div className="text-[13px] text-primary-red">{role}</div>
                  <div className="text-xs text-text-muted">{tag}</div>
                </motion.div>
              </StaggerItem>
            ))}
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
              From regional awards to consistently high placement rates, our results speak for
              our teaching quality — and for the students who put in the work.
            </p>
          </Reveal>
          <Stagger className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
            {achievements.map(([title, desc]) => (
              <StaggerItem key={title}>
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="bg-white/10 rounded-md p-5 flex flex-col gap-1.5 h-full"
                >
                  <div className="font-heading font-semibold text-white">{title}</div>
                  <div className="text-[13px] text-white/70">{desc}</div>
                </motion.div>
              </StaggerItem>
            ))}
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
            {["Computer Lab", "Seminar Hall", "Library Corner", "Cafeteria"].map((label, i) => (
              <StaggerItem
                key={label}
                className={`relative rounded-lg overflow-hidden flex items-end p-4 ${
                  i % 2 === 0 ? "h-[260px]" : "h-[200px]"
                }`}
              >
                <motion.img
                  src={images.campusHighlights[label]}
                  alt={label}
                  className="absolute inset-0 w-full h-full object-cover"
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
                <span className="relative bg-white/85 rounded-md px-3 py-1.5 text-primary-red text-[13px] font-medium">
                  {label}
                </span>
              </StaggerItem>
            ))}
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
          Book a Meeting Today
        </Button>
      </Reveal>

      <Footer />
    </div>
    </PageTransition>
  );
}
