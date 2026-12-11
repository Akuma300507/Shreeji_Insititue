import React from "react";
import { motion } from "framer-motion";

export const itemVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
  },
};

/**
 * Wrap a grid/list with <Stagger>, and wrap each child with <StaggerItem>.
 * Children animate in one-by-one as the container scrolls into view.
 */
export function Stagger({
  children,
  className = "",
  stagger = 0.08,
  delayChildren = 0.04,
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: stagger, delayChildren },
        },
      }}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.12 }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }) {
  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  );
}
