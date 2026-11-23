import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function Gallery() {
  const { content } = useSiteContent();
  const gallery = content.gallery || {};
  const items = gallery.items || [];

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
          {gallery.hero?.badge || "GALLERY"}
        </span>
        <h1 className="font-heading font-bold text-3xl lg:text-5xl text-white">
          {gallery.hero?.title || "Moments From Campus Life"}
        </h1>
      </motion.section>

      <section className="px-6 md:px-10 lg:px-20 py-16">
        <div className="max-w-[1280px] mx-auto columns-1 sm:columns-2 lg:columns-4 gap-5 [column-fill:_balance]">
          <AnimatePresence mode="popLayout">
            {items.map((item, i) => {
              const title = item.title || "";
              const cat = item.category || "";
              const h = item.heightClass || "h-64";
              const imgSrc =
                item.image ||
                images.gallery[title] ||
                `https://picsum.photos/seed/${title}/500/600`;

              return (
                <motion.div
                  key={title + i}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.4, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative mb-5 break-inside-avoid rounded-lg overflow-hidden shadow-card group cursor-pointer ${h}`}
                >
                  <motion.img
                    src={imgSrc}
                    alt={title}
                    className="absolute inset-0 w-full h-full object-cover"
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <div className="absolute bottom-3 left-3 right-3 bg-white/85 rounded-md px-3.5 py-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="text-[11px] font-semibold text-primary-red">
                      {cat.toUpperCase()}
                    </div>
                    <div className="text-sm font-medium text-text-heading">{title}</div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </section>
    </div>
    </PageTransition>
  );
}
