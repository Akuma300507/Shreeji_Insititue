import React, { useMemo } from "react";
import { motion } from "framer-motion";

const base =
  "inline-flex items-center justify-center rounded-pill font-body font-semibold transition-colors text-center";

const variants = {
  primary: "bg-primary-red text-white hover:bg-primary-hover",
  secondary:
    "border border-surface-border bg-white text-text-heading hover:border-primary-red hover:text-primary-red hover:bg-surface-soft",
  outline: "border border-primary-red text-primary-red hover:bg-primary-lightred",
  ghostOnRed: "border border-white text-white hover:bg-white/10",
  white: "bg-white text-primary-red hover:bg-surface-soft",
};

const sizes = {
  sm: "text-sm px-[18px] py-2.5",
  md: "text-[15px] px-6 py-3.5",
  lg: "text-base px-6 sm:px-8 py-3.5 sm:py-[18px]",
};

export default function Button({
  as = "button",
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}) {
  const MotionComponent = useMemo(
    () => (typeof as === "string" ? motion[as] : motion(as)),
    [as]
  );
  return (
    <MotionComponent
      whileHover={{ scale: 1.035 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </MotionComponent>
  );
}
