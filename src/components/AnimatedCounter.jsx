import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, animate, useReducedMotion } from "framer-motion";

/**
 * Renders a number that counts up from 0 once it scrolls into view.
 * Supports integers ("12,000+", "98%") and decimals ("4.9/5").
 */
export default function AnimatedCounter({ value, duration = 1.4, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();

  const strVal = String(value ?? "0");
  const match = strVal.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
  const prefix = match ? match[1] : "";
  const rawNumStr = match ? match[2].replace(/,/g, "") : "0";
  const decimals = rawNumStr.includes(".") ? rawNumStr.split(".")[1].length : 0;
  const numeric = match ? parseFloat(rawNumStr) : 0;
  const suffix = match ? match[3] : "";

  const formatNum = (n) =>
    decimals > 0
      ? n.toFixed(decimals)
      : Math.round(n).toLocaleString();

  const [display, setDisplay] = useState(() => (reduce ? formatNum(numeric) : "0"));

  useEffect(() => {
    if (reduce) {
      setDisplay(formatNum(numeric));
      return;
    }
    if (!inView) return;
    const controls = animate(0, numeric, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(formatNum(v)),
    });
    return () => controls.stop();
  }, [inView, numeric, duration, reduce, decimals]);

  return (
    <motion.span ref={ref} className={className}>
      {match ? (
        <>
          {prefix}
          {display}
          {suffix}
        </>
      ) : (
        strVal
      )}
    </motion.span>
  );
}
