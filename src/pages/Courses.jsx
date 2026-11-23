import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import CourseCard from "../components/CourseCard.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { courses as fallbackCourses } from "../data/courses.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function Courses() {
  const { content } = useSiteContent();
  const coursesSec = content.courses || {};
  const hero = coursesSec.hero || {};
  const courseList = coursesSec.list && coursesSec.list.length > 0 ? coursesSec.list : fallbackCourses;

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
          {hero.badge || "OUR COURSES"}
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          {hero.title || "Courses Built For Real Careers"}
        </h1>
        <p className="text-white/80">
          {hero.subtitle ||
            "Industry-aligned programs with mentorship, hands-on projects, and practical training built in."}
        </p>
      </motion.section>

      <section className="px-6 md:px-10 lg:px-20 py-16">
        <motion.div
          layout
          className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 justify-items-center"
        >
          <AnimatePresence mode="popLayout">
            {courseList.map((course, i) => (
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
    </div>
    </PageTransition>
  );
}
