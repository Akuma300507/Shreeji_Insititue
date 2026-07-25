import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, animate } from "framer-motion";

/**
 * Renders a number that counts up from 0 once it scrolls into view.
 * Pass the target as a string like "12,000+", "96%", "25+" — it extracts
 * the numeric part, animates that, and re-appends the original prefix/suffix.
 */
export default function AnimatedCounter({ value, duration = 1.4, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState("0");

  const match = String(value).match(/^([^\d]*)([\d,]+)(.*)$/);
  const prefix = match ? match[1] : "";
  const numeric = match ? parseInt(match[2].replace(/,/g, ""), 10) : 0;
  const suffix = match ? match[3] : "";

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, numeric, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v).toLocaleString()),
    });
    return () => controls.stop();
  }, [inView, numeric, duration]);

  return (
    <motion.span ref={ref} className={className}>
      {prefix}
      {display}
      {suffix}
    </motion.span>
  );
}
