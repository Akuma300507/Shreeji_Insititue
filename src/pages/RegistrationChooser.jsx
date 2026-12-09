import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Reveal from "../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../components/Stagger.jsx";
import PageTransition from "../components/PageTransition.jsx";

const options = [
  {
    to: "/register/commerce",
    title: "Commerce Classes",
    icon: "📘",
  },
  {
    to: "/register/computer",
    title: "Computer Classes",
    icon: "💻",
  },
];

export default function RegistrationChooser() {
  return (
    <PageTransition>
      <div>
        <Navbar />
        <section className="bg-surface-soft min-h-[70vh] flex items-center justify-center px-6 py-20">
          <div className="max-w-3xl w-full flex flex-col items-center gap-12">
            <Reveal className="text-center flex flex-col gap-3">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                BOOK YOUR SPOT
              </span>
              <h1 className="font-heading font-bold text-3xl lg:text-4xl text-text-heading">
                What Would You Like to Register For?
              </h1>
              <p className="text-text-muted">
                Choose a category to fill out the right registration form.
              </p>
            </Reveal>

            <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              {options.map((opt) => (
                <StaggerItem key={opt.to}>
                  <Link to={opt.to} className="block h-full">
                    <motion.div
                      whileHover={{ y: -6 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="bg-white rounded-lg shadow-card hover:shadow-soft p-10 flex flex-col items-center justify-center text-center gap-4 h-full cursor-pointer border border-surface-border"
                    >
                      <span className="text-5xl">{opt.icon}</span>
                      <h2 className="font-heading font-bold text-2xl text-text-heading">
                        {opt.title}
                      </h2>
                      <span className="text-sm font-semibold text-primary-red mt-2">
                        Continue →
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
