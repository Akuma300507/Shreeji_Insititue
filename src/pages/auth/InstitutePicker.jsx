import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import PageHero from "../../components/PageHero.jsx";
import Reveal from "../../components/Reveal.jsx";
import { Stagger, StaggerItem } from "../../components/Stagger.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { institutes } from "../../data/commerce.js";

export default function InstitutePicker() {
  return (
    <PageTransition>
      <div>
        <Navbar />
        <PageHero
          badge="LOGIN PORTAL"
          title="Choose Your Portal"
          subtitle="Select your class or department to sign in to your dashboard."
        />
        <section className="relative bg-surface-soft min-h-[55vh] flex items-center justify-center px-6 py-16 overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-45 pointer-events-none" />
          <div className="relative z-10 max-w-3xl w-full flex flex-col gap-8">
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {institutes.map((inst) => (
                <StaggerItem key={inst.id}>
                  <Link to={`/login/${inst.id}`} className="block h-full">
                    <motion.div
                      whileHover={{ y: -7 }}
                      transition={{ type: "spring", stiffness: 280, damping: 20 }}
                      className="group flex flex-col items-center text-center gap-4 bg-white rounded-lg shadow-card hover:shadow-elevated border border-surface-border hover:border-primary-red/35 transition-colors p-9 h-full"
                    >
                      <span className="w-16 h-16 rounded-md bg-primary-lightred/70 flex items-center justify-center text-4xl group-hover:scale-110 transition-transform">
                        {inst.icon}
                      </span>
                      <div>
                        <h2 className="font-heading font-semibold text-xl text-text-heading group-hover:text-primary-red transition-colors">
                          {inst.name}
                        </h2>
                      </div>
                      <span className="mt-auto text-primary-red font-semibold text-sm inline-flex items-center gap-1">
                        <span>Continue</span>
                        <span className="transition-transform group-hover:translate-x-1">→</span>
                      </span>
                    </motion.div>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>

            <Reveal className="text-center text-sm text-text-muted">
              Are you a staff member?{" "}
              <Link to="/staff/login" className="text-primary-red font-semibold hover:underline">
                Sign in to the Staff Portal
              </Link>
              . &bull;{" "}
              <Link to="/admin/login" className="text-primary-red font-semibold hover:underline">
                Admin Login
              </Link>
            </Reveal>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
