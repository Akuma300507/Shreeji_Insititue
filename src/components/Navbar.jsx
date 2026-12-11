import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";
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

const portalOptions = [
  {
    to: "/login/commerce",
    label: "Commerce Student",
    desc: "11th & 12th GSEB portal",
    icon: "📘",
  },
  {
    to: "/login/computer",
    label: "Computer Student",
    desc: "Skill & IT courses portal",
    icon: "💻",
  },
  {
    to: "/staff/login",
    label: "Staff & Faculty",
    desc: "Attendance, marks & fees",
    icon: "👩‍🏫",
  },
  {
    to: "/admin/login",
    label: "Admin Console",
    desc: "Institute management",
    icon: "🛡️",
  },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 18);
  });

  useEffect(() => {
    setMobileOpen(false);
    setPortalMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setPortalMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setPortalMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const dashboardRoute =
    user?.role === "admin" ? "/admin" : user?.role === "staff" ? "/staff" : "/student";

  return (
    <motion.header
      initial={{ y: -72, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-50 transition-all duration-300 border-b ${
        scrolled
          ? "bg-white/88 backdrop-blur-xl border-surface-border/80 shadow-soft"
          : "bg-white/95 backdrop-blur-md border-surface-border/60 shadow-2xs"
      }`}
    >
      <nav
        className={`max-w-[1440px] mx-auto flex items-center justify-between gap-2 px-3 sm:px-5 lg:px-6 xl:px-8 transition-all duration-300 ${
          scrolled ? "py-2 sm:py-2.5" : "py-2.5 sm:py-3"
        }`}
      >
        {/* Logo + Institute Name */}
        <Link to="/" className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink group">
          <motion.img
            src={logo}
            alt="Shreeji Institute logo"
            className="w-[38px] h-[38px] sm:w-[48px] lg:w-[50px] xl:w-[56px] sm:h-[48px] lg:h-[50px] xl:h-[56px] object-contain shrink-0"
            whileHover={{ rotate: -8, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 320, damping: 16 }}
          />

          <div className="flex flex-col justify-center leading-tight min-w-0">
            <span className="font-body font-bold text-xs sm:text-[16px] lg:text-[16px] xl:text-[18px] text-primary-red group-hover:text-primary-hover transition-colors">
              Shreeji
            </span>
            <span className="font-body font-semibold text-[10.5px] min-[400px]:text-[11.5px] sm:text-[14px] lg:text-[13.5px] xl:text-[15px] text-primary-red sm:whitespace-nowrap">
              Commerce &amp; Computer Institute
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <ul className="hidden lg:flex items-center gap-1 xl:gap-1.5 ml-2 xl:ml-4 shrink-0">
          {links.map((link) => {
            const active =
              link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);

            return (
              <li key={link.to} className="relative">
                <Link
                  to={link.to}
                  className={`relative z-10 inline-block whitespace-nowrap px-3 py-1.5 rounded-pill text-[13px] xl:text-[14px] font-medium transition-colors ${
                    active ? "text-primary-red font-semibold" : "text-text-body hover:text-primary-red"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-pill"
                      className="absolute inset-0 rounded-pill bg-primary-lightred/70 -z-10"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  {link.label}
                </Link>

                {active && (
                  <motion.div
                    layoutId="navbar-underline"
                    className="absolute -bottom-1 left-3 right-3 h-[2px] bg-primary-red rounded-full"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        {/* Right Side Buttons & Mobile/Tablet Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 xl:gap-3 ml-1 sm:ml-2 shrink-0">
          {user ? (
            <Button
              as={Link}
              to={dashboardRoute}
              variant="primary"
              size="sm"
              className="!px-3.5 !py-1.5 !text-xs sm:!px-[18px] sm:!py-2.5 sm:!text-sm whitespace-nowrap"
            >
              {user.role === "admin" ? "Admin Panel" : "Dashboard"}
            </Button>
          ) : (
            <>
              {/* Animated Portal Dropdown (Desktop) */}
              <div
                ref={dropdownRef}
                className="relative hidden lg:block"
                onMouseEnter={() => setPortalMenuOpen(true)}
                onMouseLeave={() => setPortalMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setPortalMenuOpen((v) => !v)}
                  aria-expanded={portalMenuOpen}
                  aria-haspopup="true"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-pill text-[13px] xl:text-[14px] font-medium text-text-body hover:text-primary-red hover:bg-surface-soft transition-colors"
                >
                  <span>Login Portal</span>
                  <motion.svg
                    animate={{ rotate: portalMenuOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-3.5 h-3.5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </motion.svg>
                </button>

                <AnimatePresence>
                  {portalMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 top-full pt-2 w-64 z-50"
                    >
                      <div className="rounded-md bg-white/95 backdrop-blur-xl border border-surface-border shadow-elevated p-2 flex flex-col gap-1">
                        {portalOptions.map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setPortalMenuOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-sm hover:bg-primary-lightred/50 transition-colors group"
                          >
                            <span className="w-8 h-8 rounded-sm bg-surface-soft group-hover:bg-white flex items-center justify-center text-base shadow-2xs transition-colors">
                              {item.icon}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-text-heading group-hover:text-primary-red transition-colors">
                                {item.label}
                              </div>
                              <div className="text-[11px] text-text-muted truncate">
                                {item.desc}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Button
                as={Link}
                to="/register"
                variant="primary"
                size="sm"
                className="!px-3.5 !py-1.5 !text-xs sm:!px-[18px] sm:!py-2.5 sm:!text-sm whitespace-nowrap"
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
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:text-primary-red hover:bg-primary-lightred/40 transition-colors shrink-0"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <div className="w-5 h-4 flex flex-col justify-between items-center relative">
              <motion.span
                animate={mobileOpen ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }}
                transition={{ duration: 0.2 }}
                className="w-5 h-0.5 bg-current rounded-full block origin-center"
              />
              <motion.span
                animate={mobileOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.15 }}
                className="w-5 h-0.5 bg-current rounded-full block"
              />
              <motion.span
                animate={mobileOpen ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }}
                transition={{ duration: 0.2 }}
                className="w-5 h-0.5 bg-current rounded-full block origin-center"
              />
            </div>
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
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden bg-white/95 backdrop-blur-xl border-t border-surface-border shadow-xl overflow-hidden px-4 sm:px-5 py-4 space-y-3"
          >
            <motion.div
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.04 } },
              }}
              className="flex flex-col gap-1"
            >
              {links.map((link) => {
                const active =
                  link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);
                return (
                  <motion.div
                    key={link.to}
                    variants={{
                      hidden: { opacity: 0, x: -12 },
                      show: { opacity: 1, x: 0 },
                    }}
                  >
                    <Link
                      to={link.to}
                      onClick={() => setMobileOpen(false)}
                      className={`px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-between ${
                        active ? "bg-primary-lightred text-primary-red font-bold" : "text-slate-700 hover:bg-surface-soft"
                      }`}
                    >
                      <span>{link.label}</span>
                      {active && <span className="w-2 h-2 rounded-full bg-primary-red" />}
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>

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
