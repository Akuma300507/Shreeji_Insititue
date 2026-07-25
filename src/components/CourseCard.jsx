import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "./Button.jsx";
import { images } from "../data/images.js";
import { seatsLeft, emiFor } from "../data/alumni.js";

export default function CourseCard({ course }) {
  const seats = seatsLeft[course.slug];
  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="w-full max-w-[330px] rounded-lg border border-surface-border shadow-card hover:shadow-soft bg-white overflow-hidden"
    >
      <div className="relative h-[180px] overflow-hidden">
        <motion.img
          src={images.courses[course.slug]}
          alt={course.name}
          className="absolute inset-0 w-full h-full object-cover"
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
        <span className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-white rounded-pill px-2.5 py-1.5 text-xs font-semibold text-text-heading">
          <span className="text-status-gold">★</span> {course.rating}
        </span>
        {seats && seats <= 8 && (
          <span className="absolute top-3.5 left-3.5 flex items-center gap-1 bg-primary-red text-white rounded-pill px-2.5 py-1.5 text-[11px] font-semibold">
            🔥 {seats} seats left
          </span>
        )}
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
          <span className="text-[11px] font-medium text-text-muted bg-surface-soft rounded-pill px-2.5 py-1">
            {course.mode}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-heading font-bold text-xl text-primary-red">
              {course.fees}
            </span>
            <span className="text-[11px] text-text-muted">or {emiFor(course.fees)} EMI</span>
          </div>
          <Link
            to={`/courses/${course.slug}`}
            className="text-[13px] font-semibold text-text-heading"
          >
            Learn More →
          </Link>
        </div>
        <Button as={Link} to={`/courses/${course.slug}`} variant="primary" className="w-full">
          Enroll Now
        </Button>
      </div>
    </motion.div>
  );
}
