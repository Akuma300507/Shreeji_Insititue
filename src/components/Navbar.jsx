import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "./Button.jsx";
import logo from "../assets/logo.svg";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Courses", to: "/courses" },
  { label: "Commerce Classes", to: "/commerce-classes" },
  { label: "Gallery", to: "/gallery" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 bg-white border-b border-surface-border"
    >
      <nav className="max-w-[1440px] mx-auto flex items-center justify-between px-6 md:px-10 lg:px-20 py-5">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <motion.img
            src="Symbol.jpg"
            alt="Shreeji Institute logo"
            className="w-[38px] h-[38px] rounded-[11px]"
            whileHover={{ rotate: -8, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          />
          <span className="font-body font-semibold text-xl text-primary-red">
            Shreeji Institute
          </span>
        </Link>

        {/* Links */}
        <ul className="hidden md:flex items-center gap-6 lg:gap-8">
          {links.map((link) => {
            const active =
              link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);
            return (
              <li key={link.to} className="relative">
                <Link
                  to={link.to}
                  className={`text-[15px] font-medium transition-colors ${
                    active ? "text-primary-red" : "text-text-body hover:text-primary-red"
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

        <div className="flex items-center gap-3">
          {user ? (
            // Logged-in users don't need "Book Meeting" or the login link —
            // send them straight back to their portal instead.
            <Button
              as={Link}
              to={user.role === "teacher" ? "/teacher" : "/student"}
              variant="primary"
              size="sm"
            >
              Go to Dashboard
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden lg:block text-[14px] font-medium text-text-body hover:text-primary-red"
              >
                Commerce Classes Login
              </Link>
              <Button as={Link} to="/register" variant="primary" size="sm">
                Book Meeting
              </Button>
            </>
          )}
        </div>
      </nav>
    </motion.header>
  );
}
