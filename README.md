# Proovix — Frontend

**Field work verification platform** — GPS check-ins, photo proof, manager review, billing, chat, and real-time team workflows.

Proovix helps managers assign site tasks, workers prove attendance with location and photos, and teams review and manage work in one place.

> This repository contains the **React frontend only**. The backend API lives in a separate private repository and is consumed over HTTP + Socket.IO.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [User Roles](#user-roles)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [Configuration](#configuration)
- [Routes](#routes)
- [Real-time Updates](#real-time-updates)
- [Project Structure](#project-structure)
- [PWA & Offline Support](#pwa--offline-support)
- [Branding & SEO](#branding--seo)
- [Deployment](#deployment)
- [Security Notes](#security-notes)

---

## Overview

Proovix is built for field teams such as construction, inspections, deliveries, and site visits:

1. A **manager** creates a task with an optional site location and radius, due date, and assigned workers.
2. A **worker** checks in and out with GPS + a proof photo.
3. The **manager** reviews the proof and approves or rejects it with a reason.
4. **Admins** manage users, manager requests, plans, manual payments, maintenance mode, and platform activity.

Workers join a manager's team through an **invite → accept** flow. Registration does not link a worker to a manager directly.

---

## Features

### Authentication & Account

- Email + password registration and login
- Cookie-based session authentication (`withCredentials`)
- Email verification flow with code modal
- Manager access request flow (`pending_manager` role)
- Profile management (name, phone, avatar, password, payout details)
- Banned-user landing page with logout
- Role-protected routes and redirects
- Maintenance gate that locks the app for non-admin users when maintenance mode is active

### Manager

- Dashboard with tasks, team overview, and live worker tracking
- Create and delete field tasks
- Optional site location picker with latitude/longitude and radius
- Assign one or more workers from the team
- Verification queue to review worker check-in / check-out proofs
- Approve or reject verifications with a reason
- Reviewed tasks history (approved / rejected)
- Available workers list and team invitations
- Pending invitations management
- Reports page with PDF export (jsPDF)
- Plans & billing page:
  - View plans and current subscription
  - Safepay checkout button (shown/hidden dynamically by admin settings)
  - Manual payment request flow (JazzCash, Easypaisa, or bank transfer)
  - Upload payment proof screenshot
  - Pending payment banner and payment history
- Real-time chat with workers, including media attachments
- Notification bell with unread badge, sound, and live updates

### Worker

- Register as a free worker (no manager yet)
- My Invites page to accept or reject manager invitations
- Until a team is joined, dashboard routes stay locked; invites and profile remain accessible
- After joining a manager:
  - My Tasks dashboard
  - GPS check-in with proof photo
  - GPS check-out with proof photo
  - Geofence-aware check-in / check-out
  - Live location sharing
  - Reviewed tasks history (approved / rejected)
- Real-time chat with manager
- Notification bell with live updates
- Profile page

### Admin

- Platform dashboard with charts and activity log
- All users management (update, ban, delete)
- Manager requests approval / rejection
- Add new plans and view existing plans
- Payments page:
  - Money KPI cards (pending, paid, rejected totals)
  - Manual payment list with receipt thumbnails
  - Review dialog with approve / reject actions
  - Safepay checkout visibility toggle
- Maintenance mode settings (enable/disable + custom message)
- Profile page

### Chat

- One-to-one real-time chat between a manager and their workers
- Text messages and image/media attachments
- Live message delivery and deletion sync
- Delete your own messages (API + UI with confirmation)
- Chat lock screen when the plan does not include chat access

### Notifications

- Bell dropdown with unread count
- Sound playback for new notifications
- Mark-as-read on dropdown open
- Delete individual notifications
- Live notification delivery via Socket.IO
- Notification types include:
  - New message
  - Verification approved / rejected
  - Payment approved / rejected
  - Task assignments and updates

### Billing & Payments

- Plans page for managers
- Dynamic Safepay checkout visibility controlled by admin settings
- Manual payment flow:
  - Payment instructions from the server (methods, account details)
  - Payment request submission with reference number and proof upload
  - One pending request per plan at a time
  - Payment history with statuses: `pending`, `processing`, `paid`, `failed`, `canceled`, `rejected`
  - Pending banner updates live after admin approval or rejection
- Future plan activation updates the UI through the `subscription` socket event

### Platform UX

- Dark, modern UI built with Tailwind CSS
- Role-based layouts and sidebars
- Fully responsive mobile and desktop layouts
- Lazy-loaded routes with retry support
- Loading states and toast notifications
- Landing page with animations (GSAP)
- Public docs page
- Custom 404 page
- Offline page and PWA support

---

## User Roles

| Role | Description |
| --- | --- |
| **Admin** | Full platform control: users, manager requests, plans, manual payments, maintenance, activity |
| **Manager** | Tasks, team invites, verification review, reports, billing, chat with own workers |
| **Worker** | Joins one manager, completes assigned tasks with GPS + photo proof, chat, reviewed history |
| **Pending Manager** | Requested manager access; waits for admin approval |

---

## Tech Stack

- **React 19** + **Vite 8**
- **React Router 7**
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **Axios** with cookie credentials
- **Socket.IO Client** for realtime events
- **React Hot Toast** for notifications
- **Lucide React** icons
- **Leaflet + React Leaflet** for maps and location picking
- **Recharts** for dashboard charts
- **GSAP** for landing page animations
- **jsPDF** for PDF report export
- **Vite PWA Plugin** for installable app and offline behavior
- **Context API** for global app state
- **ESLint** for linting

---

## Getting Started

### Prerequisites

- Node.js **20.19+** (or newer)
- npm
- A running Proovix backend API

### Installation

```bash
git clone <frontend-repository-url>
cd frontend
npm install
```

### Configure API URL

Open `src/api/config.js` and set the backend URL:

```js
// Local development
export const API_URL = "http://localhost:4000";

// Or deployed backend
// export const API_URL = "https://your-backend-url.example.com";
```

The same `API_URL` is used for both REST requests and the Socket.IO connection.

### Run Locally

```bash
npm run dev
```

Vite starts the development server (usually at `http://localhost:5173`).

---

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the project |

---

## Configuration

### API Base URL

Defined in `src/api/config.js`:

```js
export const API_URL = "http://localhost:4000";
```

Update this before building for a different environment.

### Site Metadata

Landing/meta helpers live in `src/config/site.js` and `src/hooks/usePageMeta.jsx`.

### Vercel Rewrites & Headers

`vercel.json` configures:

- SPA rewrites for `/auth`, `/docs`, `/worker/*`, `/manager/*`, `/admin/*`, etc.
- Long-term caching for hashed assets
- No-cache headers for `index.html` and service worker files
- Additional cache headers for images, fonts, and media
- `X-Robots-Tag: noindex, nofollow` on private/app routes

---

## Routes

| Path | Access | Page |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/docs` | Public | Documentation |
| `/auth` | Guest only | Login / Register |
| `/pending` | Pending manager | Waiting for approval |
| `/banned` | Banned users | Banned account screen |
| `/worker` | Worker (in a team) | Worker dashboard |
| `/worker/my-invites` | Worker | Invitations |
| `/worker/reviewed` | Worker (in a team) | Reviewed tasks |
| `/worker/chat` | Worker | Chat with manager |
| `/worker/me/:id` | Worker | Profile |
| `/manager` | Manager | Manager dashboard |
| `/manager/verification` | Manager | Verification queue |
| `/manager/available-workers` | Manager | Available workers |
| `/manager/pending-invites` | Manager | Pending invitations |
| `/manager/reviewed` | Manager | Reviewed tasks |
| `/manager/reports` | Manager | Reports |
| `/manager/plans` | Manager | Plans & payments |
| `/manager/chat` | Manager | Chat with workers |
| `/manager/me/:id` | Manager | Profile |
| `/admin` | Admin | Admin dashboard |
| `/admin/users` | Admin | All users |
| `/admin/requests` | Admin | Manager requests |
| `/admin/add-plan` | Admin | Plan management |
| `/admin/payments` | Admin | Manual payments review |
| `/admin/maintenance` | Admin | Maintenance settings |
| `/admin/me/:id` | Admin | Profile |
| `*` | Public | 404 page |

Route guards redirect users based on role, team status (`managerId`), banned state, and auth state. Backend authorization is still enforced on every API call and socket connection.

---

## Real-time Updates

The frontend connects to the backend with Socket.IO using the authenticated cookie session. Events are delivered to server-controlled rooms (user room, `admins`, `managers`, `workers`).

### Main server → client events

| Area | Events |
| --- | --- |
| Tasks | `task_created`, `new_task_assigned`, `task_updated`, `task_status_updated`, `task_updated_by_worker`, `task_deleted`, `task_removed` |
| Verification | `reviewed_tasks_updated`, `verification_updated`, `admin_info_updated` |
| Team | `my_workers_updated`, `available_workers_updated`, `invite_received`, `invite_updated`, `manager_invites_updated`, `manager_requests_updated` |
| Billing | `subscription`, `plans_updated`, `manual_payment_updated`, `manual_payments_updated`, `payment_options_updated`, `payment_settings_updated` |
| Chat | `chat:message`, `chat:message_deleted` |
| Notifications | `new_notification` |
| Users | `user_updated`, `admin_info_updated` |
| Maintenance | `maintenance:updated` |
| Live location | `live:location`, `worker:location_update` |

### Client → server events

- `join_room` — join the authenticated user room
- `live:location` — worker live location update

Chat messages and deletes are sent through REST endpoints; the server broadcasts `chat:message` and `chat:message_deleted` events to both participants.

Socket authentication and room membership are handled server-side. Unauthenticated or banned users are rejected or disconnected.

---

## Project Structure

```text
frontend/
├─ public/                  # Static files, icons, manifest assets, robots.txt, sitemap.xml
├─ src/
│  ├─ api/                  # Axios API modules per feature
│  │  ├─ admin.api.js
│  │  ├─ auth.api.js
│  │  ├─ billing.api.js
│  │  ├─ chat.api.js
│  │  ├─ config.js          # API_URL (REST + Socket.IO)
│  │  ├─ invitation.api.js
│  │  ├─ maintenance.api.js
│  │  ├─ notification.api.js
│  │  ├─ report.api.js
│  │  ├─ task.api.js
│  │  └─ verification.api.js
│  ├─ config/               # Site metadata config
│  ├─ context/              # Global app context (auth, data, socket listeners, notifications)
│  ├─ hooks/                # Feature hooks (useAuth, useTasks, useChat, useSubscriptions, ...)
│  ├─ router/               # Route definitions and guards
│  ├─ services/             # Socket.IO client and local storage helpers
│  ├─ ui/
│  │  ├─ admin/             # Admin pages and components
│  │  ├─ manager/           # Manager pages and components
│  │  ├─ worker/            # Worker pages and components
│  │  ├─ docs/              # Public documentation page
│  │  ├─ banned/            # Banned account page
│  │  ├─ pendingManager/    # Pending manager page
│  │  ├─ ChatPannel.jsx     # Shared chat panel
│  │  ├─ NotificationDropdown.jsx
│  │  ├─ AllPlans.jsx       # Plans + manual payment UI
│  │  ├─ ReviewedTasks.jsx
│  │  ├─ ProfilePage.jsx
│  │  ├─ LandingPage.jsx
│  │  └─ ...
│  ├─ utils/                # MaintenanceGate, PlanAccess, PDF helpers, lazy retry
│  ├─ App.jsx               # App shell, toaster, online/offline handling
│  ├─ main.jsx              # React root entry
│  └─ pwa.js                # Service worker registration and update handling
├─ index.html
├─ vite.config.js           # Vite, Tailwind, React Compiler, PWA config
├─ vercel.json              # SPA rewrites and caching headers
├─ eslint.config.js
└─ package.json
```

---

## PWA & Offline Support

- Installable PWA with manifest and icons (`public/icons/`)
- Service worker registered with auto-update checks (hourly and on tab focus)
- Navigation requests: **network-first** with offline fallback
- API requests: **network-only** (never cached)
- Hashed scripts/styles: **cache-first**
- `index.html` is intentionally not precached so stale HTML does not hide new deployments
- Offline detection via `useOnlineStatus` and dedicated `OfflinePage`

---

## Branding & SEO

**Brand:** Proovix · **Domain:** `https://proovix.vercel.app` · **Tagline:** Verify · Track · Grow

### Brand assets

| Asset | Path | Size |
| --- | --- | --- |
| Logo (dark UI) | `src/assets/proovix-logo.png` | 425 × 142 |
| Logo (public) | `public/proovix-logo.png` | 425 × 142 |
| JSON-LD logo | `public/icons/icon-512.png` | 512 × 512 |
| Favicon | `public/favicon.png` | 64 × 64 |
| Apple touch icon | `public/apple-touch-icon.png` | 180 × 180 |
| PWA icons | `public/icons/icon-192.png`, `icon-512.png` | 192 / 512 |
| Social share card | `public/og-image.png` | 1200 × 630 |
| Desktop app icon | `proovix-desktop/build/icon.ico` | multi-size |

### Search engine setup

- `index.html` carries the brand title, description, keywords, canonical URL, Open Graph, Twitter card, and JSON-LD for `Organization`, `WebSite`, `SoftwareApplication` and `FAQPage`.
- `public/sitemap.xml` lists the landing page and `/docs`.
- `public/robots.txt` allows only the public landing and docs, and blocks private app routes plus AI crawlers.
- Private routes also send `X-Robots-Tag: noindex` from `vercel.json`.

### Getting indexed as "Proovix"

1. Open **Google Search Console** → add the property `https://proovix.vercel.app`.
2. Verify with the HTML file method: download Google's token file and place it in `public/`. The existing `public/google0a635caa2bbba999.html` is the verification token from the previous domain, so it must be replaced with the new one.
3. Submit `https://proovix.vercel.app/sitemap.xml`.
4. Use **URL Inspection → Request indexing** for `/` and `/docs`.
5. Keep the brand name in the page title, H1 area, and body copy — it already appears in the title, hero paragraph, FAQ and footer.

> Indexing is controlled by Google. A new domain usually takes a few days to a few weeks before it appears for the brand query.

---

## Deployment

The project is configured for **Vercel** (`vercel.json`), but works on any static host that supports SPA rewrites.

```bash
npm run build
```

Deploy the generated `dist/` directory and ensure:

1. `src/api/config.js` points to the production backend URL (override with `VITE_API_URL`).
2. Backend CORS allows the frontend origin with credentials enabled.
3. SPA fallback routes are configured (already covered by `vercel.json`).

Live frontend: [https://proovix.vercel.app](https://proovix.vercel.app)

### Rebrand deployment checklist

- Set the Vercel project domain to `proovix.vercel.app` and keep the old domain as a **301 redirect** to it.
- On Render, update `FRONTEND_URL` to `https://proovix.vercel.app` (CORS, Socket.IO, checkout redirects).
- On Render, update `MANUAL_ACCOUNT_TITLE` to `Proovix` if it is still set to the old name.
- Rebuild and republish the Windows desktop installer (`proovix-desktop`: `npm run build:win`) so the installer name and icon use the new brand.
- Re-run the Search Console verification and resubmit `sitemap.xml`.

---

## Security Notes

- Authentication uses server-set cookies; requests are sent with `withCredentials`.
- Route guards improve UX only; real authorization is enforced by the backend API and Socket.IO server.
- Socket rooms are joined server-side after cookie authentication.
- Private application routes are excluded from search indexing via `vercel.json` headers and `robots.txt`.
- Uploaded media is validated by the backend; the frontend restricts file pickers and shows upload errors.

---

## License

This project is proprietary. All rights reserved.
