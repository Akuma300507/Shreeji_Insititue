import React, { useMemo, useRef } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";

const base =
  "relative overflow-hidden inline-flex items-center justify-center rounded-pill font-body font-semibold transition-all duration-200 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-red/50 focus-visible:ring-offset-2";

const variants = {
  primary:
    "bg-gradient-to-r from-primary-red to-[#C91822] text-white shadow-soft hover:shadow-elevated hover:from-[#A31119] hover:to-primary-hover",
  secondary:
    "border border-surface-border bg-white text-text-heading shadow-card hover:border-primary-red hover:text-primary-red hover:bg-primary-lightred/30 hover:shadow-soft",
  outline:
    "border border-primary-red text-primary-red bg-transparent hover:bg-primary-lightred/70",
  ghostOnRed:
    "border border-white/75 text-white bg-white/5 backdrop-blur-sm hover:bg-white/15 hover:border-white",
  white:
    "bg-white text-primary-red shadow-card hover:bg-surface-soft hover:shadow-elevated",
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
  magnetic = true,
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.4 });

  const MotionComponent = useMemo(
    () => (typeof as === "string" ? motion[as] : motion(as)),
    [as]
  );

  const handleMouseMove = (e) => {
    if (onMouseMove) onMouseMove(e);
    if (!magnetic || reduce || props.disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    rawX.set(Math.max(-6, Math.min(6, offsetX * 0.14)));
    rawY.set(Math.max(-5, Math.min(5, offsetY * 0.18)));
  };

  const handleMouseLeave = (e) => {
    if (onMouseLeave) onMouseLeave(e);
    rawX.set(0);
    rawY.set(0);
  };

  const showShine = variant === "primary" || variant === "white";

  return (
    <MotionComponent
      ref={ref}
      style={magnetic && !reduce ? { x: springX, y: springY } : undefined}
      whileHover={reduce ? undefined : { scale: 1.03 }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group ${base} ${variants[variant] || variants.primary} ${sizes[size]} ${className}`}
      {...props}
    >
      {showShine && !reduce && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </MotionComponent>
  );
}
