import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "./Button.jsx";
import { images } from "../data/images.js";

export default function CourseCard({ course }) {
  const courseSlug = course.slug || course.id;
  const imgSrc =
    course.image ||
    images.courses[course.slug] ||
    `https://picsum.photos/seed/${course.slug}/600/400`;

  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      className="group w-full max-w-[360px] rounded-lg border border-surface-border hover:border-primary-red/35 shadow-card hover:shadow-elevated bg-white overflow-hidden flex flex-col h-full transition-colors duration-300"
    >
      <div className="relative h-[196px] overflow-hidden bg-surface-soft">
        <img
          src={imgSrc}
          alt={course.name}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent opacity-80 group-hover:opacity-90 transition-opacity"
        />
        <span className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-white/95 backdrop-blur-sm rounded-pill px-2.5 py-1 text-xs font-semibold text-text-heading shadow-sm">
          <span className="text-status-gold">★</span> {course.rating}
        </span>
        <span className="absolute bottom-3 left-3.5 text-[11px] font-semibold text-white bg-black/45 backdrop-blur-md border border-white/15 rounded-pill px-3 py-1">
          {course.duration}
        </span>
      </div>

      <div className="p-6 flex flex-col gap-3.5 flex-1">
        <h3 className="font-heading font-semibold text-lg text-text-heading group-hover:text-primary-red transition-colors">
          {course.name}
        </h3>
        <p className="text-[13px] text-text-body leading-relaxed flex-1">
          {course.desc}
        </p>

        <div className="flex items-center justify-between pt-2 border-t border-surface-border/70">
          <span className="text-[11px] font-semibold text-primary-red bg-primary-lightred/80 rounded-pill px-3 py-1">
            Certificate Included
          </span>
          <Link
            to={`/courses/${courseSlug}`}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-text-heading hover:text-primary-red transition-colors"
          >
            <span>Learn More</span>
            <span className="transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>

        <Button
          as={Link}
          to={`/register/computer?course=${courseSlug}`}
          variant="primary"
          className="w-full mt-1"
        >
          Enroll Now
        </Button>
      </div>
    </motion.div>
  );
}
