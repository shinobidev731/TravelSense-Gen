# TravelSense — Figma Make Analysis, Architecture & Rewrite Plan

> **Purpose:** Complete audit of the Figma Make prototype (`Create-prototype-application`), workspace cleanup & merge plan, multi-codebase architecture (**Traveler**, **Provider**, **Admin**), route-by-route rewrite specification, dedicated image asset folders & specs, and recommended improvements for your review before code changes begin.

---

## 1. Figma Make Prototype Analysis (What Was Observed Live)

Every route, flow, and modal in the Figma Make prototype was inspected across desktop (`1440×900`) and mobile (`420×850`) viewports.

### 1.1 Shell & Navigation Architecture (Major Difference from Current Codebase)
- **Desktop Layout (`≥ 768px`):** Fixed dark-navy (`#082052`) **left sidebar** (`~230px`) with rounded white logo badge + `TravelSense` wordmark, vertical navigation links with a white left accent pill + translucent highlight on the active route, a contextual **Next Trip / Active Trip / No Trips Yet** status widget at the bottom of the sidebar, and the user profile chip (`CE · Chioma Eze`) + `Log out` action (with confirmation modal).
- **Desktop Top Context Bar:** Page/greeting header on the left (`Good morning / Hi, Chioma` on Home, or `TravelSense / <Section>` elsewhere) and three utility controls on the right:
  1. Green freshness pill (`Updated 10 min ago`)
  2. Red `!` circular/rounded-square trigger -> **Emergency help** modal (`Call 112`, `Add an emergency contact`, `Copy a help message`)
  3. Notification bell with unread badge -> **Notifications** popover (`Mark all read`, `View all -> /alerts`)
- **Mobile Layout (`< 768px`):** Left sidebar hides completely; replaced by a compact top header (blue rounded-square TravelSense icon + page title on left, `!` Emergency + Bell on right) and a fixed 5-tab bottom bar (**Home**, **Trips**, **Explore**, **Alerts**, **Profile**) with a top blue pill indicator on the active tab.
- **Note on Top-Level Tabs:** Figma Make uses **Alerts** (combines trip updates, weather alerts, and official safety advisories with `All | Trips | Weather | Safety` filter tabs) instead of a standalone `Safety` tab, while per-trip safety remains at `/trips/:id/safety`.

### 1.2 Complete Route Inventory in Figma Make

| Area | Route | Key Elements & Interactions |
|------|-------|-----------------------------|
| **Pre-Auth & Legal** | `/welcome` | 2-column split screen: Left navy panel with A-to-B route graphic, `29°` weather pill, *"One journey. Everything you need."* Right panel: `Create account`, `Log in`, `Google`, `Apple`, `Terms`, `Privacy Policy`, and bottom `Admin sign in` link. |
| | `/login` | Centered card: Back link, Email, Password (show/hide toggle), `Forgot password?`, `Log in`, `Use demo account: tunde@example.com`, Google/Apple, link to `/signup`. |
| | `/signup` | Full name, Email, Password (validation helper), Confirm password, Terms & Privacy checkbox, `Create account`, Google/Apple, link to `/login`. |
| | `/verify` | 6-digit email verification code (`Demo code: 123456`), `Verify email`, `Resend code`, `Change email`. |
| | `/forgot` & `/reset` | Recovery email input -> 6-digit reset code (`123456`) + new password & confirm password. |
| | `/onboarding/0` – `5` | 6-step segmented progress card with `Skip` & `Back`: **0.** Welcome, **1.** Travel profile chips (`Weekly`, `Monthly`, `A few times a year`, `Work`, `School`, `Leisure`), **2.** Travel priorities (`Lower cost`, `Shorter time`, `Fewer transfers`, `More safety context`), **3.** Location permission (`Allow location` / `Not now`), **4.** Notifications permission, **5.** Ready to travel (`Start exploring -> /home`). |
| | `/terms` & `/privacy` | Numbered legal sections (`LAST UPDATED 1 OCTOBER 2026`), Back button, footer links (`Terms`, `Privacy`, `Help`). |
| **Traveler Core** | `/home` | Navy hero banner (`YOUR NEXT JOURNEY`) with floating white `Where to?` search card & quick destination chips (`Lagos`, `Ibadan`, `Abuja`), active/in-progress alert strip (when active), 2-col main summary (`Trip` readiness/active card + `Conditions` card), `TRIP TOOLS` 4-card row (`Plan trip`, `Budget`, `Explore`, `Share`), and `EXPLORE LAGOS` photo banner card. |
| | `/plan` | 5-step slide-over modal/drawer (`1 Destination`, `2 Route`, `3 Conditions`, `4 Schedule`, `5 Budget`) with `Compare route details` modal (Fastest / Fewer alerts / Shortest table), `Leave 1 hour later` adjustment, activity builder, itemized budget vs total limit, `Save as draft and exit`, and `Save trip -> /trips/:id`. |
| | `/trips` | Header + `+ New trip`, status tabs (`Upcoming`, `In progress` + count badge, `Past`, `Drafts`), search input, empty state CTA, and clickable trip cards. |
| | `/trips/:id` & `/trips/:id/edit` | Readiness bar (`4 of 6 ready`), `Start trip`, `Edit` (re-opens planner drawer), `Share`, `Delete`, interactive SVG route map (`A` / `!` / `B`), 5 hub cards (`Route`, `Weather`, `Safety`, `Budget`, `Schedule`), `Booking` CTA card, and evening-before reminder switch. |
| | `/trips/:id/weather` | Hourly temperature & rain probability timeline + rain warning card (`Adjust departure`, `See safety notes`). |
| | `/trips/:id/safety` | Verified safety notes cards (`Good to know`, `Plan for it`), 4 quick-protect tiles (`Share trip`, `Check in`, `Contacts`, `Report an issue` modal), `Mark all as reviewed`. |
| | `/trips/:id/budget` | Category summary (`Transport`, `Food`, `Lodging`, `Other`) + itemized list with Add/Edit/Remove actions and remaining allowance. |
| | `/trips/:id/itinerary` | Timeline of departure, stops/buffers, arrival, `Add activity`, edit/remove items. |
| | `/trips/:id/share` | Visibility level radio (`Trip details`, `Live progress`, `Live location`), shareable link + `Copy sharing link`, invite by email, shared-with list. |
| | `/booking/:id` | **3-step flow** with live right-hand `SUMMARY` panel: Step 1 (Operator selection: Peace Mass Transit `₦7,700`, GIGM `₦7,100`, ABC Transport `₦9,600`), Step 2 (Passenger name, phone, interactive 12-seat minibus/coach grid `1A–6B` with disabled taken seats), Step 3 (Card/method form with validation), -> **Confirmation & E-Ticket** (`TS-WGTUXC`, Paid badge, perforated ticket card with QR matrix, `Save ticket`, `Cancel booking`). |
| | `/active/:id` & `/review/:id` | Live trip banner (`18%`, `120 km left`), next stop, active hazard card, `Check in` action (records timestamp toast), quick links, `End trip · I've arrived` confirm modal -> navigates to `/review/:id` (1–5 star rating, tag chips, comments). |
| | `/explore` & `/explore/:id` | Search bar, `Along my route` filter toggle, category chips (`All`, `Food`, `Fuel`, `Rest stops`, `Pharmacy`, `Landmarks`), photo grid with heart save buttons; Detail page (`/explore/:id`) with description, tags, hours, rating, distance, `Save place`, `Get directions`. |
| | `/alerts` | `All | Trips | Weather | Safety` tabs, `Mark all read`, unread dot + severity-coded cards linking directly to trips/bookings/plan. |
| | `/profile` & sub-routes | Profile summary (`0 Trips · 0 Completed`) + 8 settings rows: `/profile/edit`, `/profile/preferences`, `/profile/saved` (My addresses + Saved from Explore), `/profile/contacts` (Emergency contacts), `/profile/payments`, `/settings/notifications` (6 toggles incl. Quiet hours), `/profile/security` (Change password, Download JSON data, Terms, Privacy, Delete account), `/help` (FAQ accordion + Contact support form), `/about` (`Version 1.0.0`). |
| **Admin Console** | `/admin/login` | Centered card: `ADMIN CONSOLE`, Work email, Password, `Sign in`, `Use demo admin: admin@travelsense.ng`, `Back to TravelSense`. |
| | `/admin` | Separate dark-navy sidebar (`Dashboard`, `Users`, `Trips`, `Alerts`, `Content`, `Reports`, `Settings`) + profile `AN · Adaeze Nwankwo`. 4 KPI cards (`Travellers`, `Trips planned`, `Active now`, `Live alerts`), `TRIPS AND SIGN-UPS · LAST 6 MONTHS` chart, `TOP ROUTES` horizontal bar chart, `Live safety alerts` list + `+ New alert`. |
| | `/admin/users` & `/admin/users/:email` | Search + `All / Active / Suspended` filters, table (`USER`, `TRIPS`, `JOINED`, `STATUS`, `View`), user detail showing trip history and moderation controls. |
| | `/admin/trips` | Platform-wide trip table (`7 trips across all travellers`), filters (`All / Active / Upcoming / Past`), booking reference + fare visibility. |
| | `/admin/alerts` & `/admin/alerts/new` | Safety alert management cards (`caution / critical / info`, `published / draft / resolved`, reach count, `Mark resolved / Publish / Re-publish / Delete`) + New Alert form (`Title`, `Region`, `Severity`, `Message`, `Save draft`, `Publish now`). |
| | `/admin/content` | Curated library table (`Lagos waterfront`, `Travelling in the rainy season`, `Night travel checklist`, `Obudu Mountain Resort`) with `Publish` switches, Edit, Delete, `+ New item`. |
| | `/admin/reports` | `Export CSV`, 4 KPI cards (`Booking value ₦22,200`, `Average rating 4.0`, `Reviews 1`, `Bookings 2`), `MONTHLY TRIPS` bar chart (`May–Oct`), `Traveller feedback` list. |
| | `/admin/settings` | 4 Feature Flag switches (`Transport booking`, `Live trip sharing`, `Google and Apple sign-in`, `Maintenance banner`), Administrators list (`Adaeze Nwankwo`, `Kemi Ojo`), and `Reset demo data`. |
| **Provider Portal** | `/provider` | **Not present in the Figma Make prototype** (testing `/provider` and `/provider/login` redirected to `/admin`). Will be built in its own dedicated Provider codebase adopting the exact Figma Make visual language + Board 14 & Master Documentation requirements. |

### 1.3 Visual Contrast & UX Defects Spotted in Figma Make (To Fix in Our Rewrite)
1. **Home Hero Title Contrast:** `"Plan better. Travel smarter."` rendered in dark ink on a dark navy gradient (`step_74/media_0.png`). We will render it in crisp `#FFFFFF`.
2. **Search Input Label Contrast:** `"Where to?"` rendered white-on-white inside the search card. We will use `#0C1A3A`.
3. **Explore Banner Photo Readability:** `"Make more of the journey"` sat directly over a bright photo with dark text. We will apply a `#082052` gradient scrim and white typography.
4. **Placeholder Stock Images:** Figma Make showed European canals and generic cafes for Lagos/Nigerian locations. We will use Nigerian/West-African-authentic photography in dedicated folders.

---

## 2. Instruction 1 — Workspace Cleanup, Restructuring & Component Merging

### 2.1 Separate Codebases & Separate Image Folders (Your New Architecture)
Per your instruction, **Traveler**, **Provider**, and **Admin** will no longer share a monolithic app or mixed asset folder. Each role gets an independent React + Vite codebase and its own isolated image directory:

```text
c:\Users\User\Desktop\travelsense\
├── apps/
│   ├── traveler-web/                  # Standalone Vite + React app (Traveler + Public/Auth/Onboarding)
│   │   ├── package.json
│   │   ├── index.html
│   │   ├── public/images/             # ALL Traveler images only
│   │   │   ├── auth/                  # Hero route illustrations / welcome visuals
│   │   │   ├── onboarding/            # Onboarding step visuals
│   │   │   ├── home/                  # Lagos skyline banner, route cards
│   │   │   ├── explore/               # Nigerian food, fuel, rest stops, pharmacy, landmarks
│   │   │   └── avatars/               # Traveler profile avatars / defaults
│   │   └── src/
│   │       ├── components/            # Merged UI primitives, TravelerSidebar, MobileBottomNav, TripDrawer, Modals
│   │       ├── context/               # AuthContext, TripContext, AlertContext (localStorage-persisted)
│   │       ├── data/                  # Initial mock trips, Nigerian routes, alerts, places
│   │       ├── layouts/               # TravelerShell (desktop sidebar + utility header / mobile topbar + bottomnav)
│   │       └── pages/                 # Welcome, Login, SignUp, Verify, Forgot, Reset, Onboarding, Home, Trips, Plan, Explore, Alerts, Booking, ActiveTrip, Review, Profile/*
│   │
│   ├── provider-web/                  # Standalone Vite + React app (Transport Operator Portal)
│   │   ├── package.json
│   │   ├── index.html
│   │   ├── public/images/             # ALL Provider images only
│   │   │   ├── auth/                  # Provider portal hero / verification visuals
│   │   │   ├── operators/             # Operator logos (Peace Mass Transit, GIGM, ABC, Sample Coaches)
│   │   │   ├── fleet/                 # Bus / coaster / car interior & vehicle photos
│   │   │   └── terminals/             # Motor park / boarding gate photos
│   │   └── src/
│   │       ├── components/            # DataTable, StatCard, SidebarLayout, Modals, SeatMapEditor
│   │       ├── context/               # ProviderAuthContext, FleetContext, ScheduleContext
│   │       ├── data/                  # Departures, fleet, pricing rules, settlements, support tickets
│   │       ├── layouts/               # ProviderShell (responsive dark-navy sidebar + mobile drawer)
│   │       └── pages/                 # Login, Register/Verify, Overview, Schedules, Availability, Pricing, Bookings, Cancellations, Settlements, Performance, Support
│   │
│   └── admin-web/                     # Standalone Vite + React app (Operations & Governance Console)
│       ├── package.json
│       ├── index.html
│       ├── public/images/             # ALL Admin images only
│       │   ├── auth/                  # Admin sign-in security visual
│       │   ├── content/               # Content library thumbnails (Lagos waterfront, Obudu, safety guides)
│       │   └── avatars/               # Admin team avatars (Adaeze Nwankwo, Kemi Ojo)
│       └── src/
│           ├── components/            # AdminSidebar, Charts, DataTable, StatCard, AlertForm, FeatureFlagRow
│           ├── context/               # AdminAuthContext, ModerationContext, SettingsContext
│           ├── data/                  # Analytics series, users, platform trips, safety alerts, CMS content, audit logs
│           ├── layouts/               # AdminShell (fixed dark-navy sidebar + mobile hamburger drawer)
│           └── pages/                 # AdminLogin, Dashboard, Users, UserDetail, Trips, Alerts, NewAlert, Content, Reports, Settings
│
├── project design files/              # Kept (reference PDFs)
├── user requirements files/           # Kept (master docs)
└── backup design files/               # Kept (original exports) — optionally archived
```

> **Note on Current `TravelSense/` Directory:** Once the three apps under `apps/` are scaffolded and verified, the old monolithic `TravelSense/` directory will be cleaned out / replaced (and we can include root workspace scripts in a root `package.json` such as `npm run dev:traveler`, `npm run dev:provider`, `npm run dev:admin`, and `npm run build:all` so you can run one or all three effortlessly).

### 2.2 Files & Folders to Delete During Cleanup
1. **Orphaned V1 phone-frame code:**
   - `TravelSense/src/components/common/` (`BottomNav.jsx`, `ScreenJumpModal.jsx`, `TopBar.jsx`)
   - `TravelSense/src/components/screens/phase1/` through `phase6/`
2. **Vite template & temporary leftovers:**
   - `TravelSense/fix_encoding.cjs`
   - `TravelSense/src/App.css`
   - `TravelSense/src/assets/hero.png`, `react.svg`, `vite.svg`
   - `TravelSense/public/icons.svg`
3. **Temporary scratch conversions (optional, once approved):**
   - `TravelSense_UX_Wireframes_and_System_Architecture (AutoRecovered).docx` and `scratch/` intermediate dumps (only if you want the root folder spotless; I will confirm before deleting anything outside `TravelSense/`).

### 2.3 Compatible Components to Merge
Instead of keeping duplicate or overlapping components across screens:
- **Unified `AppLayout` (`Sidebar` + `MobileTopBar` + `MobileBottomNav`)** per app instead of mixing `TopNav.jsx` + `common/TopBar.jsx` + console-specific sidebars inside one file.
- **Unified `PageHeader` + `StatusPill` + `FreshnessBadge`:** Merge ad-hoc header blocks across Alerts/Trips/Explore/Profile into one composable header bar with optional Back link, Emergency trigger, and Notifications popover.
- **Unified `PlanTripDrawer` (5-step modal/drawer):** Merges `PlanPage.jsx` and `/trips/:id/edit` into one reusable stepper workflow (`Destination -> Route -> Conditions -> Schedule -> Budget`), including the `CompareRoutesModal`.
- **Unified `BookingWizard` (3-step + Ticket):** Replaces separate fragmented `TransportSearchPage`, `TransportResultsPage`, `SeatSelectionPage`, `PassengerPage`, `PaymentPage`, `ConfirmationPage`, and `TicketPage` with a stateful 3-step booking flow + Ticket confirmation view that directly updates the parent trip's readiness & alerts.
- **Unified `Modal` / `ConfirmDialog` & `Toast` system:** Single accessible dialog component reused for `Emergency help`, `Report an issue`, `Log out`, `End trip`, `Cancel booking`, and `Reset demo data`.
- **Unified `ChartCard` & `DataTable` (Admin + Provider):** Shared pattern for responsive horizontal-scroll tables on mobile and clean analytics charts on desktop.

---

## 3. Instruction 2 — Rewrite Plan (Matching Figma Make + Full Functionality)

### 3.1 Traveler Web (`apps/traveler-web`)
- **Splash Screen (`/` on cold load, `~1.8s` -> `/welcome` or `/home`):** Crisp `#082052` brand entry with subtle compass pulse and "Skip / instant transition" if already authenticated.
- **Full Auth + Onboarding Loop:**
  - `/welcome` (2-col responsive desktop / stacked mobile), `/login` (with email, password toggle, & 1-click demo login), `/signup`, `/verify` (`123456` demo OTP), `/forgot`, `/reset`.
  - `/onboarding/0` to `/onboarding/5` saving user preferences (travel frequency, priority: `Lower cost | Shorter time | Fewer transfers | More safety context`, location consent, notification consent) directly into profile state.
- **True Distinction Between Desktop & Mobile Traveler Views:**
  - **Desktop (`≥ 768px`):** Fixed `#082052` left sidebar (`Home`, `Trips`, `Explore`, `Alerts`, `Profile`), active-trip sidebar widget, inline header utilities (`Updated 10 min ago`, Emergency modal button, Notifications dropdown), wide 2-column content grids, right-hand sticky booking summary card, slide-over 5-step Trip Planner drawer.
  - **Mobile (`< 768px`):** Sidebar completely hidden; compact sticky header (brand square + view title + Emergency & Bell buttons), single-column stacked cards, full-screen sheet for the 5-step Trip Planner, and fixed 5-tab `BottomNav` with blue pill indicator and safe-area padding.
- **Real Interactive Functionality (State Persisted in `localStorage`):**
  - Creating a trip in `/plan` actually creates a real trip object, calculates route duration/distance/cost, sets readiness (`4 of 6 ready`), updates the sidebar widget, generates a `"Trip saved"` notification in `/alerts`, and opens `/trips/:id`.
  - Booking transport updates `/trips/:id` from `"Book transport"` to `"Booking Confirmed · <REF>"`, marks the seat taken, adds an expense line to `/trips/:id/budget`, and fires a booking confirmation alert.
  - `Start trip` moves a trip from **Upcoming** to **In progress** (`/active/:id`), enables live **Check in** (timestamps the stop), and `End trip · I've arrived` moves it to **Past** and navigates to `/review/:id`.
  - Saving places in `/explore` syncs to `/profile/saved` (`Saved (N)` counter updates live).
  - Adding/removing Emergency Contacts syncs into the `Emergency help` modal (`Call 112`, contact quick-dial, copy WhatsApp/SMS SOS message).
  - Fixing all 3 Figma Make contrast bugs (`Plan better. Travel smarter.`, `Where to?`, and `Explore Lagos` banner).

### 3.2 Provider Web (`apps/provider-web`)
Matches the Figma Make `#082052` sidebar + card aesthetic and supports:
- **Provider Auth & Verification (`/login`, `/register`):** Separate login (`Use demo operator: ops@pmt.ng` / `Sample Coaches`), business registration / NDPA & road-safety compliance status banner.
- **Responsive Operator Portal:**
  - **Overview:** 4 KPI cards (`Departures today`, `Seat occupancy %`, `Cancellation rate`, `Schedule data age` freshness badge), upcoming departures table with seat-fill progress bars, `Needs attention` action list.
  - **Schedules & Availability:** Add/edit/pause routes (`Akure–Lagos`, `Lagos–Ibadan`, `Akure–Abuja`), interactive seat inventory matrix matching traveler booking seats.
  - **Fleet & Terminals:** Vehicle cards with fleet imagery, AC/luggage tags, gate assignments.
  - **Pricing, Bookings & Cancellations:** Dynamic fare control, passenger manifests, check-in verification (ticket code lookup), refund workflow.
  - **Settlements, Performance & Support:** Weekly payout ledger (`₦`), SLA response-time tracking, traveler support threads.

### 3.3 Admin Web (`apps/admin-web`)
Matches the Figma Make `/admin/*` screens 1:1 with working interactive state:
- **Admin Auth (`/login`):** Work email + password + `Use demo admin: admin@travelsense.ng`, 2FA step option, audited session indicator.
- **All 7 Admin Console Sections:**
  - `Dashboard` (`/`) with KPIs, 6-month `Trips & Sign-ups` dual-series line chart, `Top Routes` horizontal bar chart, `Live safety alerts`.
  - `Users` (`/users` & `/users/:email`) with search, `All / Active / Suspended` filters, suspend/reactivate toggle, trip history view.
  - `Trips` (`/trips`) with live status filtering & search across all traveler trips.
  - `Alerts` (`/alerts` & `/alerts/new`) to create, publish, resolve, or delete advisories (`Info / Caution / Critical`).
  - `Content` (`/content`) CRUD + instant `Publish` switch for curated destinations, travel tips, and safety guides.
  - `Reports` (`/reports`) with KPIs, `Monthly Trips` bar chart, traveller review feed, and working **Export CSV** download.
  - `Settings` (`/settings`) with 4 interactive Feature Flags (`Transport booking`, `Live trip sharing`, `Google & Apple sign-in`, `Maintenance banner`), Admin roster, and `Reset demo data`.

---

## 4. Instruction 4 — Required Images & Asset Breakdown (Split by Role)

All images will live in each codebase's own `public/images/` folder so they never mix across Traveler, Provider, and Admin builds.

### 4.1 Traveler Images (`apps/traveler-web/public/images/`)

| Folder | Filename / Slot | Image Type & Style Needed | Recommended Aspect / Size | Notes |
|--------|------------------|---------------------------|---------------------------|-------|
| `home/` | `lagos-waterfront-banner.jpg` | Authentic **Lagos waterfront / Lekki-Ikoyi Link Bridge / Victoria Island skyline** at golden hour or dusk | Landscape `16:9` (`1200×675px`) | Replaces Figma Make's misplaced Amsterdam canal photo on the Home `EXPLORE LAGOS` card. |
| `home/` | `welcome-route-bg.png` *(optional)* | Subtle clean topographic map texture or minimal Nigerian highway aerial shot for Welcome left panel | Portrait/Square (`900×1100px`) | Can pair with crisp SVG A->B vector overlay. |
| `explore/` | `sample-buka.jpg` | Authentic **Nigerian Jollof rice / pounded yam & grilled plantain / clean local eatery** dish & dining table | Landscape `16:10` (`800×500px`) | Used on `Sample Buka` & `Mama Put Express` cards & detail pages. |
| `explore/` | `mama-put-express.jpg` | Warm Nigerian rice, stew & suya/protein platter | Landscape `16:10` (`800×500px`) | Distinct from `sample-buka.jpg`. |
| `explore/` | `shagamu-rest-plaza.jpg` | Modern highway rest stop / travel plaza / clean roadside coffee & snack lounge | Landscape `16:10` (`800×500px`) | Used on `Shagamu Rest Plaza`. |
| `explore/` | `healthplus-pharmacy.jpg` | Bright, clean modern retail **pharmacy counter / medicine shelves** | Landscape `16:10` (`800×500px`) | Used on `HealthPlus Pharmacy`. |
| `explore/` | `medplus-ijebu.jpg` | Pharmacy wellness / storefront / pharmacist consultation aisle | Landscape `16:10` (`800×500px`) | Used on `MedPlus Ijebu`. |
| `explore/` | `fuel-station.jpg` & `landmark-olumo.jpg` | Modern Nigerian fuel forecourt (`TotalEnergies / NNPC`) + landmark (`Olumo Rock` / `National Theatre` / `Lekki Conservation`) | Landscape `16:10` (`800×500px`) | Needed so the `Fuel` and `Landmarks` filter tabs in Explore aren't empty! |
| `onboarding/` | `step-plan.svg` / `.png`, `step-safety.svg`, `step-book.svg` | Clean flat vector/3D-light illustrations matching `#082052` + `#014BAA` palette (Optional — crisp custom SVGs also work great) | Square `400×400px` | Enhances Welcome & Onboarding cards. |
| `avatars/` | `default-traveler.jpg` | Friendly portrait photo (optional fallback if user doesn't just use initials `CE` / `TA`) | Square `200×200px` | Initials circle stays default matching Figma Make. |

### 4.2 Provider Images (`apps/provider-web/public/images/`)

| Folder | Filename / Slot | Image Type & Style Needed | Recommended Aspect / Size | Notes |
|--------|------------------|---------------------------|---------------------------|-------|
| `operators/` | `pmt-logo.png`, `gigm-logo.png`, `abc-logo.png`, `sample-coaches.png` | Clean transparent PNG / SVG **operator brand badges/logos** | Square `128×128px` | Shown in Provider header, departure rows & fleet cards. |
| `fleet/` | `luxury-coach-exterior.jpg` | Clean modern **intercity coach / Toyota Hiace Hummer bus** exterior | Landscape `16:10` (`800×500px`) | Shown in Fleet & Schedule detail drawer. |
| `fleet/` | `coach-interior.jpg` | Clean air-conditioned passenger cabin / reclining seats | Landscape `16:10` (`800×500px`) | Helps operators showcase vehicle condition. |
| `terminals/` | `jibowu-terminal.jpg`, `akure-park.jpg` | Organized intercity bus terminal / boarding bay photo | Landscape `16:9` (`800×450px`) | Shown on Boarding Gate & Terminal info cards. |
| `auth/` | `provider-hero.jpg` | Commercial coach fleet / transport operations hub at dawn | Portrait/Square (`800×1000px`) | Used on Provider Sign-In split screen. |

### 4.3 Admin Images (`apps/admin-web/public/images/`)

| Folder | Filename / Slot | Image Type & Style Needed | Recommended Aspect / Size | Notes |
|--------|------------------|---------------------------|---------------------------|-------|
| `content/` | `lagos-waterfront.jpg` | Lagos lagoon / ferry & skyline photo | Landscape `16:9` (`800×450px`) | Preview thumbnail in `/admin/content` & Content Editor drawer. |
| `content/` | `obudu-mountain.jpg` | **Obudu Mountain Resort** misty highlands / cable car landscape | Landscape `16:9` (`800×450px`) | Used in `/admin/content` for `Obudu Mountain Resort`. |
| `content/` | `rainy-season-guide.jpg`, `night-travel-guide.jpg` | Editorial safety thumbnails (rainy highway windshield / well-lit highway night safety) | Landscape `16:9` (`800×450px`) | Shown inside Content preview modal. |
| `avatars/` | `adaeze-nwankwo.jpg`, `kemi-ojo.jpg` | Optional admin team portraits (with `AN` / `KO` initial circle fallback) | Square `200×200px` | Used in Admin sidebar & `/admin/settings`. |
| `auth/` | `admin-security-bg.svg` | Clean navy network/shield pattern (SVG can be bundled directly) | Full bleed | Used on `/admin/login`. |

> **Before you source real photos:** We can use clean, tasteful SVG/gradient placeholders with explicit filenames wired up (or Royalty-free stock URLs / user-supplied photos dropped straight into those exact `public/images/...` paths so zero code changes are needed when you swap in final images!).

---

## 5. Suggested Additions & Improvements Beyond the Prototype

1. **Interactive Route Map with Real Stops & Toggleable Layers (Traveler `/plan` & `/trips/:id`):**
   Upgrade the static `A — ⚠ — B` graphic so hovering/clicking waypoint pins (`Shagamu`, `Ore`, `Ijebu Ode`) highlights weather, roadworks, and nearby rest stops along that corridor.
2. **Real URL Routing (`react-router-dom`) in All 3 Apps:**
   Replace the monolithic `switch (currentView)` state machine with real browser URLs (`/welcome`, `/alerts`, `/trips/:id`, `/booking/:id`, `/admin/users/:email`, etc.) so browser **Back/Forward**, deep-links, and page refreshes work naturally.
3. **Offline Ticket & Trip Cache Simulation (PWA-Ready):**
   In `/booking/:id` Ticket view and `/active/:id`, allow `"Save ticket"` to download a clean `.svg`/print-ready boarding pass and persist `"Saved offline"` in `localStorage` with an optional simulated `"Offline Mode"` banner toggle for testing.
4. **Shared Cross-Portal State Preview / Quick Switcher Banner (Dev Helper Only):**
   While the 3 apps are strictly separate codebases with separate logins, add a subtle optional **Portal Switcher** in dev mode (or separate local ports: `:5173` Traveler, `:5174` Provider, `:5175` Admin) + `Export/Import Demo State` or BroadcastChannel sync if desired.
5. **Working Search, Filter, & CRUD Across All Tables:**
   - Traveler: Actually create/edit/delete trips, add/remove budget items & itinerary stops, save/unsave Explore places, filter Alerts, mark Alerts read, edit Profile, add Emergency Contacts, change password / export JSON data.
   - Admin: Actually publish/unpublish Content items, create/resolve/delete Safety Alerts, suspend/reactivate Users, toggle Feature Flags (e.g., show Maintenance Banner), export real `.csv` from `/admin/reports`.
   - Provider: Actually add schedules, toggle availability, confirm passenger boarding by ticket code (`TS-WGTUXC`), adjust fares.
6. **Clean Code Standards & Accessibility (WCAG AA):**
   - Fix all 3 low-contrast text issues inherited from the Figma Make prototype.
   - Proper `aria-label`s, keyboard navigation on modals/drawers, and `Plus Jakarta Sans` typography across all 3 apps.

---

## Next Step — Waiting for Your Review
Please review this plan and let me know:
1. Are you happy with the `apps/traveler-web`, `apps/provider-web`, and `apps/admin-web` structure (each with its own `package.json`, codebase, and `public/images/` folder)?
2. Are there any routes, features, or suggested additions you want added, changed, or dropped?
3. How would you like to handle images initially (drop-in paths with clean placeholders ready for your assets, or Unsplash/generated visuals placed directly into the role image folders)?

Once you approve (with any edits), I will execute the cleanup, component merges, and full 3-codebase rewrite.
