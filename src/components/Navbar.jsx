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
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const dashboardRoute =
    user?.role === "admin" ? "/admin" : user?.role === "staff" ? "/staff" : "/student";

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 bg-white border-b border-surface-border shadow-2xs"
    >
      <nav className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 px-3 sm:px-5 lg:px-6 xl:px-8 py-2.5 sm:py-3">
        {/* Logo + Institute Name */}
        <Link to="/" className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
          <motion.img
            src={logo}
            alt="Shreeji Institute logo"
            className="w-[38px] h-[38px] sm:w-[50px] lg:w-[52px] xl:w-[58px] sm:h-[50px] lg:h-[52px] xl:h-[58px] object-contain shrink-0"
            whileHover={{ rotate: -8, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          />

          <div className="flex flex-col justify-center leading-tight min-w-0">
            <span className="font-body font-semibold text-xs sm:text-[16px] lg:text-[16px] xl:text-[18px] text-primary-red">
              Shreeji
            </span>
            <span className="font-body font-semibold text-[10.5px] min-[400px]:text-[11.5px] sm:text-[14px] lg:text-[13.5px] xl:text-[15px] text-primary-red sm:whitespace-nowrap">
              Commerce &amp; Computer Institute
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <ul className="hidden lg:flex items-center gap-3 xl:gap-4 ml-2 xl:ml-4 shrink-0">
          {links.map((link) => {
            const active =
              link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);

            return (
              <li key={link.to} className="relative">
                <Link
                  to={link.to}
                  className={`whitespace-nowrap text-[13px] xl:text-[14px] font-medium transition-colors ${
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
        <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-3 ml-1 sm:ml-2 shrink-0">
          {user ? (
            <Button
              as={Link}
              to={dashboardRoute}
              variant="primary"
              size="sm"
              className="!px-3 !py-1.5 !text-xs sm:!px-[18px] sm:!py-2.5 sm:!text-sm whitespace-nowrap"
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

              <Button
                as={Link}
                to="/register"
                variant="primary"
                size="sm"
                className="!px-3 !py-1.5 !text-xs sm:!px-[18px] sm:!py-2.5 sm:!text-sm whitespace-nowrap"
              >
                <span className="sm:hidden">Register</span>
                <span className="hidden sm:inline">Register Now</span>
              </Button>
            </>
          )}

          {/* Mobile/Tablet Hamburger Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg text-slate-700 hover:text-primary-red hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <span className="text-xl sm:text-2xl leading-none block w-6 text-center">
              {mobileOpen ? "✕" : "☰"}
            </span>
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
            className="lg:hidden bg-white border-t border-slate-100 shadow-xl overflow-hidden px-4 sm:px-5 py-4 space-y-3"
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
              {user ? (
                <>
                  <Link
                    to={dashboardRoute}
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center py-2.5 px-3 rounded-lg bg-primary-red text-white text-xs font-bold hover:bg-primary-darkred"
                  >
                    Open {user.role === "admin" ? "Admin Console" : "Portal Dashboard"} →
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="w-full text-center py-2 px-3 rounded-lg border border-slate-200 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center py-2.5 px-3 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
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
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
