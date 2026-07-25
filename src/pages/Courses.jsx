import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import CourseCard from "../components/CourseCard.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { courses } from "../data/courses.js";

const filters = ["All Courses", "Development", "Design", "Data & Programming", "Marketing"];

export default function Courses() {
  const [active, setActive] = useState("All Courses");

  return (
    <PageTransition>
    <div>
      <Navbar />

      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="bg-primary-darkred px-6 md:px-10 lg:px-20 py-16 text-center flex flex-col items-center gap-3"
      >
        <span className="text-primary-lightred text-sm font-semibold tracking-wider">
          OUR COURSES
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          Courses Built For Real Careers
        </h1>
        <p className="text-white/80">
          Industry-aligned programs with mentorship, projects, and placement support built in.
        </p>
      </motion.section>

      <section className="px-6 md:px-10 lg:px-20 py-12">
        <Reveal className="max-w-[1280px] mx-auto flex flex-wrap justify-center gap-3 mb-10">
          {filters.map((f) => (
            <motion.button
              key={f}
              onClick={() => setActive(f)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`rounded-pill px-5 py-2.5 text-sm font-medium transition-colors ${
                active === f
                  ? "bg-primary-red text-white"
                  : "bg-surface-soft text-text-body hover:bg-surface-border"
              }`}
            >
              {f}
            </motion.button>
          ))}
        </Reveal>

        <motion.div
          layout
          className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 justify-items-center"
        >
          <AnimatePresence mode="popLayout">
            {courses.map((course, i) => (
              <motion.div
                key={course.slug}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              >
                <CourseCard course={course} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      <Footer />
    </div>
    </PageTransition>
  );
}
