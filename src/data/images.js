// Central place for all image URLs used across the site.
// These use Picsum (picsum.photos) — a free stock-photo placeholder service.
// Each `seed` always returns the SAME image, so the site stays visually
// consistent across reloads. Swap any URL here for your own photography —
// every page reads from this file, so you only need to change it once.

const shot = (seed, w = 800, h = 600) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const images = {
  heroBanner: shot("shreeji-hero", 900, 900),
  aboutIntro: shot("shreeji-about-intro", 900, 720),
  directorPortrait: shot("shreeji-director", 700, 860),

  faculty: {
    "Neha Kapoor": shot("shreeji-faculty-neha", 300, 300),
    "Amit Verma": shot("shreeji-faculty-amit", 300, 300),
    "Sonal Desai": shot("shreeji-faculty-sonal", 300, 300),
    "Rohit Nair": shot("shreeji-faculty-rohit", 300, 300),
  },

  campusHighlights: {
    "Computer Lab": shot("shreeji-lab", 500, 500),
    "Seminar Hall": shot("shreeji-seminar", 500, 400),
    "Library Corner": shot("shreeji-library", 500, 500),
    "Cafeteria": shot("shreeji-cafeteria", 500, 400),
  },

  testimonials: {
    "Priya Sharma": shot("shreeji-t-priya", 200, 200),
    "Raj Patel": shot("shreeji-t-raj", 200, 200),
    "Ananya Mehta": shot("shreeji-t-ananya", 200, 200),
  },

  news: {
    "Advanced React JS Batch Starting Aug 5": shot("shreeji-news-react", 500, 400),
    "Annual Tech Symposium 2026 Announced": shot("shreeji-news-symposium", 500, 400),
    "100% Placement in Data Science Cohort": shot("shreeji-news-placement", 500, 400),
    "Excellence in Data Science Cohort": shot("shreeji-news-placement", 500, 400),
  },

  // Keyed by course slug so CourseCard + CourseDetail both stay consistent
  courses: {
    "web-development": shot("shreeji-course-webdev", 600, 400),
    "react-js": shot("shreeji-course-react", 600, 400),
    "python-programming": shot("shreeji-course-python", 600, 400),
    "java-programming": shot("shreeji-course-java", 600, 400),
    "c-and-cpp": shot("shreeji-course-cpp", 600, 400),
    "data-science": shot("shreeji-course-datascience", 600, 400),
    "graphic-design": shot("shreeji-course-design", 600, 400),
    "digital-marketing": shot("shreeji-course-marketing", 600, 400),
  },
  courseBanner: (slug) => shot(`shreeji-banner-${slug}`, 900, 620),

  gallery: {
    "Independence Day": shot("shreeji-g-independence", 500, 640),
    "Republic Day": shot("shreeji-g-republic", 500, 760),
    "Diwali Celebrations": shot("shreeji-g-diwali", 500, 560),
    "Navratri Night": shot("shreeji-g-navratri", 500, 680),
    "Raksha Bandhan": shot("shreeji-g-rakhi", 500, 600),
    "Holi Colors": shot("shreeji-g-holi", 500, 720),
    "Annual Function": shot("shreeji-g-annual", 500, 680),
    "Tech Seminar": shot("shreeji-g-techsem", 500, 600),
    "Coding Workshop": shot("shreeji-g-codingworkshop", 500, 760),
    "Classroom Session": shot("shreeji-g-classroom", 500, 640),
    "Computer Lab": shot("shreeji-g-complab", 500, 560),
    "Cultural Event": shot("shreeji-g-cultural", 500, 720),
    "Awards Ceremony": shot("shreeji-g-awards", 500, 680),
    "Students Learning": shot("shreeji-g-learning", 500, 600),
    "Campus View": shot("shreeji-g-campusview", 500, 760),
  },

  mapPreview: shot("shreeji-map", 900, 500),

  alumni: {
    "Meera Iyer": shot("shreeji-alumni-meera", 300, 300),
    "Devansh Rao": shot("shreeji-alumni-devansh", 300, 300),
    "Kavya Shah": shot("shreeji-alumni-kavya", 300, 300),
    "Arjun Mehta": shot("shreeji-alumni-arjun", 300, 300),
    "Pooja Nair": shot("shreeji-alumni-pooja", 300, 300),
    "Vivaan Gupta": shot("shreeji-alumni-vivaan", 300, 300),
  },

  commerceFaculty: {
    "Bhavesh Trivedi": shot("shreeji-comm-bhavesh", 300, 300),
    "Falguni Joshi": shot("shreeji-comm-falguni", 300, 300),
    "Mitesh Solanki": shot("shreeji-comm-mitesh", 300, 300),
  },

  toppers: {
    "Student Name 1": shot("shreeji-topper-1", 300, 300),
    "Student Name 2": shot("shreeji-topper-2", 300, 300),
    "Student Name 3": shot("shreeji-topper-3", 300, 300),
  },
};
