import React from "react";
import { motion } from "framer-motion";

export default function StatCard({ icon, label, value, accent = false }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`rounded-lg p-6 flex flex-col gap-2 shadow-card ${
        accent ? "bg-primary-red text-white" : "bg-white text-text-heading"
      }`}
    >
      <span className="text-2xl">{icon}</span>
      <span className="font-heading font-bold text-2xl">{value}</span>
      <span className={`text-sm ${accent ? "text-white/80" : "text-text-muted"}`}>{label}</span>
    </motion.div>
  );
}
