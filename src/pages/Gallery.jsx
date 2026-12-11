import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageHero from "../components/PageHero.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function Gallery() {
  const { content } = useSiteContent();
  const gallery = content.gallery || {};
  const items = gallery.items || [];

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(items.map((it) => it.category).filter(Boolean)));
    return ["All", ...cats];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "All") return items;
    return items.filter((it) => it.category === selectedCategory);
  }, [items, selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((i) => (i + 1) % filteredItems.length);
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, filteredItems.length]);

  const resolveSrc = (item) =>
    item.image ||
    images.gallery[item.title] ||
    `https://picsum.photos/seed/${item.title}/500/600`;

  return (
    <PageTransition>
      <div>
        <Navbar />

        <PageHero
          badge={gallery.hero?.badge || "GALLERY"}
          title={gallery.hero?.title || "Moments From Campus Life"}
          subtitle="Explore workshops, festivals, awards ceremonies, and everyday learning at Shreeji Institute."
        />

        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-12 sm:py-16 bg-surface-soft/50 min-h-[60vh]">
          <div className="max-w-[1280px] mx-auto flex flex-col gap-8">
            {/* Animated Category Filter Tabs */}
            {categories.length > 1 && (
              <div className="flex items-center justify-center flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setLightboxIndex(null);
                      }}
                      className={`relative px-4 py-2 rounded-pill text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? "text-white"
                          : "text-text-body bg-white border border-surface-border hover:text-primary-red hover:border-primary-red/40"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="gallery-cat-pill"
                          className="absolute inset-0 rounded-pill bg-primary-red shadow-soft"
                          transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Masonry Grid */}
            <div className="columns-1 sm:columns-2 lg:columns-4 gap-5 [column-fill:_balance]">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, i) => {
                  const title = item.title || "";
                  const cat = item.category || "";
                  const h = item.heightClass || "h-64";
                  const imgSrc = resolveSrc(item);

                  return (
                    <motion.div
                      key={title + cat + i}
                      layout
                      initial={{ opacity: 0, y: 18, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.38, delay: i * 0.025, ease: [0.22, 1, 0.36, 1] }}
                      whileHover={{ y: -4 }}
                      className={`relative mb-5 break-inside-avoid rounded-lg overflow-hidden shadow-card hover:shadow-elevated border border-surface-border/70 group cursor-pointer ${h}`}
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(i)}
                        aria-label={`Open ${title} photo`}
                        className="absolute inset-0 w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-red"
                      >
                        <img
                          src={imgSrc}
                          alt={title}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent opacity-60 group-hover:opacity-90 transition-opacity duration-300"
                        />
                        <div className="absolute bottom-3 left-3 right-3 glass-surface border border-white/60 rounded-md px-3.5 py-2.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                          <div className="text-[10px] font-bold tracking-wider text-primary-red">
                            {cat.toUpperCase()}
                          </div>
                          <div className="text-sm font-semibold text-text-heading">{title}</div>
                        </div>
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Lightbox Modal */}
        <AnimatePresence>
          {lightboxIndex !== null && filteredItems[lightboxIndex] && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxIndex(null)}
              className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="relative bg-white rounded-lg overflow-hidden max-w-3xl w-full shadow-2xl border border-white/15"
              >
                <div className="relative h-[300px] sm:h-[460px] bg-black">
                  <img
                    src={resolveSrc(filteredItems[lightboxIndex])}
                    alt={filteredItems[lightboxIndex].title}
                    className="w-full h-full object-contain"
                  />
                  {filteredItems.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIndex(
                            (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
                          )
                        }
                        aria-label="Previous photo"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-text-heading font-bold shadow-lg flex items-center justify-center"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                        }
                        aria-label="Next photo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-text-heading font-bold shadow-lg flex items-center justify-center"
                      >
                        →
                      </button>
                    </>
                  )}
                </div>
                <div className="px-5 py-4 flex items-center justify-between gap-4 bg-white">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-primary-red">
                      {filteredItems[lightboxIndex].category}
                    </div>
                    <div className="font-heading font-semibold text-base text-text-heading">
                      {filteredItems[lightboxIndex].title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(null)}
                    className="px-4 py-1.5 rounded-pill border border-surface-border hover:bg-surface-soft text-xs font-semibold text-text-heading"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
