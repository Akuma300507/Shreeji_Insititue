import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import Reveal, { TextReveal } from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import AnimatedCounter from "../components/AnimatedCounter.jsx";
import PageTransition from "../components/PageTransition.jsx";
import { images } from "../data/images.js";
import { useSiteContent } from "../services/siteContentService.js";

const whyIcons = [
  // Faculty / Mentor
  <svg key="fac" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422A12.083 12.083 0 0121 17.5c0 .59-.12 1.15-.34 1.66C18.37 20.36 15.32 21 12 21s-6.37-.64-8.66-1.84A4.02 4.02 0 013 17.5c0-2.66.98-5.09 2.84-6.922L12 14z" />
  </svg>,
  // Live Projects / Laptop
  <svg key="proj" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6 text-white">
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path strokeLinecap="round" d="M2 20h20" />
  </svg>,
  // Practical Skills / Spark
  <svg key="skill" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>,
  // Offline Classroom / Campus
  <svg key="lab" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>,
];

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

  const reduce = useReducedMotion();
  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(heroScroll, [0, 1], reduce ? [0, 0] : [0, 48]);
  const heroTextY = useTransform(heroScroll, [0, 1], reduce ? [0, 0] : [0, 22]);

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
        <section
          ref={heroRef}
          className="relative bg-gradient-to-b from-surface-soft via-[#FAF8F7] to-white px-4 sm:px-6 md:px-10 lg:px-20 py-12 sm:py-16 lg:py-24 overflow-hidden border-b border-surface-border/60"
        >
          {/* Ambient background dot pattern & floating glows */}
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-55 pointer-events-none" />
          <motion.div
            aria-hidden="true"
            animate={reduce ? undefined : { y: [0, -18, 0], x: [0, 12, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-primary-red/10 blur-3xl pointer-events-none"
          />
          <motion.div
            aria-hidden="true"
            animate={reduce ? undefined : { y: [0, 20, 0], x: [0, -14, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-24 right-0 w-[26rem] h-[26rem] rounded-full bg-status-gold/12 blur-3xl pointer-events-none"
          />

          <div className="relative z-10 max-w-[1280px] mx-auto flex flex-col lg:flex-row items-center gap-10 sm:gap-12">
            <motion.div
              style={{ y: heroTextY }}
              className="flex-1 flex flex-col gap-5 sm:gap-7 w-full"
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.1, delayChildren: 0.06 } },
              }}
            >
              <motion.span
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="self-start inline-flex items-center gap-2 bg-white/90 border border-primary-red/20 shadow-2xs text-primary-red text-xs sm:text-[13px] font-semibold rounded-pill px-4 py-1.5"
              >
                <span className="w-2 h-2 rounded-full bg-primary-red animate-pulse" />
                <span>{hero.badge || "★ Shaping Careers Since 2010"}</span>
              </motion.span>

              <TextReveal
                as="h1"
                immediate
                delay={0.12}
                className="font-heading font-bold text-3xl sm:text-4xl lg:text-[56px] leading-[1.12] tracking-tight text-text-heading"
              >
                {hero.title || "Build Your Future With Skills That Matter"}
              </TextReveal>

              <motion.p
                variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="text-base sm:text-lg text-text-body leading-relaxed max-w-xl"
              >
                {hero.description ||
                  "Shreeji Institute blends industry-driven curriculum, expert mentorship, and hands-on training to turn ambition into real, career-ready expertise."}
              </motion.p>

              <motion.div
                variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 w-full pt-1"
              >
                <Button as={Link} to="/register/computer" variant="primary" size="md" className="w-full sm:w-auto">
                  Register for Computer Courses
                </Button>
                <Button as={Link} to="/register/commerce" variant="secondary" size="md" className="w-full sm:w-auto">
                  Register for Commerce Classes
                </Button>
              </motion.div>

              <motion.div
                variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-3 gap-3 sm:gap-4 pt-2 max-w-lg"
              >
                {(stats.length > 0
                  ? stats.slice(0, 3)
                  : [
                      ["12,000+", "Students Trained"],
                      ["15+", "Years of Excellence"],
                      ["25+", "Expert Faculty"],
                    ]
                ).map(([num, label]) => (
                  <div
                    key={label}
                    className="rounded-md bg-white/85 backdrop-blur-md border border-surface-border/80 shadow-card px-3.5 py-3"
                  >
                    <AnimatedCounter
                      value={num}
                      className="font-heading font-bold text-lg sm:text-2xl text-primary-red block"
                    />
                    <div className="text-[11px] sm:text-xs text-text-muted mt-0.5 leading-snug">
                      {label}
                    </div>
                  </div>
                ))}
              </motion.div>
            </motion.div>

            {/* Parallax Hero Image Frame */}
            <motion.div
              style={{ y: heroImageY }}
              className="flex-1 w-full relative"
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.94, clipPath: "inset(6% 6% 6% 6% round 28px)" }
              }
              animate={
                reduce
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0% round 28px)" }
              }
              transition={{ duration: 0.85, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="relative rounded-lg p-2 bg-white/80 backdrop-blur-md border border-surface-border shadow-elevated">
                <div className="relative rounded-md overflow-hidden group">
                  <motion.img
                    src={hero.bannerImage || images.heroBanner}
                    alt="Students at Shreeji Institute"
                    className="w-full h-[260px] sm:h-[380px] lg:h-[510px] object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    animate={reduce ? undefined : { y: [0, -8, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none"
                  />

                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.45 }}
                    className="absolute bottom-4 left-4 right-4 sm:right-auto glass-surface border border-white/60 rounded-md px-4 py-3 shadow-soft flex items-center gap-3"
                  >
                    <span className="w-9 h-9 rounded-sm bg-primary-red text-white flex items-center justify-center font-heading font-bold text-sm shrink-0">
                      15+
                    </span>
                    <div className="min-w-0">
                      <div className="font-heading font-semibold text-xs sm:text-sm text-text-heading truncate">
                        Classroom &amp; Lab Mentorship
                      </div>
                      <div className="text-[11px] text-text-muted truncate">
                        Computer Courses &amp; 11th–12th Commerce
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-24 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 sm:gap-4 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                WHY CHOOSE US
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Excellence Built Into Every Detail
              </TextReveal>
            </Reveal>
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 w-full">
              {whyItems.map(([title, desc], idx) => (
                <StaggerItem key={title}>
                  <motion.div
                    whileHover={{ y: -8 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="group relative overflow-hidden bg-surface-soft/80 hover:bg-white rounded-lg border border-surface-border/80 hover:border-primary-red/30 shadow-card hover:shadow-elevated p-6 sm:p-8 flex flex-col gap-4 h-full transition-colors duration-300"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-red via-rose-500 to-status-gold opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    />
                    <motion.div
                      whileHover={{ rotate: 6, scale: 1.08 }}
                      transition={{ type: "spring", stiffness: 300, damping: 15 }}
                      className="w-12 h-12 rounded-md bg-gradient-to-br from-primary-red to-primary-darkred shadow-soft flex items-center justify-center"
                    >
                      {whyIcons[idx % whyIcons.length]}
                    </motion.div>
                    <h3 className="font-heading font-semibold text-lg text-text-heading group-hover:text-primary-red transition-colors">
                      {title}
                    </h3>
                    <p className="text-sm text-text-body leading-relaxed">{desc}</p>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Statistics */}
        <section className="relative overflow-hidden bg-gradient-to-r from-[#4D0408] via-primary-darkred to-[#75090E] px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-40 pointer-events-none" />
          <div className="relative z-10 max-w-[1280px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {stats.map(([num, label], i) => (
              <Reveal
                key={label}
                delay={i * 0.08}
                className="text-center rounded-lg bg-white/10 backdrop-blur-md border border-white/15 px-4 py-6 shadow-card hover:bg-white/15 transition-colors"
              >
                <AnimatedCounter
                  value={num}
                  className="font-heading font-bold text-3xl sm:text-4xl text-white block"
                />
                <div className="text-white/80 text-xs sm:text-sm mt-2 font-medium">{label}</div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Testimonials */}
        <section className="bg-surface-soft px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-24 lg:py-28">
          <div className="max-w-[1280px] mx-auto flex flex-col items-center gap-10 sm:gap-14">
            <Reveal className="text-center flex flex-col gap-3 sm:gap-4 items-center">
              <span className="inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                TESTIMONIALS
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                Stories From Our Students
              </TextReveal>
            </Reveal>
            <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 w-full">
              {testimonials.map(([name, role, quote, img]) => (
                <StaggerItem key={name}>
                  <motion.div
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="group relative bg-white rounded-lg border border-surface-border hover:border-primary-red/25 shadow-card hover:shadow-elevated p-6 sm:p-8 flex flex-col gap-5 h-full transition-colors duration-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-status-gold text-xs font-semibold bg-amber-50 border border-amber-200/70 rounded-pill px-2.5 py-1">
                        ★★★★★
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-heading text-4xl leading-none text-primary-red/15 group-hover:text-primary-red/30 transition-colors select-none"
                      >
                        ”
                      </span>
                    </div>
                    <p className="text-[15px] text-text-body leading-relaxed flex-1">"{quote}"</p>
                    <div className="flex items-center gap-3.5 pt-3 border-t border-surface-border/70">
                      <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-primary-lightred group-hover:ring-primary-red/40 transition-all shrink-0">
                        <img
                          src={img || images.testimonials[name] || `https://picsum.photos/seed/${name}/200/200`}
                          alt={name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-heading font-semibold text-[15px] text-text-heading truncate">
                          {name}
                        </div>
                        <div className="text-[13px] text-text-muted truncate">{role}</div>
                      </div>
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Latest Updates / Events */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 py-16 sm:py-24 lg:py-28 bg-white">
          <div className="max-w-[1280px] mx-auto flex flex-col gap-10 sm:gap-14">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-3">
                <span className="self-start inline-block bg-primary-lightred text-primary-red text-xs sm:text-sm font-semibold tracking-wider px-3.5 py-1 rounded-pill">
                  LATEST UPDATES
                </span>
                <TextReveal as="h2" className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl">
                  News &amp; Announcements
                </TextReveal>
              </div>
              <button
                type="button"
                onClick={() => setShowAllNewsModal(true)}
                className="text-primary-red hover:text-primary-hover font-semibold text-sm sm:text-[15px] flex items-center gap-1.5 px-4 py-2 rounded-pill bg-surface-soft hover:bg-primary-lightred/60 border border-surface-border transition-colors cursor-pointer group shrink-0"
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
                    whileHover={{ y: -7 }}
                    onClick={() => setShowAllNewsModal(true)}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="group rounded-lg border border-surface-border hover:border-primary-red/30 shadow-card hover:shadow-elevated overflow-hidden bg-white h-full cursor-pointer flex flex-col transition-colors duration-300"
                  >
                    <div className="relative h-[196px] overflow-hidden bg-surface-soft">
                      <img
                        src={img || images.news[title] || `https://picsum.photos/seed/${title}/500/400`}
                        alt={title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
                      />
                      <span className="absolute top-3.5 left-3.5 bg-white/90 backdrop-blur-sm text-primary-red text-xs font-semibold rounded-pill px-3 py-1 shadow-sm">
                        {tag}
                      </span>
                    </div>
                    <div className="p-6 flex flex-col gap-2.5 flex-1">
                      <h3 className="font-heading font-semibold text-lg leading-snug text-text-heading group-hover:text-primary-red transition-colors">
                        {title}
                      </h3>
                      <p className="text-sm text-text-body leading-relaxed flex-1">{desc}</p>
                      <span className="text-xs font-semibold text-primary-red inline-flex items-center gap-1 pt-2">
                        <span>Read Details</span>
                        <span className="transition-transform group-hover:translate-x-1">→</span>
                      </span>
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>

            {news.length > 3 && (
              <div className="text-center">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowAllNewsModal(true)}
                >
                  View All Announcements ({news.length}) →
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Ready to Begin CTA Section */}
        <section className="px-4 sm:px-6 md:px-10 lg:px-20 pb-20 pt-4">
          <Reveal className="max-w-[1280px] mx-auto relative overflow-hidden rounded-lg bg-gradient-to-br from-[#4D0408] via-primary-darkred to-[#2C0204] px-6 sm:px-12 py-14 sm:py-20 text-center shadow-elevated">
            <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-35 pointer-events-none" />
            <motion.div
              aria-hidden="true"
              animate={reduce ? undefined : { scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-primary-red/35 blur-3xl pointer-events-none"
            />
            <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center gap-6">
              <span className="inline-flex items-center gap-2 rounded-pill bg-white/10 border border-white/15 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wider uppercase text-primary-lightred">
                START YOUR ADMISSION TODAY
              </span>
              <TextReveal as="h2" className="font-heading font-bold text-3xl lg:text-4xl text-white">
                Ready to Begin Your Educational Journey?
              </TextReveal>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
                Apply online in minutes. Instant student portal access, verified seat allocation, and experienced mentors ready to guide your learning.
              </p>
              <div className="flex flex-wrap justify-center gap-3.5 sm:gap-4 pt-2">
                <Button as={Link} to="/register/computer" variant="white" size="lg">
                  Register for Computer Courses
                </Button>
                <Button as={Link} to="/register/commerce" variant="ghostOnRed" size="lg">
                  Register for Commerce Classes
                </Button>
                <Button as={Link} to="/contact" variant="ghostOnRed" size="lg">
                  Contact Admissions
                </Button>
              </div>
            </div>
          </Reveal>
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
                className="bg-white w-full max-w-4xl max-h-[88vh] rounded-lg shadow-2xl flex flex-col overflow-hidden border border-surface-border"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-surface-border flex items-center justify-between bg-surface-soft">
                  <div>
                    <span className="text-primary-red text-xs font-semibold tracking-wider uppercase">
                      Notice Board
                    </span>
                    <h3 className="font-heading font-bold text-xl text-text-heading flex items-center gap-2">
                      All News &amp; Announcements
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
