import React from "react";
import { motion } from "framer-motion";
import Reveal from "./Reveal.jsx";
import { Stagger, StaggerItem } from "./Stagger.jsx";
import { alumni } from "../data/alumni.js";
import { images } from "../data/images.js";

export default function AlumniWall() {
  return (
    <section className="px-6 md:px-10 lg:px-20 py-20 lg:py-28 bg-surface-soft">
      <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-14">
        <Reveal className="text-center flex flex-col gap-4">
          <span className="text-primary-red text-sm font-semibold tracking-wider">
            PLACEMENT WALL
          </span>
          <h2 className="font-heading font-bold text-3xl lg:text-4xl">
            Where Our Alumni Work Today
          </h2>
          <p className="text-text-body max-w-xl">
            Real graduates, real companies — a small sample of the careers Shreeji Institute
            has helped launch.
          </p>
        </Reveal>

        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {alumni.map((a) => (
            <StaggerItem key={a.name}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="bg-white rounded-lg shadow-card hover:shadow-soft p-6 flex items-center gap-4 h-full"
              >
                <img
                  src={images.alumni[a.name]}
                  alt={a.name}
                  className="w-16 h-16 rounded-full object-cover flex-shrink-0"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-heading font-semibold text-[15px] text-text-heading">
                    {a.name}
                  </span>
                  <span className="text-[13px] text-primary-red font-medium">{a.role}</span>
                  <span className="text-[13px] text-text-muted">
                    {a.company} · {a.course}
                  </span>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
