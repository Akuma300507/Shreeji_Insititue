import React from "react";
import { motion } from "framer-motion";

/**
 * Wraps children and animates them in (fade + slide up) once they scroll
 * into view. Use `delay` to stagger multiple Reveals manually, or use
 * <Stagger> below for automatic staggering of a list of children.
 */
export default function Reveal({
  children,
  delay = 0,
  y = 28,
  duration = 0.6,
  className = "",
  as = "div",
  once = true,
  ...rest
}) {
  const Component = motion[as] || motion.div;
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.2 }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </Component>
  );
}
