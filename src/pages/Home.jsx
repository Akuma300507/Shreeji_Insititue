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
import AlumniWall from "../components/AlumniWall.jsx";
import { images } from "../data/images.js";

const whyItems = [
  ["Industry-Expert Faculty", "Learn from mentors with real-world experience across top companies."],
  ["Hands-On Live Projects", "Apply concepts immediately through practical, project-based learning."],
  ["96% Placement Support", "Dedicated placement cell connecting you with hiring partners."],
  ["Flexible Learning Modes", "Choose online, offline, or hybrid batches that fit your schedule."],
];

const stats = [
  ["12,000+", "Students"],
  ["8+", "Courses"],
  ["96%", "Placements"],
  ["25+", "Faculty"],
];

const testimonials = [
  ["Priya Sharma", "Web Development Graduate", "The hands-on projects gave me a portfolio that landed me a job before I even finished the course."],
  ["Raj Patel", "Data Science Graduate", "Faculty support was outstanding — every doubt was cleared with patience and real examples."],
  ["Ananya Mehta", "Digital Marketing Graduate", "Shreeji's placement cell connected me directly with recruiters. I got placed within a month."],
];

const news = [
  ["New Batch", "Advanced React JS Batch Starting Aug 5", "Limited seats available for our accelerated React specialization track."],
  ["Event", "Annual Tech Symposium 2026 Announced", "Join industry leaders for a day of talks, workshops, and networking."],
  ["Achievement", "100% Placement in Data Science Cohort", "Our latest Data Science batch achieved a full placement record."],
];

export default function Home() {
  return (
    <PageTransition>
    <div>
      <Navbar />

      {/* Hero */}
      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-16 lg:py-24 overflow-hidden">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-12">
          <motion.div
            className="flex-1 flex flex-col gap-7"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
            }}
          >
            <motion.span
              variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="self-start bg-primary-lightred text-primary-red text-[13px] font-semibold rounded-pill px-4 py-2"
            >
              ★ Shaping Careers Since 2010
            </motion.span>
            <motion.h1
              variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="font-heading font-bold text-4xl lg:text-6xl leading-tight text-text-heading"
            >
              Build Your Future With Skills That Matter
            </motion.h1>
            <motion.p
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-lg text-text-body leading-relaxed max-w-xl"
            >
              Shreeji Institute blends industry-driven curriculum, expert mentorship, and
              hands-on training to turn ambition into real, placement-ready expertise.
            </motion.p>
            <motion.div
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap gap-4"
            >
              <Button as={Link} to="/courses" variant="primary" size="lg">
                Explore Courses
              </Button>
              <Button
                as={Link}
                to="/register"
                variant="outline"
                size="lg"
                className="!border-text-heading !text-text-heading"
              >
                Book Meeting
              </Button>
            </motion.div>
            <motion.div
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex gap-8"
            >
              {[["12,000+", "Students Trained"], ["96%", "Placement Rate"], ["25+", "Expert Faculty"]].map(
                ([num, label]) => (
                  <div key={label}>
                    <AnimatedCounter
                      value={num}
                      className="font-heading font-bold text-2xl text-primary-red block"
                    />
                    <div className="text-[13px] text-text-muted">{label}</div>
                  </div>
                )
              )}
            </motion.div>
          </motion.div>
          <motion.div
            className="flex-1 w-full"
            initial={{ opacity: 0, scale: 0.94, x: 30 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.img
              src={images.heroBanner}
              alt="Students at Shreeji Institute"
              className="w-full h-[420px] lg:h-[520px] rounded-lg object-cover shadow-elevated"
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
          <Reveal className="text-center flex flex-col gap-4">
            <span className="text-primary-red text-sm font-semibold tracking-wider">
              WHY CHOOSE US
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl">
              Excellence Built Into Every Detail
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 w-full">
            {whyItems.map(([title, desc]) => (
              <StaggerItem key={title}>
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="bg-surface-soft rounded-lg shadow-card hover:shadow-soft p-8 flex flex-col gap-3.5 h-full"
                >
                  <motion.div
                    whileHover={{ rotate: 8, scale: 1.08 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                    className="w-13 h-13 rounded-md bg-primary-red flex items-center justify-center"
                  >
                    <div className="w-5 h-5 rounded-full bg-white" />
                  </motion.div>
                  <h3 className="font-heading font-semibold text-lg">{title}</h3>
                  <p className="text-sm text-text-body leading-relaxed">{desc}</p>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Statistics */}
      <section className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-16">
        <div className="max-w-[1280px] mx-auto flex flex-wrap justify-between gap-8">
          {stats.map(([num, label], i) => (
            <Reveal key={label} delay={i * 0.08} className="text-center">
              <AnimatedCounter
                value={num}
                className="font-heading font-bold text-4xl text-white block"
              />
              <div className="text-white/75 text-[15px] mt-1.5">{label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
          <Reveal className="text-center flex flex-col gap-4">
            <span className="text-primary-red text-sm font-semibold tracking-wider">
              TESTIMONIALS
            </span>
            <h2 className="font-heading font-bold text-3xl lg:text-4xl">
              Stories From Our Students
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-7 w-full">
            {testimonials.map(([name, role, quote]) => (
              <StaggerItem key={name}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="bg-white rounded-lg shadow-card hover:shadow-soft p-8 flex flex-col gap-5 h-full"
                >
                  <span className="text-status-gold text-sm">★★★★★</span>
                  <p className="text-[15px] text-text-body leading-relaxed">"{quote}"</p>
                  <div className="flex items-center gap-3">
                    <img
                      src={images.testimonials[name]}
                      alt={name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                    <div>
                      <div className="font-heading font-semibold text-[15px]">{name}</div>
                      <div className="text-[13px] text-text-muted">{role}</div>
                    </div>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <AlumniWall />

      {/* Latest Updates */}
      <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col gap-14">
          <Reveal className="flex items-end justify-between">
            <div className="flex flex-col gap-4">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                LATEST UPDATES
              </span>
              <h2 className="font-heading font-bold text-3xl lg:text-4xl">
                News & Announcements
              </h2>
            </div>
            <span className="text-primary-red font-semibold text-[15px] hidden sm:block">
              View All →
            </span>
          </Reveal>
          <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {news.map(([tag, title, desc]) => (
              <StaggerItem key={title}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="rounded-lg border border-surface-border shadow-card hover:shadow-soft overflow-hidden bg-white h-full"
                >
                  <div className="h-[180px] overflow-hidden">
                    <motion.img
                      src={images.news[title]}
                      alt={title}
                      className="w-full h-full object-cover"
                      whileHover={{ scale: 1.08 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <div className="p-6 flex flex-col gap-2.5">
                    <span className="self-start bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1.5">
                      {tag}
                    </span>
                    <h3 className="font-heading font-semibold text-lg leading-snug">{title}</h3>
                    <p className="text-sm text-text-body leading-relaxed">{desc}</p>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <Footer />
    </div>
    </PageTransition>
  );
}
