import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Button from "../components/Button.jsx";
import PageTransition from "../components/PageTransition.jsx";

export default function NotFound() {
  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col justify-between bg-surface-soft relative overflow-hidden">
        <Navbar />
        <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-45 pointer-events-none" />

        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md w-full bg-white rounded-lg p-8 sm:p-10 border border-surface-border shadow-elevated text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-md bg-gradient-to-br from-primary-red to-primary-darkred text-white mx-auto flex items-center justify-center text-2xl font-heading font-extrabold shadow-soft">
              404
            </div>

            <div className="space-y-2">
              <h1 className="font-heading font-bold text-2xl text-text-heading">
                Page Not Found
              </h1>
              <p className="text-sm text-text-body leading-relaxed">
                The page you're looking for doesn't exist, has been moved, or the link may be outdated.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <Button as={Link} to="/" variant="primary" size="md" className="w-full">
                Return to Home
              </Button>
              <div className="grid grid-cols-2 gap-2.5">
                <Button as={Link} to="/courses" variant="outline" size="sm">
                  View Courses
                </Button>
                <Button as={Link} to="/contact" variant="outline" size="sm">
                  Contact Us
                </Button>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    </PageTransition>
  );
}
