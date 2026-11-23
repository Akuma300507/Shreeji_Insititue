import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar.jsx";
import PageTransition from "../../components/PageTransition.jsx";
import { institutes } from "../../data/commerce.js";

export default function InstitutePicker() {
  return (
    <PageTransition>
      <div>
        <Navbar />
        <section className="bg-surface-soft min-h-[70vh] flex items-center justify-center px-6 py-16">
          <div className="max-w-3xl w-full flex flex-col gap-8">
            <div className="text-center flex flex-col gap-2">
              <span className="text-primary-red text-sm font-semibold tracking-wider">
                LOGIN PORTAL
              </span>
              <h1 className="font-heading font-bold text-2xl sm:text-3xl text-text-heading">
                Choose Your Portal
              </h1>
              <p className="text-text-muted text-sm">
                Select your class to continue to sign in.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {institutes.map((inst, i) => (
                <motion.div
                  key={inst.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    to={`/login/${inst.id}`}
                    className="group flex flex-col items-center text-center gap-4 bg-white rounded-lg shadow-card hover:shadow-elevated transition-shadow p-8 h-full border border-surface-border"
                  >
                    <span className="text-5xl">{inst.icon}</span>
                    <div>
                      <h2 className="font-heading font-semibold text-xl text-text-heading">
                        {inst.name}
                      </h2>
                    </div>
                    <span className="mt-auto text-primary-red font-medium text-sm group-hover:underline">
                      Continue &rarr;
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>

            <p className="text-center text-sm text-text-muted">
              Are you a staff member?{" "}
              <Link to="/staff/login" className="text-primary-red font-medium hover:underline">
                Sign in to the Staff Portal
              </Link>
              . &bull;{" "}
              <Link to="/admin/login" className="text-primary-red font-medium hover:underline">
                Admin Login
              </Link>
            </p>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
