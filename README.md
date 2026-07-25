# Shreeji Institute — React Website

A complete React + Tailwind CSS implementation matching the Figma design:
https://www.figma.com/design/Me6WpR2ucCTU7ploC7bXPV

## Pages
- `/` — Home
- `/about` — About Us
- `/courses` — Courses (8 courses)
- `/courses/:slug` — Course Detail (dynamic, works for all 8 courses)
- `/register` — Registration form + success screen
- `/gallery` — Gallery with masonry grid + category filters
- `/contact` — Contact form + info + success state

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
    Navbar.jsx       # shared nav with logo, active link highlighting
    Footer.jsx        # shared footer
    Button.jsx        # variant-based button (primary/outline/white/ghostOnRed)
    CourseCard.jsx     # course grid card
  pages/
    Home.jsx
    About.jsx
    Courses.jsx
    CourseDetail.jsx   # dynamic route, reads course by slug from data/courses.js
    Registration.jsx
    Gallery.jsx
    Contact.jsx
  data/
    courses.js         # all 8 courses, benefits, faqs, reviews — edit here to update content
  App.jsx              # React Router routes
  main.jsx             # entry point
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

## Notes


- All course content (name, price, curriculum, duration, etc.) lives in `src/data/courses.js`.
  Add a new course there and it automatically gets a working detail page at `/courses/your-slug`.
- Image placeholders are solid-color divs — replace them with real `<img>` tags where marked.
- Forms are client-side only (no backend wired up) — `onSubmit` handlers show the success
  states from the design; connect them to your API/email service as needed.
