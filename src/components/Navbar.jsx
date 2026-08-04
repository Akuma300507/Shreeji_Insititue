import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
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

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 bg-white border-b border-surface-border"
    >
      <nav className="max-w-[1440px] mx-auto flex items-center justify-between px-4 md:px-6 lg:px-8 py-3">

        {/* Logo + Institute Name */}
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0"
        >
          <motion.img
            src={logo}
            alt="Shreeji Institute logo"
            className="w-[70px] h-[70px] object-contain"
            whileHover={{ rotate: -8, scale: 1.05 }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 15,
            }}
          />

          <div className="flex flex-col justify-center leading-tight">
            <span className="font-body font-semibold text-[19px] text-primary-red">
              Shreeji
            </span>

            <span className="font-body font-semibold text-[19px] text-primary-red whitespace-nowrap">
              Commerce & Computer
            </span>

            <span className="font-body font-semibold text-[19px] text-primary-red">
              Institute
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <ul className="hidden md:flex items-center gap-4 lg:gap-6 ml-6">
          {links.map((link) => {
            const active =
              link.to === "/"
                ? pathname === "/"
                : pathname.startsWith(link.to);

            return (
              <li key={link.to} className="relative">
                <Link
                  to={link.to}
                  className={`whitespace-nowrap text-[14px] lg:text-[15px] font-medium transition-colors ${
                    active
                      ? "text-primary-red"
                      : "text-text-body hover:text-primary-red"
                  }`}
                >
                  {link.label}
                </Link>

                {active && (
                  <motion.div
                    layoutId="navbar-underline"
                    className="absolute -bottom-1.5 left-0 right-0 h-[2px] bg-primary-red rounded-full"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 30,
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        {/* Right Side Buttons */}
        <div className="flex items-center gap-3 ml-5 shrink-0">
          {user ? (
            <Button
              as={Link}
              to={user.role === "staff" ? "/staff" : "/student"}
              variant="primary"
              size="sm"
            >
              Go to Dashboard
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden lg:block whitespace-nowrap text-[14px] font-medium text-text-body hover:text-primary-red transition-colors"
              >
                Login Portal
              </Link>

              <Button
                as={Link}
                to="/register"
                variant="primary"
                size="sm"
              >
                Book Meeting
              </Button>
            </>
          )}
        </div>
      </nav>
    </motion.header>
  );
}