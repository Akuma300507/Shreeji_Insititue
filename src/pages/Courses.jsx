import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageHero from "../components/PageHero.jsx";
import CourseCard from "../components/CourseCard.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { courses as fallbackCourses } from "../data/courses.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function Courses() {
  const { content } = useSiteContent();
  const coursesSec = content.courses || {};
  const hero = coursesSec.hero || {};
  const courseList =
    coursesSec.list && coursesSec.list.length > 0 ? coursesSec.list : fallbackCourses;

  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return courseList;
    const q = query.toLowerCase();
    return courseList.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.desc || "").toLowerCase().includes(q) ||
        (c.tagline || "").toLowerCase().includes(q)
    );
  }, [courseList, query]);

  return (
    <PageTransition>
      <div>
        <Navbar />

        <PageHero
          badge={hero.badge || "OUR COURSES"}
          title={hero.title || "Courses Built For Real Careers"}
          subtitle={
            hero.subtitle ||
            "Industry-aligned programs with mentorship, hands-on projects, and practical training built in."
          }
        >
          <div className="mt-4 w-full max-w-md relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search computer courses (e.g. React, Python, Tally)..."
              aria-label="Search computer courses"
              className="w-full rounded-pill bg-white/95 backdrop-blur-md text-text-heading placeholder:text-text-muted px-5 py-3 pr-10 text-sm shadow-elevated focus:outline-none focus:ring-2 focus:ring-status-gold"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-text-muted hover:text-primary-red"
              >
                ✕
              </button>
            )}
          </div>
        </PageHero>

        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 bg-surface-soft/50">
          <div className="max-w-[1280px] mx-auto">
            {filtered.length === 0 ? (
              <Reveal className="bg-white rounded-lg border border-surface-border shadow-card p-12 text-center flex flex-col items-center gap-4">
                <p className="text-text-body text-base">
                  No courses matched "{query}".
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => setQuery("")}>
                  Show All Courses
                </Button>
              </Reveal>
            ) : (
              <motion.div
                layout
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 justify-items-center"
              >
                <AnimatePresence mode="popLayout">
                  {filtered.map((course, i) => (
                    <motion.div
                      key={course.slug}
                      layout
                      initial={{ opacity: 0, y: 24, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.4, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full flex justify-center"
                    >
                      <CourseCard course={course} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </section>

        <Reveal
          as="section"
          className="bg-white border-t border-surface-border px-6 md:px-10 lg:px-20 py-16 text-center flex flex-col items-center gap-5"
        >
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-text-heading">
            Need Help Choosing the Right Computer Course?
          </h2>
          <p className="text-sm text-text-muted max-w-xl">
            Speak with our academic counselors or register directly to reserve your preferred lab batch timing.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button as={Link} to="/register/computer" variant="primary" size="md">
              Register for Computer Courses
            </Button>
            <Button as={Link} to="/contact" variant="secondary" size="md">
              Talk to Counselor
            </Button>
          </div>
        </Reveal>
      </div>
    </PageTransition>
  );
}
