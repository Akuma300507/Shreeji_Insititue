import { useState, useEffect } from "react";
import { apiGet, apiPut, apiPost, getAuthToken } from "./apiClient.js";
import { images } from "../data/images.js";
import {
  courses as defaultCourses,
  benefits as defaultBenefits,
  reviews as defaultReviews,
} from "../data/courses.js";
import {
  commerceBatches as defaultBatches,
  commerceSubjectFaculty as defaultCommFaculty,
  toppers as defaultToppers,
} from "../data/commerce.js";

const STORAGE_KEY = "shreeji_site_content";
const contentBus = new EventTarget();
const EVENT_NAME = "shreeji_content_change";
let serverContentFetched = false;
let serverFetchPromise = null;

export async function refreshSiteContentFromServer(force = false) {
  if (!force && serverFetchPromise) return serverFetchPromise;
  serverFetchPromise = apiGet("/site-content")
    .then((res) => {
      serverContentFetched = true;
      if (res && res.content) {
        const merged = sanitizeContent(mergeDeep(DEFAULT_SITE_CONTENT, res.content));
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        contentBus.dispatchEvent(new Event(EVENT_NAME));
        return merged;
      }
      return getSiteContent();
    })
    .catch((err) => {
      console.warn("Could not fetch site content from server, using cached content:", err.message);
      return getSiteContent();
    });
  return serverFetchPromise;
}

export const DEFAULT_SITE_CONTENT = {
  home: {
    hero: {
      badge: "★ Shaping Careers Since 2010",
      title: "Build Your Future With Skills That Matter",
      description:
        "Shreeji Institute blends industry-driven curriculum, expert mentorship, and hands-on training to turn ambition into real, career-ready expertise.",
      bannerImage: images.heroBanner,
    },
    stats: [
      ["12,000+", "Students"],
      ["8+", "Courses"],
      ["15+", "Years of Excellence"],
      ["25+", "Faculty"],
    ],
    whyItems: [
      ["Industry-Expert Faculty", "Learn from mentors with real-world experience across top companies."],
      ["Hands-On Live Projects", "Apply concepts immediately through practical, project-based learning."],
      ["Practical Skill Training", "Master industry-standard tools with real-world case studies and exercises."],
      ["100% Offline Classroom Training", "Learn with in-person mentor guidance and dedicated computer lab practice."],
    ],
    testimonials: [
      ["Priya Sharma", "Web Development Graduate", "The hands-on projects gave me a strong portfolio and deep understanding of modern web stacks.", images.testimonials["Priya Sharma"]],
      ["Raj Patel", "Data Science Graduate", "Faculty support was outstanding — every doubt was cleared with patience and real examples.", images.testimonials["Raj Patel"]],
      ["Ananya Mehta", "Digital Marketing Graduate", "The mentor feedback and practical assignments helped me build real-world marketing skills.", images.testimonials["Ananya Mehta"]],
    ],
    news: [
      ["New Batch", "Advanced React JS Batch Starting Aug 5", "Enrollment is now open for our accelerated React specialization track.", images.news["Advanced React JS Batch Starting Aug 5"]],
      ["Event", "Annual Tech Symposium 2026 Announced", "Join industry leaders for a day of talks, workshops, and networking.", images.news["Annual Tech Symposium 2026 Announced"]],
      ["Achievement", "Excellence in Data Science Cohort", "Our latest Data Science batch successfully delivered comprehensive capstone projects.", images.news["Excellence in Data Science Cohort"]],
    ],
  },

  about: {
    hero: {
      badge: "ABOUT SHREEJI INSTITUTE",
      title: "Empowering Ambition Since 2010",
      subtitle: "A story of relentless focus on quality education, mentorship, and student success.",
    },
    intro: {
      badge: "WHO WE ARE",
      heading: "Practical Education for Real-World Success",
      p1: "Founded in 2010, Shreeji Institute began with a simple belief: education should prepare you for the real world. Over the past 16 years, we've grown into a premier learning hub with modern computer labs, certified commerce faculty, and a proven track record of student achievement.",
      p2: "We believe in hands-on learning, small batch sizes, and individual attention so every student gains the confidence to excel in board exams and professional careers.",
      image: images.aboutIntro,
    },
    director: {
      name: "Mr. Rajesh Trivedi",
      role: "Founder & Academic Director",
      quote: "Our mission has always been simple: provide every student with the tools, guidance, and confidence they need to build an exceptional future. Seeing our graduates lead in industry and academics is our greatest reward.",
      image: images.directorPortrait,
    },
    milestones: [
      ["2010", "Institute Founded", "Started with 2 courses and a vision for practical education."],
      ["2015", "Campus Expansion", "Opened our dedicated computer labs and expanded faculty."],
      ["2019", "5,000 Graduates", "Crossed 5,000 successfully certified graduates."],
      ["2023", "Lab Upgrade", "Equipped modern high-speed computer labs for offline hands-on training."],
      ["2026", "12,000+ Students", "Recognized as a leading regional training institute."],
    ],
    faculty: [
      ["Neha Kapoor", "Web Development Lead", "8+ yrs @ Infosys", images.faculty["Neha Kapoor"]],
      ["Amit Verma", "Data Science Head", "Ex-Data Scientist, TCS", images.faculty["Amit Verma"]],
      ["Sonal Desai", "Design Faculty", "Freelance UI/UX, 6+ yrs", images.faculty["Sonal Desai"]],
      ["Rohit Nair", "Digital Marketing Lead", "Growth Marketer, 7+ yrs", images.faculty["Rohit Nair"]],
    ],
    achievements: [
      ["Best Institute Award", "Regional Excellence in Education, 2024"],
      ["ISO Certified", "Quality-assured training standards"],
      ["15+ Years Experience", "Delivering educational excellence"],
      ["4.9/5 Rating", "Average student satisfaction score"],
    ],
    campusHighlights: [
      { label: "Computer Lab", image: images.campusHighlights?.["Computer Lab"] || "https://picsum.photos/seed/shreeji-lab/500/500" },
      { label: "Seminar Hall", image: images.campusHighlights?.["Seminar Hall"] || "https://picsum.photos/seed/shreeji-seminar/500/400" },
      { label: "Library Corner", image: images.campusHighlights?.["Library Corner"] || "https://picsum.photos/seed/shreeji-library/500/500" },
      { label: "Cafeteria", image: images.campusHighlights?.["Cafeteria"] || "https://picsum.photos/seed/shreeji-cafeteria/500/400" },
    ],
  },

  commerce: {
    hero: {
      badge: "COMMERCE CLASSES · 11th & 12th (GSEB)",
      title: "Board Exam Success Starts Here",
      subtitle: "Focused, exam-oriented coaching in Accounts, Economics, OCM, and Statistics — built around the GSEB board syllabus.",
    },
    stats: [
      { value: "98%", label: "Latest Board Pass Rate" },
      { value: "15+", label: "Years of Coaching" },
      { value: "500+", label: "Commerce Students Guided" },
    ],
    batches: defaultBatches.map((b) => ({
      ...b,
      subjectsText: Array.isArray(b.subjects) ? b.subjects.join(", ") : b.subjects,
      timings: b.timings || [
        "Morning: 7:00 AM – 9:00 AM",
        "Afternoon: 12:00 PM – 2:00 PM",
        "Evening: 5:00 PM – 7:00 PM",
      ],
      timingsText: Array.isArray(b.timings)
        ? b.timings.join("\n")
        : "Morning: 7:00 AM – 9:00 AM\nAfternoon: 12:00 PM – 2:00 PM\nEvening: 5:00 PM – 7:00 PM",
    })),
    faculty: defaultCommFaculty.map((f) => ({
      ...f,
      image: images.commerceFaculty[f.name] || images.directorPortrait,
    })),
    toppers: defaultToppers.map((t) => ({
      ...t,
      image: images.toppers[t.name] || images.heroBanner,
    })),
    whatsIncluded: {
      badge: "WHAT'S INCLUDED",
      title: "Everything Needed for Board Success",
      items: [
        ["Weekly Unit Tests", "Regular testing to track progress against the syllabus."],
        ["GSEB Paper Practice", "Previous years' board papers solved and reviewed in class."],
        ["Study Notes Included", "Comprehensive subject-wise notes and worksheets."],
        ["Mock Board Exams", "Full-length mock exams with rank lists before finals."],
      ],
    },
  },

  courses: {
    hero: {
      badge: "OUR COURSES",
      title: "Courses Built For Real Careers",
      subtitle: "Industry-aligned programs with mentorship, hands-on projects, and practical training built in.",
    },
    list: defaultCourses.map((c) => ({
      ...c,
      image: images.courses[c.slug] || `https://picsum.photos/seed/course-${c.slug}/600/400`,
      bannerImage: images.courseBanner ? images.courseBanner(c.slug) : `https://picsum.photos/seed/banner-${c.slug}/900/600`,
      modulesText: Array.isArray(c.modules) ? c.modules.join("\n") : c.modules,
      timings: c.timings || [
        "Morning: 8:00 AM – 10:00 AM",
        "Afternoon: 2:00 PM – 4:00 PM",
        "Evening: 6:00 PM – 8:00 PM",
      ],
      timingsText: Array.isArray(c.timings)
        ? c.timings.join("\n")
        : "Morning: 8:00 AM – 10:00 AM\nAfternoon: 2:00 PM – 4:00 PM\nEvening: 6:00 PM – 8:00 PM",
    })),
    benefits: defaultBenefits || [
      "Live Mentor Sessions",
      "5+ Portfolio Projects",
      "Certificate on Completion",
      "Practical Lab Training",
      "Lifetime Community Access",
      "Resume & Interview Prep",
    ],
    reviews: defaultReviews || [
      { name: "Karan Joshi", quote: "The curriculum is spot-on with what companies actually want. Landed an internship mid-course." },
      { name: "Simran Kaur", quote: "Instructors explain everything clearly and are always available for doubts after class." },
      { name: "Yash Trivedi", quote: "Building real projects instead of just watching videos made all the difference for me." },
    ],
  },

  gallery: {
    hero: {
      badge: "GALLERY",
      title: "Moments From Campus Life",
    },
    items: [
      { title: "Independence Day", category: "Festivals", heightClass: "h-64", image: images.gallery["Independence Day"] },
      { title: "Republic Day", category: "Festivals", heightClass: "h-80", image: images.gallery["Republic Day"] },
      { title: "Diwali Celebrations", category: "Festivals", heightClass: "h-56", image: images.gallery["Diwali Celebrations"] },
      { title: "Navratri Night", category: "Festivals", heightClass: "h-72", image: images.gallery["Navratri Night"] },
      { title: "Raksha Bandhan", category: "Festivals", heightClass: "h-60", image: images.gallery["Raksha Bandhan"] },
      { title: "Holi Colors", category: "Festivals", heightClass: "h-76", image: images.gallery["Holi Colors"] },
      { title: "Annual Function", category: "Events", heightClass: "h-72", image: images.gallery["Annual Function"] },
      { title: "Tech Seminar", category: "Workshops", heightClass: "h-60", image: images.gallery["Tech Seminar"] },
      { title: "Coding Workshop", category: "Workshops", heightClass: "h-80", image: images.gallery["Coding Workshop"] },
      { title: "Classroom Session", category: "Campus", heightClass: "h-64", image: images.gallery["Classroom Session"] },
      { title: "Computer Lab", category: "Campus", heightClass: "h-56", image: images.gallery["Computer Lab"] },
      { title: "Cultural Event", category: "Events", heightClass: "h-76", image: images.gallery["Cultural Event"] },
      { title: "Awards Ceremony", category: "Awards", heightClass: "h-72", image: images.gallery["Awards Ceremony"] },
      { title: "Students Learning", category: "Campus", heightClass: "h-60", image: images.gallery["Students Learning"] },
      { title: "Campus View", category: "Campus", heightClass: "h-80", image: images.gallery["Campus View"] },
    ],
  },

  contact: {
    hero: {
      badge: "GET IN TOUCH",
      title: "We'd Love to Hear From You",
      subtitle: "Questions about courses, admissions, or campus visits? Reach out anytime.",
    },
    cards: [
      ["Visit Us", "123 Education Road,\nSurat, Gujarat 395007"],
      ["Call Us", "+91 98765 43210\n+91 91234 56789"],
      ["Email Us", "info@shreejiinstitute.edu\nadmissions@shreejiinstitute.edu"],
      ["Working Hours", "Mon–Sat: 9:00 AM–7:00 PM\nSunday: Closed"],
    ],
    mapPreview: images.mapPreview,
  },

  footer: {
    aboutSnippet:
      "Premium, industry-driven education empowering students with real-world, career-ready skills.",
    address: "123 Education Road, Surat, Gujarat",
    phone: "+91 98765 43210",
    email: "info@shreejiinstitute.edu",
    accreditations: [
      "ISO 9001:2015 Certified",
      "MSME Registered",
      "Govt. Recognized Institute",
      "Certified Instructors",
    ],
    socials: {
      fb: "https://facebook.com",
      ig: "https://instagram.com",
      li: "https://linkedin.com",
      yt: "https://youtube.com",
    },
    copyright: "© 2026 Shreeji Institute. All rights reserved.",
  },

  whatsapp: {
    enabled: true,
    phone: "919876543210",
    defaultMessage: "Hello! I am interested in courses at Shreeji Institute.",
    tooltip: "Chat on WhatsApp",
  },
};

/** Deep merge loaded data with defaults so newly added schema keys don't break existing saved settings */
function mergeDeep(target, source) {
  if (!source) return target;
  const output = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === "object" &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === "object" &&
      !Array.isArray(target[key])
    ) {
      output[key] = mergeDeep(target[key], source[key]);
    } else {
      output[key] = source[key];
    }
  }
  return output;
}

/** Sanitizes loaded or saved content so legacy cached placement strings never leak into the UI */
function sanitizeContent(data) {
  if (!data || typeof data !== "object") return data;
  const cleaned = JSON.parse(JSON.stringify(data));

  if (cleaned.home) {
    if (cleaned.home.hero && cleaned.home.hero.description) {
      cleaned.home.hero.description = cleaned.home.hero.description.replace(
        /placement-ready expertise/gi,
        "career-ready expertise"
      );
    }
    if (Array.isArray(cleaned.home.stats)) {
      cleaned.home.stats = cleaned.home.stats.map((s) => {
        if (Array.isArray(s) && (s[1] === "Placements" || s[1] === "Placement Rate")) {
          return ["15+", "Years of Excellence"];
        }
        return s;
      });
    }
    if (Array.isArray(cleaned.home.whyItems)) {
      cleaned.home.whyItems = cleaned.home.whyItems.map((item) => {
        if (
          Array.isArray(item) &&
          (item[0]?.includes("Placement") ||
            item[1]?.includes("placement") ||
            item[1]?.includes("hiring"))
        ) {
          return [
            "Practical Skill Training",
            "Master industry-standard tools with real-world case studies and exercises.",
          ];
        }
        if (
          Array.isArray(item) &&
          (item[0]?.includes("Flexible Learning") ||
            item[1]?.includes("online") ||
            item[1]?.includes("hybrid"))
        ) {
          return [
            "100% Offline Classroom Training",
            "Learn with in-person mentor guidance and dedicated computer lab practice.",
          ];
        }
        return item;
      });
    }
    if (Array.isArray(cleaned.home.testimonials)) {
      cleaned.home.testimonials = cleaned.home.testimonials.map((t) => {
        if (Array.isArray(t)) {
          let [name, role, quote, img] = t;
          quote = (quote || "")
            .replace(
              /Shreeji's placement cell connected me directly with recruiters\. I got placed within a month\./gi,
              "The mentor feedback and practical assignments helped me build real-world marketing skills."
            )
            .replace(
              /landed me a job before I even finished the course\./gi,
              "built my confidence to create real-world web applications."
            );
          return [name, role, quote, img];
        }
        return t;
      });
    }
    if (Array.isArray(cleaned.home.news)) {
      cleaned.home.news = cleaned.home.news.map((n) => {
        if (Array.isArray(n) && (n[1]?.includes("Placement") || n[2]?.includes("placement"))) {
          return [
            "Achievement",
            "Excellence in Data Science Cohort",
            "Our latest Data Science batch successfully delivered comprehensive capstone projects.",
            images.news["Excellence in Data Science Cohort"] || n[3],
          ];
        }
        return n;
      });
    }
  }

  if (cleaned.about) {
    if (cleaned.about.director?.quote) {
      cleaned.about.director.quote = cleaned.about.director.quote.replace(
        /alumni/gi,
        "graduates"
      );
    }
    if (Array.isArray(cleaned.about.milestones)) {
      cleaned.about.milestones = cleaned.about.milestones.map((m) => {
        if (Array.isArray(m) && (m[1]?.includes("Alumni") || m[2]?.includes("placed"))) {
          return ["2019", "5,000 Graduates", "Crossed 5,000 successfully certified graduates."];
        }
        if (Array.isArray(m) && (m[1]?.includes("Digital Transformation") || m[2]?.includes("hybrid"))) {
          return ["2023", "Lab Upgrade", "Equipped modern high-speed computer labs for offline hands-on training."];
        }
        return m;
      });
    }
    if (Array.isArray(cleaned.about.achievements)) {
      cleaned.about.achievements = cleaned.about.achievements.map((a) => {
        if (Array.isArray(a) && (a[0]?.includes("Hiring Partners") || a[1]?.includes("recruiter"))) {
          return ["15+ Years Experience", "Delivering educational excellence"];
        }
        return a;
      });
    }
    if (!Array.isArray(cleaned.about.campusHighlights) || cleaned.about.campusHighlights.length === 0) {
      cleaned.about.campusHighlights = DEFAULT_SITE_CONTENT.about.campusHighlights;
    }
  }

  if (cleaned.courses) {
    delete cleaned.courses.filters;
    if (cleaned.courses.hero?.subtitle) {
      cleaned.courses.hero.subtitle = cleaned.courses.hero.subtitle.replace(
        /placement support/gi,
        "practical training"
      );
    }
    if (Array.isArray(cleaned.courses.list)) {
      cleaned.courses.list = cleaned.courses.list.map((c) => {
        const { fees, oldFees, mode, ...rest } = c;
        if (!rest.timings || !Array.isArray(rest.timings) || rest.timings.length === 0) {
          rest.timings = [
            "Morning: 8:00 AM – 10:00 AM",
            "Afternoon: 2:00 PM – 4:00 PM",
            "Evening: 6:00 PM – 8:00 PM",
          ];
        }
        return rest;
      });
    }
    if (!Array.isArray(cleaned.courses.benefits) || cleaned.courses.benefits.length === 0) {
      cleaned.courses.benefits = DEFAULT_SITE_CONTENT.courses.benefits;
    }
    if (!Array.isArray(cleaned.courses.reviews) || cleaned.courses.reviews.length === 0) {
      cleaned.courses.reviews = DEFAULT_SITE_CONTENT.courses.reviews;
    }
  }

  if (cleaned.gallery) {
    delete cleaned.gallery.categories;
  }

  if (cleaned.commerce) {
    if (Array.isArray(cleaned.commerce.batches)) {
      cleaned.commerce.batches = cleaned.commerce.batches.map((b) => {
        const { fees, seats, ...rest } = b;
        if (!rest.timings || !Array.isArray(rest.timings) || rest.timings.length === 0) {
          rest.timings = [
            "Morning: 7:00 AM – 9:00 AM",
            "Afternoon: 12:00 PM – 2:00 PM",
            "Evening: 5:00 PM – 7:00 PM",
          ];
        }
        return rest;
      });
    }
    if (!cleaned.commerce.whatsIncluded || !Array.isArray(cleaned.commerce.whatsIncluded.items)) {
      cleaned.commerce.whatsIncluded = DEFAULT_SITE_CONTENT.commerce.whatsIncluded;
    }
  }

  if (cleaned.contact) {
    delete cleaned.contact.faqs;
  }

  if (cleaned.footer && Array.isArray(cleaned.footer.accreditations)) {
    cleaned.footer.accreditations = cleaned.footer.accreditations.map((acc) => {
      if (typeof acc === "string" && acc.includes("Hiring Partners")) {
        return "Certified Instructors";
      }
      return acc;
    });
  }

  return cleaned;
}

export function getSiteContent() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    const parsed = JSON.parse(raw);
    return sanitizeContent(mergeDeep(DEFAULT_SITE_CONTENT, parsed));
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveSiteContent(content) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    contentBus.dispatchEvent(new Event(EVENT_NAME));
    if (getAuthToken()) {
      apiPut("/site-content", { content }).catch((err) =>
        console.error("Failed to sync site content to MongoDB:", err.message)
      );
    }
    return true;
  } catch (err) {
    console.error("Failed to save site content:", err);
    return false;
  }
}

export async function saveSiteContentToServer(content) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
  contentBus.dispatchEvent(new Event(EVENT_NAME));
  await apiPut("/site-content", { content });
  return true;
}

export function resetSiteContent() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    contentBus.dispatchEvent(new Event(EVENT_NAME));
    if (getAuthToken()) {
      apiPost("/site-content/reset", {}).catch((err) =>
        console.error("Failed to reset site content in MongoDB:", err.message)
      );
    }
    return DEFAULT_SITE_CONTENT;
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

/** Hook to listen to site content changes reactively across all site pages */
export function useSiteContent() {
  const [content, setContent] = useState(() => getSiteContent());

  useEffect(() => {
    const handleUpdate = () => {
      setContent(getSiteContent());
    };
    contentBus.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    if (!serverContentFetched) {
      refreshSiteContentFromServer();
    }
    return () => {
      contentBus.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const updateSection = (sectionKey, newSectionData) => {
    const current = getSiteContent();
    const updated = {
      ...current,
      [sectionKey]: {
        ...current[sectionKey],
        ...newSectionData,
      },
    };
    saveSiteContent(updated);
  };

  return {
    content,
    saveContent: saveSiteContent,
    updateSection,
    resetDefaults: resetSiteContent,
  };
}

/** Returns the active computer courses list from dynamic site content, falling back to defaultCourses */
export function getDynamicComputerCourses() {
  try {
    const content = getSiteContent();
    if (content?.courses?.list && Array.isArray(content.courses.list) && content.courses.list.length > 0) {
      return content.courses.list;
    }
  } catch {
    // fallback
  }
  return defaultCourses;
}

/** Reactive hook to get active computer courses list */
export function useDynamicComputerCourses() {
  const { content } = useSiteContent();
  if (content?.courses?.list && Array.isArray(content.courses.list) && content.courses.list.length > 0) {
    return content.courses.list;
  }
  return defaultCourses;
}

/** Returns active commerce classes/batches from dynamic site content, falling back to defaultBatches */
export function getDynamicCommerceBatches() {
  try {
    const content = getSiteContent();
    if (content?.commerce?.batches && Array.isArray(content.commerce.batches) && content.commerce.batches.length > 0) {
      return content.commerce.batches;
    }
  } catch {
    // fallback
  }
  return defaultBatches;
}

/** Reactive hook to get active commerce classes/batches list */
export function useDynamicCommerceBatches() {
  const { content } = useSiteContent();
  if (content?.commerce?.batches && Array.isArray(content.commerce.batches) && content.commerce.batches.length > 0) {
    return content.commerce.batches;
  }
  return defaultBatches;
}


