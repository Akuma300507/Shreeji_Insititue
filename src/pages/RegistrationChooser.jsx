import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import PageHero from "../components/PageHero.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";

const options = [
  {
    to: "/register/commerce",
    title: "Commerce Classes",
    subtitle: "11th & 12th GSEB Board Coaching",
    icon: "📘",
  },
  {
    to: "/register/computer",
    title: "Computer Classes",
    subtitle: "Career-focused IT & practical lab courses",
    icon: "💻",
  },
];

export default function RegistrationChooser() {
  return (
    <PageTransition>
      <div>
        <Navbar />
        <PageHero
          badge="BOOK YOUR SPOT"
          title="What Would You Like to Register For?"
          subtitle="Choose a program category to complete your online admission form in minutes."
        />
        <section className="relative bg-surface-soft min-h-[55vh] flex items-center justify-center px-6 py-16 overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-45 pointer-events-none" />
          <div className="relative z-10 max-w-3xl w-full">
            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              {options.map((opt) => (
                <StaggerItem key={opt.to}>
                  <Link to={opt.to} className="block h-full">
                    <motion.div
                      whileHover={{ y: -7 }}
                      transition={{ type: "spring", stiffness: 280, damping: 20 }}
                      className="group bg-white rounded-lg shadow-card hover:shadow-elevated p-10 flex flex-col items-center justify-center text-center gap-4 h-full cursor-pointer border border-surface-border hover:border-primary-red/35 transition-colors"
                    >
                      <span className="w-16 h-16 rounded-md bg-primary-lightred/70 flex items-center justify-center text-4xl group-hover:scale-110 transition-transform">
                        {opt.icon}
                      </span>
                      <h2 className="font-heading font-bold text-2xl text-text-heading group-hover:text-primary-red transition-colors">
                        {opt.title}
                      </h2>
                      <p className="text-xs text-text-muted">{opt.subtitle}</p>
                      <span className="text-sm font-semibold text-primary-red mt-2 inline-flex items-center gap-1">
                        <span>Continue</span>
                        <span className="transition-transform group-hover:translate-x-1">→</span>
                      </span>
                    </motion.div>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
