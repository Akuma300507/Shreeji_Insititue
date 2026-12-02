import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Button from "./Button.jsx";
import logo from "../assets/logo.svg";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Commerce Classes", to: "/commerce-classes" },
  { label: "Computer Classes", to: "/courses" },
  { label: "Gallery", to: "/gallery" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 bg-white border-b border-surface-border shadow-2xs"
    >
      <nav className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 px-4 md:px-6 lg:px-6 xl:px-8 py-3">
        {/* Logo + Institute Name */}
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
          <motion.img
            src={logo}
            alt="Shreeji Institute logo"
            className="w-[48px] h-[48px] sm:w-[60px] lg:w-[58px] xl:w-[68px] sm:h-[60px] lg:h-[58px] xl:h-[68px] object-contain shrink-0"
            whileHover={{ rotate: -8, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          />

          <div className="flex flex-col justify-center leading-tight min-w-0">
            <span className="font-body font-semibold text-[13px] sm:text-[18px] lg:text-[16px] xl:text-[19px] text-primary-red">
              Shreeji
            </span>
            <span className="font-body font-semibold text-[13px] sm:text-[18px] lg:text-[16px] xl:text-[19px] text-primary-red sm:whitespace-nowrap">
              Commerce &amp; Computer Institute
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <ul className="hidden lg:flex items-center gap-3 xl:gap-5 ml-3 xl:ml-6">
          {links.map((link) => {
            const active =
              link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);

            return (
              <li key={link.to} className="relative">
                <Link
                  to={link.to}
                  className={`whitespace-nowrap text-[13px] xl:text-[15px] font-medium transition-colors ${
                    active ? "text-primary-red font-semibold" : "text-text-body hover:text-primary-red"
                  }`}
                >
                  {link.label}
                </Link>

                {active && (
                  <motion.div
                    layoutId="navbar-underline"
                    className="absolute -bottom-1.5 left-0 right-0 h-[2px] bg-primary-red rounded-full"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        {/* Right Side Buttons & Mobile/Tablet Hamburger */}
        <div className="flex items-center gap-2 xl:gap-3 ml-2 shrink-0">
          {user ? (
            <Button
              as={Link}
              to={user.role === "admin" ? "/admin" : user.role === "staff" ? "/staff" : "/student"}
              variant="primary"
              size="sm"
            >
              {user.role === "admin" ? "Admin Panel" : "Dashboard"}
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden lg:block whitespace-nowrap text-[13px] xl:text-[14px] font-medium text-text-body hover:text-primary-red transition-colors"
              >
                Login Portal
              </Link>

              <Button as={Link} to="/register" variant="primary" size="sm">
                Register Now
              </Button>
            </>
          )}

          {/* Mobile/Tablet Hamburger Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:text-primary-red hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            <span className="text-2xl leading-none">{mobileOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </nav>

      {/* Mobile/Tablet Animated Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden bg-white border-t border-slate-100 shadow-xl overflow-hidden px-5 py-4 space-y-3"
          >
            <div className="flex flex-col gap-1">
              {links.map((link) => {
                const active =
                  link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className={`px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-between ${
                      active ? "bg-primary-lightred text-primary-red font-bold" : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{link.label}</span>
                    {active && <span className="text-primary-red">•</span>}
                  </Link>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2 px-3 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                🔑 Student &amp; Staff Login
              </Link>
              <Button
                as={Link}
                to="/register"
                variant="primary"
                size="sm"
                onClick={() => setMobileOpen(false)}
                className="w-full justify-center"
              >
                Apply / Register Online
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}