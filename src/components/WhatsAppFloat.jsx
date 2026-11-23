import React from "react";
import { motion } from "framer-motion";
import { useSiteContent } from "../services/siteContentService.js";

export default function WhatsAppFloat() {
  const { content } = useSiteContent();
  const wa = content.whatsapp || {};

  if (wa.enabled === false) return null;

  const phone = (wa.phone || "919876543210").replace(/[^\d]/g, "");
  const textParam = wa.defaultMessage ? `?text=${encodeURIComponent(wa.defaultMessage)}` : "";
  const href = `https://wa.me/${phone}${textParam}`;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, scale: 0, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 1, type: "spring", stiffness: 260, damping: 18 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.94 }}
      className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-14 h-14 rounded-full bg-status-success shadow-elevated text-white text-2xl"
      aria-label={wa.tooltip || "Chat on WhatsApp"}
      title={wa.tooltip || "Chat on WhatsApp"}
    >
      <motion.span
        className="absolute inset-0 rounded-full bg-status-success"
        animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
      />
      <span className="relative">💬</span>
    </motion.a>
  );
}
