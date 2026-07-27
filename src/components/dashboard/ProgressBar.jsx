import React from "react";
import { motion } from "framer-motion";

export default function ProgressBar({ percentage = 0, label, sublabel }) {
  const color = percentage >= 75 ? "bg-status-success" : percentage >= 50 ? "bg-status-gold" : "bg-primary-red";

  return (
    <div className="flex flex-col gap-2 w-full">
      {(label || sublabel) && (
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-text-heading">{label}</span>
          <span className="text-text-muted">{sublabel}</span>
        </div>
      )}
      <div className="w-full h-3 rounded-pill bg-surface-soft overflow-hidden">
        <motion.div
          className={`h-full rounded-pill ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(percentage, 100)}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}
