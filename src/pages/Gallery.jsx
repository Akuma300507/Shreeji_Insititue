import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Reveal from "../components/Reveal.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";

const categories = ["All", "Festivals", "Events", "Campus", "Workshops", "Awards"];

const items = [
  ["Independence Day", "Festivals", "h-64"],
  ["Republic Day", "Festivals", "h-80"],
  ["Diwali Celebrations", "Festivals", "h-56"],
  ["Navratri Night", "Festivals", "h-72"],
  ["Raksha Bandhan", "Festivals", "h-60"],
  ["Holi Colors", "Festivals", "h-76"],
  ["Annual Function", "Events", "h-72"],
  ["Tech Seminar", "Workshops", "h-60"],
  ["Coding Workshop", "Workshops", "h-80"],
  ["Classroom Session", "Campus", "h-64"],
  ["Computer Lab", "Campus", "h-56"],
  ["Cultural Event", "Events", "h-76"],
  ["Awards Ceremony", "Awards", "h-72"],
  ["Students Learning", "Campus", "h-60"],
  ["Campus View", "Campus", "h-80"],
];

export default function Gallery() {
  const [active, setActive] = useState("All");
  const filtered = active === "All" ? items : items.filter(([, cat]) => cat === active);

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
          GALLERY
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          Moments From Campus Life
        </h1>
      </motion.section>

      <section className="px-6 md:px-10 lg:px-20 py-10">
        <Reveal className="max-w-[1280px] mx-auto flex flex-wrap justify-center gap-3 mb-10">
          {categories.map((c) => (
            <motion.button
              key={c}
              onClick={() => setActive(c)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`rounded-pill px-5 py-2.5 text-sm font-medium transition-colors ${
                active === c
                  ? "bg-primary-red text-white"
                  : "bg-surface-soft text-text-body hover:bg-surface-border"
              }`}
            >
              {c}
            </motion.button>
          ))}
        </Reveal>

        <div className="max-w-[1280px] mx-auto columns-1 sm:columns-2 lg:columns-4 gap-5 [column-fill:_balance]">
          <AnimatePresence mode="popLayout">
            {filtered.map(([label, cat, h], i) => (
              <motion.div
                key={label}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                className={`relative mb-5 break-inside-avoid rounded-lg overflow-hidden shadow-card group cursor-pointer ${h}`}
              >
                <motion.img
                  src={images.gallery[label]}
                  alt={label}
                  className="absolute inset-0 w-full h-full object-cover"
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
                <div className="absolute bottom-3 left-3 right-3 bg-white/85 rounded-md px-3.5 py-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="text-[11px] font-semibold text-primary-red">
                    {cat.toUpperCase()}
                  </div>
                  <div className="text-sm font-medium text-text-heading">{label}</div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </section>

      <Footer />
    </div>
    </PageTransition>
  );
}
