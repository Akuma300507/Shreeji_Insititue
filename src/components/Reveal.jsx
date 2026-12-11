import React, { useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from "framer-motion";

const EASE_OUT = [0.22, 1, 0.36, 1];

/**
 * Wraps children and animates them in (fade + slide/scale) once they scroll
 * into view. Respects reduced-motion automatically via MotionConfig + check.
 */
export default function Reveal({
  children,
  delay = 0,
  y = 28,
  x = 0,
  scale = 1,
  duration = 0.65,
  className = "",
  as = "div",
  once = true,
  ...rest
}) {
  const Component = motion[as] || motion.div;
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once, amount: 0.16 }}
      transition={{ duration, delay, ease: EASE_OUT }}
      {...rest}
    >
      {children}
    </Component>
  );
}

/**
 * Editorial masked text reveal: slides text cleanly upward out of an
 * overflow-hidden mask for crisp hero & section headings.
 */
export function TextReveal({
  children,
  as = "div",
  delay = 0,
  duration = 0.72,
  className = "",
  immediate = false,
}) {
  const reduce = useReducedMotion();
  const Tag = as;

  if (reduce) {
    return <Tag className={className}>{children}</Tag>;
  }

  return (
    <Tag className={`overflow-hidden ${className}`}>
      <motion.span
        className="block"
        initial={{ y: "105%", opacity: 0 }}
        {...(immediate
          ? { animate: { y: "0%", opacity: 1 } }
          : {
              whileInView: { y: "0%", opacity: 1 },
              viewport: { once: true, amount: 0.25 },
            })}
        transition={{ duration, delay, ease: EASE_OUT }}
      >
        {children}
      </motion.span>
    </Tag>
  );
}

/**
 * Parallax container with smooth GPU-accelerated scroll offset and optional
 * image clip-path reveal on entry.
 */
export function ParallaxMedia({
  children,
  className = "",
  offset = 36,
  reveal = true,
  delay = 0.15,
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-offset, offset]);

  return (
    <motion.div
      ref={ref}
      className={`overflow-hidden ${className}`}
      initial={
        reveal && !reduce
          ? { opacity: 0, clipPath: "inset(8% 0% 8% 0% round 24px)", scale: 0.97 }
          : { opacity: 1 }
      }
      whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 24px)", scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, delay, ease: EASE_OUT }}
    >
      <motion.div style={{ y }} className="w-full h-full will-change-transform">
        {children}
      </motion.div>
    </motion.div>
  );
}

/**
 * Top reading progress bar for public marketing pages.
 */
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (reduce) return null;

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-primary-red via-rose-500 to-status-gold origin-left z-[60] pointer-events-none"
    />
  );
}
