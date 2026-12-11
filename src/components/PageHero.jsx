import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TextReveal } from "./Reveal.jsx";

export default function PageHero({
  badge,
  title,
  subtitle,
  children,
  align = "center",
  className = "",
}) {
  const reduce = useReducedMotion();
  const isCentered = align === "center";

  return (
    <section
      className={`relative overflow-hidden bg-gradient-to-br from-[#4D0408] via-primary-darkred to-[#2C0204] px-4 sm:px-6 md:px-10 lg:px-20 py-14 sm:py-20 ${className}`}
    >
      {/* Subtle architectural dot pattern */}
      <div aria-hidden="true" className="absolute inset-0 bg-dot-grid-light opacity-40 pointer-events-none" />

      {/* Soft ambient floating glow orbs */}
      <motion.div
        aria-hidden="true"
        animate={reduce ? undefined : { y: [0, -14, 0], x: [0, 10, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-24 -left-20 w-72 h-72 rounded-full bg-primary-red/35 blur-3xl pointer-events-none"
      />
      <motion.div
        aria-hidden="true"
        animate={reduce ? undefined : { y: [0, 16, 0], x: [0, -12, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-28 -right-16 w-80 h-80 rounded-full bg-status-gold/15 blur-3xl pointer-events-none"
      />

      <div
        className={`relative z-10 max-w-[1280px] mx-auto flex flex-col gap-3.5 ${
          isCentered ? "items-center text-center" : "items-start text-left"
        }`}
      >
        {badge && (
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-pill bg-white/10 border border-white/15 backdrop-blur-md px-4 py-1.5 text-xs sm:text-[13px] font-semibold tracking-wider text-primary-lightred uppercase"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-status-gold" />
            {badge}
          </motion.span>
        )}

        {title && (
          <TextReveal
            as="h1"
            immediate
            delay={0.08}
            className={`font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-white leading-tight ${
              isCentered ? "max-w-3xl" : ""
            }`}
          >
            {title}
          </TextReveal>
        )}

        {subtitle && (
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={`text-white/80 text-sm sm:text-base leading-relaxed ${
              isCentered ? "max-w-2xl" : "max-w-xl"
            }`}
          >
            {subtitle}
          </motion.p>
        )}

        {children}
      </div>
    </section>
  );
}
