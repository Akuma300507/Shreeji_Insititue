# Shreeji Institute — React Website

A complete React + Tailwind CSS implementation matching the Figma design:
https://www.figma.com/design/Me6WpR2ucCTU7ploC7bXPV

## Pages
- `/` — Home
- `/about` — About Us
- `/courses` — Courses (8 courses)
- `/courses/:slug` — Course Detail (dynamic, works for all 8 courses)
- `/commerce-classes` — 11th/12th Commerce coaching (batches, toppers, faculty)
- `/register` — registration chooser (Computer Courses vs Commerce Classes)
- `/register/computer` — Computer Courses registration form (course pre-fills from `?course=slug`)
- `/register/commerce` — Commerce Classes registration form (batch pre-fills from `?batch=id`)
- `/gallery` — Gallery with masonry grid + category filters
- `/contact` — Contact form + info + success state
- `/login` — Student/Teacher portal login (see "Student/Teacher Portal" section below)
- `/student/*` — Student dashboard (protected)
- `/teacher/*` — Teacher dashboard (protected)

## Setup

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173).

To build for production:
```bash
npm run build
```

## Structure

```
src/
  components/
    Navbar.jsx, Footer.jsx, Button.jsx, CourseCard.jsx
    AlumniWall.jsx, WhatsAppFloat.jsx, ErrorBoundary.jsx, ProtectedRoute.jsx
    Reveal.jsx, Stagger.jsx, AnimatedCounter.jsx, PageTransition.jsx  # animation helpers
    dashboard/
      DashboardLayout.jsx   # sidebar shell shared by student + teacher portals
      StatCard.jsx, ProgressCircle.jsx, ProgressBar.jsx, AttendanceCalendar.jsx
  context/
    AuthContext.jsx          # local login/session (see Portal section below)
  services/
    localDataService.js      # ALL portal data reads/writes live here (no backend)
  pages/
    Home.jsx, About.jsx, Courses.jsx, CourseDetail.jsx, CommerceClasses.jsx,
    RegistrationChooser.jsx, RegistrationComputer.jsx, RegistrationCommerce.jsx,
    Gallery.jsx, Contact.jsx
    auth/
      Login.jsx, PortalRedirect.jsx
    student/
      StudentDashboardHome.jsx, StudentTimetable.jsx, StudentAnnouncements.jsx,
      StudentResults.jsx, StudentAttendance.jsx, StudentFiles.jsx, StudentProfile.jsx
    teacher/
      TeacherDashboardHome.jsx, TeacherStudents.jsx, TeacherAttendance.jsx,
      TeacherMarks.jsx, TeacherTimetable.jsx, TeacherAnnouncements.jsx, TeacherFiles.jsx
  data/
    courses.js, commerce.js, alumni.js, images.js   # edit these to change site content
  App.jsx              # React Router routes
  main.jsx             # entry point (wraps app in ErrorBoundary + AuthProvider)
  index.css            # Tailwind directives
```

## Design tokens (tailwind.config.js)

- `primary.red` #B4131C — main brand color
- `primary.darkred` #5F060A — dark sections (hero banners, stats band)
- `primary.lightred` #FBE6E5 — soft accent backgrounds
- `surface.soft` #F6F4F3 — section backgrounds
- `text.heading` / `text.body` / `text.muted` — typography colors
- Fonts: **Poppins** (headings) and **Inter** (body), loaded via Google Fonts in `index.html`

## Animations

The site now uses [Framer Motion](https://www.framer.com/motion/) throughout for a more
attractive, alive feel:

- **Page transitions** — every route fades/slides in on navigation (`PageTransition.jsx`)
- **Scroll reveals** — sections fade + slide up as you scroll to them (`Reveal.jsx`)
- **Staggered grids** — cards in grids (Why Choose Us, testimonials, courses, gallery, faculty,
  FAQs, etc.) animate in one-by-one instead of all at once (`Stagger.jsx` / `StaggerItem`)
- **Animated counters** — stat numbers (12,000+ Students, 96% Placement, etc.) count up from 0
  when scrolled into view (`AnimatedCounter.jsx`)
- **Hover interactions** — cards lift on hover, images zoom subtly, buttons scale on
  hover/tap, the navbar's active-link underline slides smoothly between pages
- **Success screens** — the Registration and Contact success states animate in with a
  spring-scaled checkmark

All animation logic lives in `src/components/Reveal.jsx`, `Stagger.jsx`,
`AnimatedCounter.jsx`, and `PageTransition.jsx` — reuse these in any new section you add.

## Images & Logo


- **Logo**: `src/assets/logo.svg` — a simple graduation-cap mark in brand red. Used in
  `Navbar.jsx` and `Footer.jsx`. Replace this file with your real logo (keep the filename,
  or update the two imports) whenever you have one.
- **Photos**: every image across the site is defined in one place, `src/data/images.js`,
  using [Picsum](https://picsum.photos) — a free stock-photo placeholder service. Each image
  has a fixed "seed" so it stays the same photo every time you reload (not random).
  **To use your real photography**: open `src/data/images.js` and replace any URL with your
  own image path (e.g. `/images/hero.jpg` after adding it to a `public/images/` folder) or
  your own hosted URL. Every page/component imports from this file, so you only edit images
  in one spot.

## Student/Teacher Portal — How It Works (No Backend Required)

The Student and Teacher Portal runs entirely in the browser using `localStorage` —
there's **no Firebase, no server, and no setup needed**. Just `npm install` and
`npm run dev`, then go to `/login`.

### Demo accounts (built in automatically on first run)

| Role    | Email                  | Password     |
|---------|-------------------------|--------------|
| Student | student@shreeji.com     | student123   |
| Teacher | teacher@shreeji.com     | teacher123   |

The Login page has "Fill Student Login" / "Fill Teacher Login" buttons that
auto-fill these for quick testing. Demo data (a sample student, timetable,
announcements, test results, and attendance) is seeded automatically the first
time the app runs in a browser.

### How teachers add real students

Log in as the teacher demo account → **Students** → **+ Add Student**. Fill in
their details, and optionally set a **Login Email + Password** right there in
the same form — this creates their portal login instantly, no external setup
step required. They can then log in immediately with those credentials.

### Important limitations — please read

This is a **local-only, browser-based data store**, meant for demos, previews,
and single-device use:

- **Data lives only in the browser it was created in.** It does NOT sync across
  devices — a teacher's laptop and a student's phone are separate, isolated
  copies. Attendance marked by a teacher will only show for a student logged in
  on the *same browser*.
- **Clearing site data/cache wipes everything.** There's no cloud backup.
- **Not secure.** Passwords are stored in plain text in `localStorage`. Anyone
  with access to that browser's dev tools can read them. Do not use this for
  real student data in production — see below.
- **Uploaded files** are stored as base64 text inside `localStorage`, which has
  a small size cap (typically 5-10MB total per browser). Fine for a couple of
  small PDFs; not real file hosting.

### Moving to a real backend later

Every page in the portal calls functions from **one file**:
`src/services/localDataService.js`. When you're ready for a real multi-device,
secure system, replace the internals of that file with calls to a real backend
(Firebase, Supabase, a custom API, etc.) — the function names and shapes
(`getAllStudents`, `watchAnnouncements`, `addResult`, etc.) can stay the same,
so no page needs to change.

## Commerce Classes

`/commerce-classes` — a new dedicated page for the 11th/12th GSEB commerce coaching side
of the institute (separate from the computer courses). Batch cards, board result stats,
topper highlights, and subject faculty all live in `src/data/commerce.js` — the topper
names/marks in there are **illustrative placeholders**; replace them with your institute's
real results whenever ready.

## Notes


- All course content (name, price, curriculum, duration, etc.) lives in `src/data/courses.js`.
  Add a new course there and it automatically gets a working detail page at `/courses/your-slug`.
- Image placeholders are solid-color divs — replace them with real `<img>` tags where marked.
- Forms are client-side only (no backend wired up) — `onSubmit` handlers show the success
  states from the design; connect them to your API/email service as needed.
