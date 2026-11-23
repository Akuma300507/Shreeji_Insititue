import React from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.svg";
import { useSiteContent } from "../services/siteContentService.js";

export default function Footer() {
  const { content } = useSiteContent();
  const contact = content.contact || {};
  const cards = contact.cards || [];
  const address = cards[0]?.[1] || "123 Education Road, Surat, Gujarat 395007";
  const phone = cards[1]?.[1] || "+91 98765 43210";
  const email = cards[2]?.[1]?.split("\n")[0] || "info@shreejiinstitute.edu";

  return (
    <footer className="bg-slate-900 text-white border-t border-slate-800 antialiased">
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 lg:px-16 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Column 1: Brand & Bio */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-12 h-12 rounded-xl bg-white p-1.5 shadow-sm">
                <img src={logo} alt="Shreeji Institute" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="font-heading font-bold text-lg text-white leading-tight">
                  Shreeji Institute
                </span>
                <span className="text-xs text-primary-lightred font-semibold">
                  Commerce &amp; Computer Education
                </span>
              </div>
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Shreeji Institute offers premier academic coaching for 11th &amp; 12th Commerce (GSEB/CBSE) and industry-certified IT technology programs with practical mentorship and career-building skills.
            </p>

            <div className="pt-2 flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                Admissions Open 2026-2027
              </span>
            </div>
          </div>

          {/* Column 2: Academic Programs */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Academic Programs
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/commerce-classes" className="hover:text-white transition-colors">
                  11th Commerce (GSEB / CBSE)
                </Link>
              </li>
              <li>
                <Link to="/commerce-classes" className="hover:text-white transition-colors">
                  12th Commerce Board Coaching
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white transition-colors">
                  Full Stack Web Development
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white transition-colors">
                  Python &amp; Software Programming
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-primary-lightred hover:underline font-semibold">
                  Online Registration Portal &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Institute & Portals */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Institute
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-white transition-colors">
                  Campus Gallery
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us &amp; Inquiries
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Student Portal Login
                </Link>
              </li>
              <li>
                <Link to="/staff/login" className="hover:text-white transition-colors">
                  Staff Member Portal
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Hours */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Contact Office
            </h4>
            <div className="space-y-2 text-xs text-slate-400 leading-relaxed">
              <p className="flex items-start gap-2">
                <span>📍</span>
                <span>{address.replace("\n", ", ")}</span>
              </p>
              <p className="flex items-center gap-2">
                <span>📞</span>
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:text-white transition-colors">
                  {phone.split("\n")[0]}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <span>✉️</span>
                <a href={`mailto:${email}`} className="hover:text-white transition-colors break-all">
                  {email}
                </a>
              </p>
              <p className="flex items-center gap-2 pt-1 text-slate-400">
                <span>🕒</span>
                <span>Mon–Sat: 8:00 AM – 7:30 PM</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Shreeji Institute. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-slate-400 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/contact" className="hover:text-slate-400 transition-colors">
              Terms of Admission
            </Link>
            <Link to="/login" className="hover:text-slate-400 transition-colors">
              Student Access
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
