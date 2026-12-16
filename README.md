# InfyCortex Solution

**Think. Build. Deliver.**

InfyCortex Solution builds professional websites, custom software and college projects — including AI/ML and IoT projects — and runs a student internship program, for businesses and students across India.

The site is pure HTML5, CSS3 and vanilla JavaScript and runs on any static host (GitHub Pages). Internship applications and contact enquiries are saved to **Supabase** (Postgres with Row Level Security, using the same free project as the InfyCortex BizApp), and a private, unlisted admin panel page (not linked from the website; login required) manages them from any browser.

---

## Tech Stack

| Layer      | Technology                                             |
| ---------- | ------------------------------------------------------ |
| Markup     | HTML5 (semantic, accessible)                           |
| Styling    | CSS3 (Grid, Flexbox, animations)                       |
| Scripting  | Vanilla JavaScript (no frameworks, no build step)      |
| Backend    | Supabase — PostgREST API + Auth (`supabase/site-schema.sql`) |
| Database   | Supabase Postgres (five `site_*` tables)               |
| Hosting    | GitHub Pages (static) — or any static host             |

No frameworks, no build step, no Composer or npm install.

## The four services

The same order is used everywhere — main nav dropdown, footer, `services.html`, home cards, pricing, contact form, sitemap and structured data:

1. Website Development — `websites.html`
2. Software Development — `software-development.html`
3. Internship — `internship.html`
4. College Project Development — `college-projects.html` (also covers AI/ML and IoT projects)

## Project Structure

```text
infycortex-solution/
│
├── index.html                  # Home
├── why-us.html                 # Why InfyCortex
├── features.html               # Development capabilities
├── projects.html               # Our Work — three tabs in the hero: Projects (grid with All / Software / Hardware / Both filters; clicking a card opens a blurred-backdrop detail modal, ?project=slug, with full details, photos, video and buy/contact CTA), Websites and Applications (simple external-link cards from site_demos: cover image, title, link, short description; deep links ?tab=websites and ?tab=apps)
├── project.html                # Tiny redirect for old links → projects.html?project=slug (noindex)
├── services.html               # Services overview + detail sections
├── websites.html               # Website development
├── software-development.html   # Software development
├── internship.html             # One-month internship program + application form
├── college-projects.html       # College project development (incl. AI/ML and IoT)
├── pricing.html                # How pricing works, per service
├── faq.html                    # Frequently asked questions
├── about.html                  # About, values and founder profile
├── contact.html                # Contact + enquiry form
├── privacy.html                # Privacy policy
├── terms.html                  # Terms of service
├── 404.html                    # Not-found page (noindex, excluded from sitemap)
├── demos.html                  # Redirect stub → services.html (noindex)
├── sushantakshada.html         # Website admin panel — unlisted, noindex, no-referrer (Supabase Auth login); old admin.html is removed
│
├── css/
│   └── style.css               # All styles (design tokens, layout, responsive)
│
├── js/
│   ├── config.js               # Supabase URL + publishable key (public, RLS-safe)
│   ├── script.js               # Nav, scroll reveal, hero canvas, forms, back-to-top
│   └── vendor/
│       └── supabase.umd.js     # supabase-js (used only by the admin panel)
│
├── supabase/
│   └── site-schema.sql         # Tables + RLS + grants + project-media storage bucket
│
├── assets/
│   ├── logo/
│   │   ├── icon.svg            # Symbol mark — light backgrounds
│   │   ├── icon-light.svg      # Symbol mark — dark backgrounds
│   │   ├── favicon.svg         # Favicon — navy badge + light symbol
│   │   ├── favicon.ico         # Legacy favicon
│   │   ├── apple-touch-icon.png
│   │   ├── logo.svg            # Horizontal lockup (SVG, vector)
│   │   ├── logo-vertical.svg   # Vertical lockup (SVG, vector)
│   │   ├── icon.png / icon.jpg # 2000×2000 exports (white background)
│   │   ├── logo.png / logo.jpg # 2000px-wide horizontal exports (white background)
│   │   ├── logo-vertical.png   # Vertical PNG export
│   │   ├── logo-vertical.jpg   # Vertical JPG export
│   │   ├── og-image-icon.png   # 1200×630 share card (navy, centered symbol)
│   │   └── og-image.png        # Same share card (legacy filename)
│   ├── images/
│   │   └── founder-sushant-kakade.jpg  # Founder photo (About page)
│   ├── docs/
│   │   ├── logo.png            # Tight horizontal logo used on generated Offer Letters / Certificates
│   │   └── icon.svg            # Symbol used as the certificate watermark
│   ├── fonts/                  # Self-hosted woff2 (Inter + Sora, latin subsets)
│   └── icons/                  # (icons are inline SVG in markup)
│
├── robots.txt                  # Crawler policy + sitemap pointer
├── sitemap.xml                 # All 17 indexable pages (404 and redirect stub excluded)
├── .gitignore                  # Keeps logs and OS noise out of git
├── .nojekyll                   # Bypass Jekyll processing on GitHub Pages
└── README.md
```

## Running Locally

No install or build step. Pages run from any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open `http://localhost:8000/`. The forms save straight to the live Supabase project (configured in `js/config.js`); if the network or backend is unavailable they fall back to WhatsApp / email so nothing is lost.

## Backend (Supabase)

The static pages talk directly to Supabase using the **publishable** key in `js/config.js`. That key is public by design — Row Level Security decides what it may do:

| Table | Public (anon) | Signed-in admin |
| ----- | ------------- | --------------- |
| `site_applications` | INSERT only (new + unpaid, no notes; document fields are reset by a trigger) | full read / update / delete |
| `site_enquiries` | INSERT only (new, no notes) | full read / update / delete |
| `site_settings` | SELECT only (fee, payment link, WhatsApp, notice, open flag, sample document URLs, signature & stamp images) | UPDATE |
| `site_projects` | SELECT only where `status = 'published'` | full read / insert / update / delete |
| `site_demos` | SELECT only where `status = 'published'` | full read / insert / update / delete |
| Storage `project-media` | public read (photos, videos, sample PDFs, signature/stamp images) | upload / replace / delete |

`site_counters` (serial numbers for internship documents) is fully locked: RLS on, no grants to `anon` or `authenticated`; only the `security definer` trigger function touches it.

Extra protection: CHECK constraints on lengths and allowed values, and a `BEFORE INSERT` trigger that rejects a second application from the same email within 12 hours (enquiries: 1 hour).

### One-time setup

1. Open the Supabase project (same one as the BizApp) → **SQL Editor → New query**.
2. Paste the contents of `supabase/site-schema.sql` → **Run**. It is safe to re-run. It also creates the public `project-media` storage bucket (images, MP4/WebM video up to 50 MB per file, PDFs) and its upload policies.
3. Confirm `js/config.js` has the project URL and publishable key (`sb_publishable_…`).
4. Log in to the admin panel with the same email and password as the BizApp. The panel lives at an unlisted URL (saved privately, not linked anywhere on the website).

Never put the `service_role` / `sb_secret_…` key in this repository.

### Deploying to GitHub Pages

1. Push this folder's contents to the repository root (branch `main`).
2. On GitHub: **Settings → Pages → Source → Deploy from a branch → `main` / `(root)` → Save**.
3. Custom domain: add `infycortex.com` under Settings → Pages → Custom domain (DNS records first), then enable **Enforce HTTPS**.

Because every path is relative (`./css/style.css`, `./js/script.js`, `./assets/...`), the site works from any subpath without configuration.

## SEO

Every indexable page ships with:

- **Canonical URL** and matching `og:url` (the home page canonical is the bare base URL, `https://infycortex.com/`)
- **Open Graph** full set (`og:title`, `og:description`, `og:type`, `og:image` with 1200×630 dimensions, `og:locale`)
- **Twitter card** (`summary_large_image` with per-page title/description/image)
- `robots` (`index, follow`), `theme-color` (`#0B1F3A`), SVG + ICO + apple-touch favicons
- **JSON-LD:** `ProfessionalService` with a `founder` `Person` on the home page, `Service` on each of the four service pages, `Person` on `about.html`, `BreadcrumbList` on every inner page, and `FAQPage` on `faq.html` plus the service pages (matching the visible questions and answers)
- **`robots.txt`** + **`sitemap.xml`** (17 indexable pages; `404.html` and the `demos.html` redirect stub are excluded) + **`.nojekyll`** for GitHub Pages

### Base URL

All absolute URLs (canonical, `og:url`, `og:image`, sitemap, robots.txt) use this base:

```text
https://infycortex.com/
```

If the site ever moves to a different domain or repository name, find-and-replace this base URL across all `*.html` heads, `robots.txt`, `sitemap.xml` and `README.md` — then push.

## Contact Form

The enquiry form on `contact.html` validates in the browser, then inserts the enquiry into the `site_enquiries` table in Supabase (publishable key from `js/config.js`, no library needed).

If the backend is not configured or unreachable, the form falls back to a **mailto:** flow — it opens the visitor's email app with the enquiry pre-filled and addressed to `infycortex@gmail.com`, so no enquiry is silently lost.

Service links use `?service=` slugs (`website`, `software`, `internship`, `college`) and the contact form preselects the matching option.

The form also carries a honeypot field and an inline status line (`role="status"` for progress/success, `role="alert"` for errors).

## Internship Application Form

`internship.html` has its own form (`#internForm`) handled by a separate block at the bottom of `js/script.js`. On submit:

1. The form validates in the browser, then inserts the application into `site_applications` in Supabase with a generated application number (`ICX-XXXXXX`). A `BEFORE INSERT` trigger assigns the document numbers at the same moment — Offer Ref `ICS/INT/<YYYY>/<NNN>` and Certificate ID `ICS/CERT/<YYYY>/<NNN>` (one shared serial per calendar year, so the offer and the certificate for the same intern carry matching numbers) — and a second trigger rejects a second application from the same email within 12 hours. Anonymous inserts always get fresh numbers; document fields sent by the public form are ignored.
2. The page shows the application number, opens WhatsApp so the applicant also messages the office, and reveals a "Pay Program Fee" button if a payment link is configured.
3. If the backend is unreachable (offline / file://), the form falls back to opening WhatsApp with the full application — nothing is lost, the application just isn't stored.

Live values come from the `site_settings` row, edited in the admin panel:

| Setting | Purpose |
| ------- | ------- |
| `fee_amount` | Fee shown on the page and stored with each application (default `199`) |
| `payment_link` | Gateway/payment URL. Empty = "payment link will be shared on WhatsApp" |
| `whatsapp` | WhatsApp number used for the fallback message (`919021496257`) |
| `internship_open` | When unchecked, the form refuses new applications and shows `notice` |
| `notice` | Optional notice shown above the form |

Defaults in `js/script.js` (`PAYMENT_LINK`, `FEE_LABEL`, `WHATSAPP_NUMBER`) are used only when the settings cannot be loaded. Payment is verified manually in the admin panel (set payment status and reference) until a gateway with automatic confirmation is connected.

## Admin Panel

The admin panel (`sushantakshada.html`) is a self-contained, unlisted, no-index page (no build step, same brand styling) backed by Supabase Auth. Real protection is the login + Row Level Security; keeping the filename unguessable only stops casual discovery:

- Email + password login — the same account as the InfyCortex BizApp.
- **Internship Applications** tab: stats bar (total / new / payment pending / paid), filters by status and payment, search by application no., name, email, phone or document number. Expand a row to set status (`new`, `shortlisted`, `active`, `completed`, `rejected`), payment status (`unpaid`, `paid`, `refunded`), payment reference, and notes — or message the applicant on WhatsApp. Export CSV respects the active filters (includes the document columns).
  - **Generate documents**: every expanded row shows an **Internship documents** box with the Offer Ref / Certificate ID and two buttons — **Generate Offer Letter** (A4 portrait) and **Generate Completion Certificate** (A4 landscape). Both open the same document window in the company's Internship Kit format, with all details filled automatically from the saved application (name, college, course, email, phone, domain, dates, weekly commitment, ref no. / certificate ID). The left panel lets the admin review and adjust the details (domain, start/end dates, offer or issue date, mode, weekly commitment, reporting line, learning paragraph, certificate summary) with a live preview; **Save details** stores them on the application. **Download PDF** is the primary button: it saves the details first, then renders the document as an A4 PDF (signature, stamp and watermark included) and downloads it straight to the computer's Downloads folder as `ICS-INT-2026-001_Offer-Letter_<Name>.pdf` / `ICS-CERT-2026-001_Completion-Certificate_<Name>.pdf` — no print dialog, no extra step. It runs fully in the browser (no external library): the document is rendered at 3x with the browser's own layout engine (SVG `foreignObject` → canvas, fonts and images inlined as data URLs so the page is one clean JPEG), then packed into a minimal single-page PDF (PDF 1.4, `DCTDecode`, A4 portrait for offers, A4 landscape for certificates). If a browser cannot do this the modal says so and **Print / Save PDF** (secondary) remains: saves first and opens the browser print dialog (one document per print job, page size/orientation set by the document itself). Details are stored in `site_applications` (`offer_ref`, `cert_id`, `start_date`, `end_date`, `offer_date`, `cert_issue_date`, `offer_learning`, `project_summary`). Each new application gets its numbers automatically from the database trigger; existing applications are backfilled once by section 10 of the schema. Until section 10 is run, the buttons stay disabled with a one-time SQL hint.
- **Enquiries** tab: contact-form enquiries with status (`new`, `replied`, `closed`), notes, WhatsApp / email links and CSV export.
- **Our Work** tab has three sub-tabs: **Projects**, **Websites** and **Applications**.
  - **Projects**: add, edit, publish/draft and delete projects shown on `projects.html` — title, web address (slug), type (Software / Hardware / Both), short summary, full description, technologies, cover photo, extra photos (compressed in the browser and stored in the Supabase `project-media` bucket), video (upload an MP4 / WebM clip up to 50 MB or paste a YouTube / direct video link), live/demo link and sort order.
  - **Websites** / **Applications**: add, edit, publish/draft, search and delete the simple demo cards on the Websites and Applications tabs of `projects.html` — title, live link (https://…), short description (10–300 characters), cover image (compressed in the browser, stored in `project-media/websites/` or `project-media/apps/`), status and sort order; a View button opens `projects.html?tab=websites` / `?tab=apps`. Stored in `site_demos` (`kind = 'website'` or `'app'`). Requires section 9 of `supabase/site-schema.sql` once (until then the admin shows a one-time SQL hint).
- **Settings** tab: fee, payment link, WhatsApp number, accept-applications toggle and notice — applied on the website's next page load. Also two sample-document uploads (Offer Letter and Completion Certificate) for the internship page: upload a PDF (first page is rendered automatically with the bundled pdf.js as the website preview image, 900 px wide JPEG at quality 0.78 so the sample cards stay light and load fast) or a JPG / PNG / WebP image; files go to `project-media/samples/` and the URLs are stored in `site_settings` (`sample_offer_pdf`, `sample_offer_img`, `sample_cert_pdf`, `sample_cert_img`). Leaving them empty (or "Use website default instead") keeps the built-in files in `assets/samples/`. Requires section 8 of `supabase/site-schema.sql` once.
  - **Signature & company stamp** (used on the generated Offer Letter and Completion Certificate): upload a PNG (transparent background works best) or JPG, max 2 MB each; files go to `project-media/brand/` and the URLs are stored in `site_settings` (`signature_image`, `stamp_image`). "Remove" clears the image; when empty the documents print a clean signature line without an image. Requires section 10 of `supabase/site-schema.sql` once (until then the inputs are disabled with a one-time SQL hint).

## Contact Channels & Social Links

Every page carries the same footer contact block.

| Channel   | Value                                                       |
| --------- | ----------------------------------------------------------- |
| Email     | `infycortex@gmail.com`                                      |
| Phone / WhatsApp | +91 90214 96257                                      |
| GitHub    | https://github.com/sushant-0611                             |
| LinkedIn  | https://www.linkedin.com/in/sushant-kakade                  |
| Instagram | [@infycortex](https://www.instagram.com/infycortex/)        |

WhatsApp is wired in four places: a fixed floating button on every page (above back-to-top), a contact method card on `contact.html`, an entry in the social link lists, and the footer contact row. Every WhatsApp link opens a chat with a pre-filled project-enquiry message.

All external links open in a new tab with `rel="noopener noreferrer"` and carry an `aria-label`.

## Brand

- **Name:** InfyCortex — *Infy* (infinite possibility) + *Cortex* (intelligence at work)
- **Logos:** original vector suite in `assets/logo/` — symbol mark (dark + light variants), horizontal and vertical lockups, plus 2000px PNG/JPG exports
- **Wordmark:** InfyCortex (Sora, with "Infy" in White/Navy and "Cortex" in blue) · SOLUTION (Sora, letters spread edge-to-edge)
- **Palette:** Primary Navy `#0B1F3A` · Infy Blue `#2563EB` · Cortex Cyan `#00B8D9` · Slate `#475569` · White `#FFFFFF` · Light `#F5F8FC` · Dark `#071426`
- **Concept:** an infinity loop woven with circuit traces — limitless ideas, engineered.

## Founder

`about.html#founder` contains the founder profile: name, title (Founder and Lead Developer), bio, focus areas and GitHub/LinkedIn/Instagram links. The home page carries a compact founder card just above the contact strip. The same `Person` data is published as JSON-LD.

The founder photo lives at `assets/images/founder-sushant-kakade.jpg` and is rendered as a circular portrait inside the `.founder-card` on `about.html`.

## Owner Actions Before Publishing

1. **Supabase schema** — run `supabase/site-schema.sql` once in the website's own Supabase project (`infycortex-website`) SQL Editor. Confirm `js/config.js` has that project's URL + publishable key, and that public signups are turned OFF.
2. **Admin user** — create the admin user in Supabase Authentication → Users (auto-confirm), then log in at the admin panel URL.
3. **Payment link** — when the gateway is chosen, put its payment link URL in the admin panel → Settings → Payment link. Automatic confirmation via gateway webhook is the next step after that.
4. **Founder bio review** — the bio, focus areas and title were drafted from the service list and owner inputs; confirm the wording.
5. **Legal review** — `privacy.html` and `terms.html` are plain-language statements (last updated 14 December 2026) based on the stated business policies. Have both reviewed before relying on them as formal statements.
6. **No published prices by design** — service pricing is quote-based; `pricing.html` explains what shapes each quote and links to the contact form. The internship fee (₹199) is the one fixed price.
7. **SEO after domain move** — canonical/OG/sitemap URLs now point to `https://infycortex.com/`. Submit the sitemap in Google Search Console once the domain is live.

## Accessibility & Performance Notes

- Semantic landmarks, one `h1` per page, labelled form fields, `aria-current="page"` on the active nav item, a skip link, and visible `:focus-visible` rings (blue on light surfaces, cyan on dark).
- The Services dropdown is keyboard-operable: focus or Enter/Space opens it, Escape closes it and returns focus to the trigger, Tab order follows the visual order, and `aria-expanded` tracks state.
- Body text meets WCAG AA contrast (4.5:1); links inside paragraphs are underlined so colour is not the only cue.
- Icon-only links (social, floating WhatsApp, back-to-top) have accessible names; all external links use `target="_blank"` with `rel="noopener noreferrer"`.
- Touch targets on icon buttons are at least 44×44 px.
- `prefers-reduced-motion` disables the hero network animation and reveal animations; a static frame is drawn instead.
- The hero visual is a lightweight `<canvas>` neural-network animation (nodes + links); if JavaScript is unavailable, a static logo fallback is shown.
- All icons and artwork are inline/file SVG.
- JavaScript is one small deferred file.

---

© 2026 InfyCortex Solution. All Rights Reserved.
