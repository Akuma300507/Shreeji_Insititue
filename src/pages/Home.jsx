import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import AnimatedCounter from "../components/AnimatedCounter.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

export default function Home() {
  const { content } = useSiteContent();
  const home = content.home || {};
  const hero = home.hero || {};
  const whyItems = home.whyItems || [];
  const stats = home.stats || [];
  const testimonials = home.testimonials || [];
  const news = home.news || [];
  const [showAllNewsModal, setShowAllNewsModal] = useState(false);
  const [newsFilter, setNewsFilter] = useState("");

  const filteredAllNews = (news || []).filter(([tag, title, desc]) => {
    if (!newsFilter.trim()) return true;
    const q = newsFilter.toLowerCase();
    return (
      (tag && tag.toLowerCase().includes(q)) ||
      (title && title.toLowerCase().includes(q)) ||
      (desc && desc.toLowerCase().includes(q))
    );
  });
  return (
    <PageTransition>
    <div>
      <Navbar />

      {/* Hero */}
      <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-10 sm:py-16 lg:py-24 overflow-hidden">
        <div className="max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-8 sm:gap-12">
          <motion.div
            className="flex-1 flex flex-col gap-5 sm:gap-7 w-full"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
            }}
          >
            <motion.span
              variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="self-start bg-primary-lightred text-primary-red text-xs sm:text-[13px] font-semibold rounded-pill px-3.5 sm:px-4 py-1.5 sm:py-2"
            >
              {hero.badge || "★ Shaping Careers Since 2010"}
            </motion.span>
            <motion.h1
              variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="font-heading font-bold text-3xl sm:text-4xl lg:text-6xl leading-tight text-text-heading"
            >
              {hero.title || "Build Your Future With Skills That Matter"}
            </motion.h1>
            <motion.p
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-base sm:text-lg text-text-body leading-relaxed max-w-xl"
            >
              {hero.description ||
                "Shreeji Institute blends industry-driven curriculum, expert mentorship, and hands-on training to turn ambition into real, career-ready expertise."}
            </motion.p>
            <motion.div
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5 w-full"
            >
              <Button as={Link} to="/register/computer" variant="primary" size="md" className="w-full sm:w-auto">
                Register for Computer Courses
              </Button>
              <Button as={Link} to="/register/commerce" variant="secondary" size="md" className="w-full sm:w-auto">
                Register for Commerce Classes
              </Button>
            </motion.div>
            <motion.div
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap gap-6 sm:gap-8"
            >
              {(stats.length > 0 ? stats.slice(0, 3) : [["12,000+", "Students Trained"], ["15+", "Years of Excellence"], ["25+", "Expert Faculty"]]).map(
                ([num, label]) => (
                  <div key={label}>
                    <AnimatedCounter
                      value={num}
                      className="font-heading font-bold text-xl sm:text-2xl text-primary-red block"
                    />
                    <div className="text-xs sm:text-[13px] text-text-muted">{label}</div>
                  </div>
                )
              )}
            </motion.div>
          </motion.div>
          <motion.div
            className="flex-1 w-full"
            initial={{ opacity: 0, scale: 0.94, x: 30 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.img
              src={hero.bannerImage || images.heroBanner}
              alt="Students at Shreeji Institute"
              className="w-full h-[240px] sm:h-[360px] lg:h-[520px] rounded-lg object-cover shadow-elevated"
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-14">
          <Reveal className="text-center flex flex-col gap-3 sm:gap-4">
            <span className="text-primary-red text-xs sm:text-sm font-semibold tracking-wider">
              WHY CHOOSE US
            </span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
              Excellence Built Into Every Detail
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 w-full">
            {whyItems.map(([title, desc]) => (
              <StaggerItem key={title}>
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="bg-surface-soft rounded-lg shadow-card hover:shadow-soft p-6 sm:p-8 flex flex-col gap-3.5 h-full"
                >
                  <motion.div
                    whileHover={{ rotate: 8, scale: 1.08 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                    className="w-12 h-12 sm:w-13 sm:h-13 rounded-md bg-primary-red flex items-center justify-center"
                  >
                    <div className="w-5 h-5 rounded-full bg-white" />
                  </motion.div>
                  <h3 className="font-heading font-semibold text-lg">{title}</h3>
                  <p className="text-sm text-text-body leading-relaxed">{desc}</p>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Statistics */}
      <section className="bg-primary-darkred px-4 sm:px-6 md:px-10 lg:px-20 py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto grid grid-cols-2 sm:flex sm:flex-wrap justify-between gap-6 sm:gap-8">
          {stats.map(([num, label], i) => (
            <Reveal key={label} delay={i * 0.08} className="text-center">
              <AnimatedCounter
                value={num}
                className="font-heading font-bold text-3xl sm:text-4xl text-white block"
              />
              <div className="text-white/75 text-xs sm:text-[15px] mt-1.5">{label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-14">
          <Reveal className="text-center flex flex-col gap-3 sm:gap-4">
            <span className="text-primary-red text-xs sm:text-sm font-semibold tracking-wider">
              TESTIMONIALS
            </span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
              Stories From Our Students
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 w-full">
            {testimonials.map(([name, role, quote, img]) => (
              <StaggerItem key={name}>
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="bg-white rounded-lg shadow-card hover:shadow-soft p-6 sm:p-8 flex flex-col gap-4 sm:gap-5 h-full"
                >
                  <span className="text-status-gold text-sm">★★★★★</span>
                  <p className="text-[15px] text-text-body leading-relaxed">"{quote}"</p>
                  <div className="flex items-center gap-3 mt-auto">
                    <img
                      src={img || images.testimonials[name] || `https://picsum.photos/seed/${name}/200/200`}
                      alt={name}
                      className="w-11 h-11 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-heading font-semibold text-[15px] truncate">{name}</div>
                      <div className="text-[13px] text-text-muted truncate">{role}</div>
                    </div>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Latest Updates */}
      <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 lg:py-28">
        <div className="max-w-[1280px] mx-auto flex flex-col gap-10 sm:gap-14">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-3 sm:gap-4">
              <span className="text-primary-red text-xs sm:text-sm font-semibold tracking-wider">
                LATEST UPDATES
              </span>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                News & Announcements
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAllNewsModal(true)}
              className="text-primary-red hover:text-red-700 font-semibold text-sm sm:text-[15px] flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-primary-lightred/50 transition-colors cursor-pointer group shrink-0"
              title="View all announcements"
            >
              <span>View All</span>
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </button>
          </Reveal>
          <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {news.slice(0, 6).map(([tag, title, desc, img]) => (
              <StaggerItem key={title}>
                <motion.div
                  whileHover={{ y: -6 }}
                  onClick={() => setShowAllNewsModal(true)}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="rounded-lg border border-surface-border shadow-card hover:shadow-soft overflow-hidden bg-white h-full cursor-pointer"
                >
                  <div className="h-[180px] overflow-hidden">
                    <motion.img
                      src={img || images.news[title] || `https://picsum.photos/seed/${title}/500/400`}
                      alt={title}
                      className="w-full h-full object-cover"
                      whileHover={{ scale: 1.08 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <div className="p-6 flex flex-col gap-2.5">
                    <span className="self-start bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1.5">
                      {tag}
                    </span>
                    <h3 className="font-heading font-semibold text-lg leading-snug">{title}</h3>
                    <p className="text-sm text-text-body leading-relaxed">{desc}</p>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
          {news.length > 3 && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowAllNewsModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-soft hover:bg-primary-lightred/60 text-primary-red font-semibold text-sm transition-colors border border-surface-border"
              >
                <span>View All Announcements ({news.length})</span>
                <span>&rarr;</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Ready to Begin CTA Section */}
      <section className="bg-surface-soft px-6 md:px-10 lg:px-20 py-20 text-center border-t border-surface-border">
        <div className="max-w-3xl mx-auto flex flex-col items-center gap-6">
          <span className="text-primary-red text-sm font-semibold tracking-wider uppercase">
            START YOUR ADMISSION TODAY
          </span>
          <h2 className="font-heading font-bold text-3xl lg:text-4xl text-text-heading">
            Ready to Begin Your Educational Journey?
          </h2>
          <p className="text-sm text-text-body leading-relaxed">
            Apply online in minutes. Instant student portal access, verified seat allocation, and experienced mentors ready to guide your learning.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Button as={Link} to="/register/computer" variant="primary" size="lg">
              Register for Computer Courses
            </Button>
            <Button as={Link} to="/register/commerce" variant="secondary" size="lg">
              Register for Commerce Classes
            </Button>
            <Button as={Link} to="/contact" variant="outline" size="lg">
              Contact Admissions
            </Button>
          </div>
        </div>
      </section>

      {/* View All News & Announcements Modal */}
      <AnimatePresence>
        {showAllNewsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/60 backdrop-blur-sm"
            onClick={() => {
              setShowAllNewsModal(false);
              setNewsFilter("");
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white w-full max-w-4xl max-h-[88vh] rounded-xl shadow-2xl flex flex-col overflow-hidden border border-surface-border"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-surface-border flex items-center justify-between bg-surface-soft">
                <div>
                  <span className="text-primary-red text-xs font-semibold tracking-wider uppercase">
                    Notice Board
                  </span>
                  <h3 className="font-heading font-bold text-xl text-text-heading flex items-center gap-2">
                    All News & Announcements
                    <span className="text-xs bg-primary-lightred text-primary-red font-semibold px-2 py-0.5 rounded-full">
                      {news.length}
                    </span>
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAllNewsModal(false);
                    setNewsFilter("");
                  }}
                  className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-text-muted hover:text-text-heading border border-surface-border transition-colors text-lg font-bold"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              {/* Search Bar */}
              <div className="px-6 py-3 border-b border-surface-border bg-white flex items-center gap-2">
                <span className="text-text-muted text-sm">🔍</span>
                <input
                  type="text"
                  value={newsFilter}
                  onChange={(e) => setNewsFilter(e.target.value)}
                  placeholder="Search announcements by keyword, topic, or tag..."
                  className="w-full text-sm outline-none placeholder:text-text-muted/60"
                />
                {newsFilter && (
                  <button
                    type="button"
                    onClick={() => setNewsFilter("")}
                    className="text-xs text-text-muted hover:text-text-heading px-2 py-1"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Modal Body: Grid of All News */}
              <div className="p-6 overflow-y-auto flex-1 bg-surface-soft/30">
                {filteredAllNews.length === 0 ? (
                  <div className="text-center py-12 text-text-muted text-sm">
                    No announcements found matching "{newsFilter}".
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {filteredAllNews.map(([tag, title, desc, img], idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-surface-border shadow-card bg-white overflow-hidden flex flex-col h-full"
                      >
                        <div className="h-44 overflow-hidden bg-slate-100">
                          <img
                            src={img || images.news[title] || `https://picsum.photos/seed/${title}/500/400`}
                            alt={title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-5 flex flex-col gap-2 flex-1">
                          <span className="self-start bg-primary-lightred text-primary-red text-xs font-semibold rounded-pill px-3 py-1">
                            {tag}
                          </span>
                          <h4 className="font-heading font-semibold text-base text-text-heading leading-snug">
                            {title}
                          </h4>
                          <p className="text-xs text-text-body leading-relaxed flex-1">
                            {desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3 border-t border-surface-border bg-white flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowAllNewsModal(false);
                    setNewsFilter("");
                  }}
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
    </PageTransition>
  );
}
