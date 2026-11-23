import React from "react";
import { motion } from "framer-motion";

export default function StatCard({ icon, label, value, accent = false }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`rounded-2xl p-6 flex flex-col justify-between gap-3 border shadow-xs transition-all ${
        accent
          ? "bg-gradient-to-tr from-primary-red to-rose-600 text-white border-transparent shadow-md shadow-primary-red/15"
          : "bg-white text-slate-900 border-slate-200/90 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 ${
            accent ? "bg-white/20" : "bg-slate-50 border border-slate-100"
          }`}
        >
          {icon}
        </div>
      </div>
      <div>
        <span className="font-heading font-bold text-2xl lg:text-3xl block leading-tight">{value}</span>
        <span className={`text-xs font-semibold mt-1 block ${accent ? "text-white/85" : "text-slate-500"}`}>
          {label}
        </span>
      </div>
    </motion.div>
  );
}
