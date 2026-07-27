import React from "react";
import { Link } from "react-router-dom";
import { courses } from "../data/courses.js";
import { accreditations } from "../data/alumni.js";
import logo from "../assets/logo.svg";

export default function Footer() {
  return (
    <footer className="bg-text-heading text-white pt-20 pb-8 px-6 md:px-10 lg:px-20">
      <div className="max-w-[1280px] mx-auto flex flex-col gap-12">
        <div className="flex flex-col md:flex-row justify-between gap-12">
          <div className="max-w-xs flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="Shreeji Institute logo" className="w-9 h-9 rounded-[10px]" />
              <span className="font-heading font-semibold text-xl">Shreeji Institute</span>
            </div>
            <p className="text-sm text-white/65 leading-relaxed">
              Premium, industry-driven education empowering students with real-world,
              career-ready skills.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="font-semibold text-[15px]">Quick Links</span>
            {[
              ["Home", "/"],
              ["About Us", "/about"],
              ["Courses", "/courses"],
              ["Commerce Classes", "/commerce-classes"],
              ["Gallery", "/gallery"],
              ["Contact", "/contact"],
              ["Commerce Classes Login", "/login"],
            ].map(([label, to]) => (
              <Link key={to} to={to} className="text-sm text-white/65 hover:text-white">
                {label}
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="font-semibold text-[15px]">Courses</span>
            {courses.slice(0, 4).map((c) => (
              <Link
                key={c.slug}
                to={`/courses/${c.slug}`}
                className="text-sm text-white/65 hover:text-white"
              >
                {c.name}
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-3.5 text-sm text-white/65">
            <span className="font-semibold text-[15px] text-white">Contact</span>
            <span>123 Education Road, Surat, Gujarat</span>
            <span>+91 98765 43210</span>
            <span>info@shreejiinstitute.edu</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {accreditations.map((a) => (
            <span
              key={a}
              className="text-[11px] font-medium text-white/70 border border-white/15 rounded-pill px-3.5 py-2"
            >
              ✓ {a}
            </span>
          ))}
        </div>

        <div className="h-px w-full bg-white/10" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-[13px] text-white/50">
            © 2026 Shreeji Institute. All rights reserved.
          </span>
          <div className="flex items-center gap-4">
            {["FB", "IG", "LI", "YT"].map((s) => (
              <span
                key={s}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-[11px] font-semibold"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
