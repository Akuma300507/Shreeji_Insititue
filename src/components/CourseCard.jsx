import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "./Button.jsx";
import { images } from "../data/images.js";

export default function CourseCard({ course }) {
  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="w-full max-w-[330px] rounded-lg border border-surface-border shadow-card hover:shadow-soft bg-white overflow-hidden"
    >
      <div className="relative h-[180px] overflow-hidden">
        <motion.img
          src={course.image || images.courses[course.slug] || `https://picsum.photos/seed/${course.slug}/600/400`}
          alt={course.name}
          className="absolute inset-0 w-full h-full object-cover"
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
        <span className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-white rounded-pill px-2.5 py-1.5 text-xs font-semibold text-text-heading">
          <span className="text-status-gold">★</span> {course.rating}
        </span>
      </div>
      <div className="p-5 flex flex-col gap-3">
        <h3 className="font-heading font-semibold text-lg text-text-heading">
          {course.name}
        </h3>
        <p className="text-[13px] text-text-body leading-relaxed">{course.desc}</p>
        <div className="flex gap-2">
          <span className="text-[11px] font-medium text-text-muted bg-surface-soft rounded-pill px-2.5 py-1">
            {course.duration}
          </span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[12px] font-semibold text-primary-red bg-primary-lightred rounded-pill px-3 py-1">
            Certificate Included
          </span>
          <Link
            to={`/courses/${course.slug || course.id}`}
            className="text-[13px] font-semibold text-text-heading hover:text-primary-red transition-colors"
          >
            Learn More →
          </Link>
        </div>
        <Button as={Link} to={`/register/computer?course=${course.slug || course.id}`} variant="primary" className="w-full">
          Enroll Now
        </Button>
      </div>
    </motion.div>
  );
}
