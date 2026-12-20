<div align="center">

# Proovix

### Field Work Verification & Workforce Management Platform

**GPS check-ins · Photo proof · Task approvals · Live tracking · Team chat · Billing**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white)](https://socket.io/)
[![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)

[Overview](#-overview) ·
[Features](#-key-features) ·
[Tech Stack](#-tech-stack) ·
[Getting Started](#-getting-started) ·
[API Reference](#-api-overview) ·
[Deployment](#-deployment)

</div>

![Proovix — Field Work Verification Platform](./proovix-thumbnail.png)

---

## Overview

**Proovix** is a full-stack, installable Progressive Web App that helps teams verify field work with confidence.

Managers create site tasks, assign one or more workers, and track progress in real time. Workers check in and check out using GPS location and photo proof. Managers review submissions, approve or reject each worker individually, and generate work reports and payslips. Everything stays in sync through REST APIs and Socket.IO realtime events.

The project is organized as a monorepo:

| Folder | Description |
| --- | --- |
| `frontend/` | React + Vite PWA (manager, worker, and admin dashboards) |
| `backend/` | Express + Socket.IO REST API with MongoDB and Redis |
| `proovix-desktop/` | Desktop packaging assets |

---

## Key Features

### Task & Field Verification
- Create field tasks with description, due date, site location, geofence radius, and reference images.
- Assign one or multiple workers to the same task.
- GPS-based check-in and check-out with photo submission.
- Per-worker task state and approvals — one worker's approval does not overwrite another worker's status.
- Site distance calculation and geofence validation.
- Review queue with approve, reject (with reason), and deletion workflows.
- Automatic working-hours and payslip calculation.

### Live Tracking
- Manager can open a live map for active tasks.
- Worker location updates are streamed over Socket.IO.
- Shows worker avatar, GPS coordinates, accuracy, and distance from the site.
- Snapshot endpoint for loading the current on-site workers when the map opens.

### Team Management
- Manager invitation flow with accept/reject support.
- Available workers directory for workers without a team.
- Worker profiles with hourly rate, phone, and avatar.
- Team plan limits and worker capacity tracking.

### Realtime Chat & Notifications
- One-to-one chat between managers and their assigned workers.
- Text messages, media attachments, read-aware conversation layout, and message deletion.
- Realtime delivery with Socket.IO, including sender/receiver avatar metadata.
- In-app notifications for messages, invitations, approvals, payments, and account updates.

### Plans, Billing & Payments
- Subscription plans with worker/task limits.
- Safepay checkout integration with webhook support.
- Manual payment flow — JazzCash, Easypaisa, and bank transfer — with admin approval/rejection.
- Worker payslips and payment review pages.
- Plan access gating (for example, chat availability depends on the active plan).

### Admin Control Center
- Dashboard insights for users, managers, tasks, and revenue.
- Approve or reject manager account requests.
- Manage users: view, verify, edit, ban, or delete.
- Create and manage subscription plans.
- Review manual payments and configure payment options.
- Maintenance mode controls.

### Product Experience
- Separate, role-protected dashboards for **Admin**, **Manager**, and **Worker**.
- Responsive layout for desktop and mobile.
- Installable PWA with offline fallback and automatic service-worker updates.
- Accessible forms, keyboard-friendly modals, and consistent soft UI system.
- Media uploads and optimization through ImageKit.

---

## User Roles

| Role | What they can do |
| --- | --- |
| **Admin** | Approve manager requests, manage users and plans, review manual payments, configure maintenance mode, view platform statistics. |
| **Manager** | Create and assign tasks, invite workers, review check-ins/check-outs, track live locations, view reports, manage paid plans, chat with workers. |
| **Worker** | View assigned tasks, check in/out with GPS + photo proof, view reviewed/payment history, respond to team invites, chat with their manager. |
| **Pending Manager** | Waiting for admin approval before unlocking the manager workspace. |

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Proovix PWA"]
        UI["React 19 + Vite"]
        State["Context + Axios"]
        SocketClient["Socket.IO Client"]
    end

    subgraph Server["Proovix API"]
        API["Express 5 REST API"]
        IO["Socket.IO Server"]
        Auth["JWT Cookie Auth + RBAC"]
        Cache["Redis Cache"]
    end

    subgraph Data["Data & Services"]
        DB[(MongoDB)]
        Media["ImageKit"]
        Payments["Safepay"]
        Email["Email Service"]
    end

    UI --> State --> API
    UI --> SocketClient --> IO
    API --> Auth
    API --> Cache
    API --> DB
    IO --> DB
    API --> Media
    API --> Payments
    API --> Email
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, Recharts, Leaflet, Lucide Icons, Socket.IO Client |
| **PWA & UX** | vite-plugin-pwa, Workbox runtime caching, React Hot Toast, custom dashboard UI kit |
| **Backend** | Node.js, Express 5, Socket.IO 4, Mongoose 9, JWT, bcryptjs, cookie-parser |
| **Validation & Security** | Helmet, CORS origin allowlist, express-rate-limit, role middleware, token blacklist |
| **Data & Caching** | MongoDB, Redis (`redis` v6) |
| **Media & Payments** | ImageKit, Sharp, Multer, Safepay, manual payment records |
| **Email** | Verification codes and account notifications |
| **Testing** | Vitest, Supertest, MongoDB Memory Server |
| **Deployment** | Vercel (frontend), Render (backend), MongoDB Atlas |

---

## Project Structure

```text
proovix/
├── backend/
│   ├── src/
│   │   ├── config/        # Environment, MongoDB, Redis configuration
│   │   ├── controllers/   # Auth, tasks, verification, chat, billing, admin
│   │   ├── middleware/    # Authentication, role checks, rate limiting
│   │   ├── models/        # User, Task, Verification, Invitation, Message...
│   │   ├── router/        # API route modules
│   │   ├── services/      # Task progress, safe user, chat, uploads, plans
│   │   └── utils/         # Cache helpers and utilities
│   ├── scripts/           # Database migration scripts
│   ├── tests/             # Vitest integration tests
│   ├── .env.example
│   └── index.js           # Express + Socket.IO entry point
│
├── frontend/
│   ├── public/            # Icons, manifest assets, offline assets
│   ├── src/
│   │   ├── api/           # Axios API clients
│   │   ├── assets/        # Logos and static images
│   │   ├── context/       # Global app state + realtime sync
│   │   ├── hooks/         # useAuth, useChat, useTasks, useInvitation...
│   │   ├── router/        # Role-protected routes
│   │   ├── services/      # Socket.IO client
│   │   └── ui/            # Pages and components by role
│   ├── vite.config.js     # Vite + PWA configuration
│   └── package.json
│
├── proovix-thumbnail.png
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm**
- **MongoDB** — local instance or MongoDB Atlas
- **Redis** — recommended; falls back to direct fetches if unavailable in local dev
- **ImageKit account** — for avatar, task image, and proof uploads
- **Safepay account** — sandbox keys are enough for local testing

### 1. Clone the Repository

```bash
git clone <repository-url>
cd proovix
```

### 2. Configure the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port (default `4000`) |
| `NODE_ENV` | No | `development` or `production` |
| `MONGO_URI` | Yes | MongoDB connection string |
| `DB_NAME` | No | Database name (default `field-proof`) |
| `JWT_SECRET` | Yes | Long random secret for signing tokens |
| `FRONTEND_URL` | Yes | Allowed frontend origin(s); comma-separated for multiple origins |
| `IMAGEKIT_PRIVATE_KEY` | Yes | ImageKit private API key |
| `REDIS_URL` | Recommended | Redis cache connection URL |
| `MAILJET_API_KEY` | Optional | Email delivery API key |
| `MAILJET_SECRET_KEY` | Optional | Email delivery secret |
| `SAFEPAY_ENV` | Optional | `sandbox` or `production` |
| `SAFEPAY_PUBLIC_KEY` | Optional | Safepay public key |
| `SAFEPAY_SECRET_KEY` | Optional | Safepay secret key |
| `SAFEPAY_WEBHOOK_SECRET` | Optional | Safepay webhook verification secret |
| `SAFEPAY_INTENT` | Optional | Checkout intent (default `CYBERSOURCE`) |
| `MANUAL_ACCOUNT_TITLE` | Optional | Manual payment account title |
| `MANUAL_JAZZCASH_NUMBER` | Optional | JazzCash receiving number |
| `MANUAL_EASYPAISA_NUMBER` | Optional | Easypaisa receiving number |
| `MANUAL_BANK_NAME` | Optional | Bank name |
| `MANUAL_BANK_ACCOUNT_TITLE` | Optional | Bank account title |
| `MANUAL_BANK_ACCOUNT_NUMBER` | Optional | Bank account number |
| `MANUAL_BANK_IBAN` | Optional | Bank IBAN |
| `MANUAL_PAYMENT_NOTE` | Optional | Extra instructions shown to payers |

> Never commit `.env` files or real credentials. Manual payment methods appear only when at least one manual payment value is configured.

Start the API:

```bash
npm run dev
```

The backend runs at `http://localhost:4000`. Health check:

```bash
curl http://localhost:4000/api/health
```

### 3. Configure the Frontend

```bash
cd ../frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

The API base URL is configured in:

```text
frontend/src/api/config.js
```

Set it to `http://localhost:4000` for local development, and to your deployed backend URL before creating a production build.

> The backend `.env` `FRONTEND_URL` must match the frontend origin exactly, for example `http://localhost:5173` locally or your production domain on Vercel.

### 4. Run Both Apps

Open two terminals:

```bash
# Terminal 1 — API
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

---

## Available Scripts

### Backend

| Command | Description |
| --- | --- |
| `npm run dev` | Start API with Nodemon |
| `npm start` | Start API in production mode |
| `npm test` | Run all Vitest integration tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run migrate:mult-worker` | Run multi-worker approval migration |

### Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production build + PWA service worker |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint checks |

---

## Core Workflows

### 1. Task Lifecycle

```text
pending → in-progress → completed → approved / rejected
```

- A task can be assigned to multiple workers.
- Each worker has independent progress (pending, active, approved, rejected).
- The overall task status is recalculated from all assigned workers.
- Rejected work includes a manager-provided reason and can be tracked per worker.

### 2. GPS + Photo Verification

1. Worker opens an assigned task and checks in with GPS + arrival photo.
2. Worker checks out with GPS + departure photo.
3. Location and geofence radius are validated.
4. Manager sees the submission in the Verification Hub.
5. Manager approves or rejects it; payslips and reports update automatically.

### 3. Live Tracking

- Active worker locations are streamed over Socket.IO.
- Updates are throttled and include worker profile data.
- The manager map consumes the latest positions and calculates distance from the site.

### 4. Realtime Chat

- Managers can chat with workers on their team.
- Messages include text or uploaded media.
- Loaded messages and realtime socket messages both include sender/receiver avatar data.
- Chat access is checked against the team relationship and active plan.

### 5. Billing & Payments

- Managers choose a subscription plan and pay through Safepay or a manual method.
- Manual payments remain pending until an admin approves or rejects them.
- Admin payment settings control which payment options are visible.
- Subscription status controls plan-based access such as chat.

---

## API Overview

Base URL: `http://localhost:4000/api`

> All protected routes use an HTTP-only JWT cookie. Role-based access is enforced on the server.

| Route Group | Purpose | Example Endpoints |
| --- | --- | --- |
| `/api/health` | Server health check | `GET /api/health` |
| `/api/auth` | Authentication, session, profile, workers, users | `POST /register`, `POST /login`, `GET /session`, `GET /me`, `GET /my-workers`, `GET /available-workers`, `PUT /update-user/:id` |
| `/api/tasks` | Task creation and retrieval | `POST /create`, `GET /all`, `GET /my-tasks`, `GET /task/:id`, `DELETE /del-task/:id` |
| `/api/verify` | Check-in/out, verification review, live snapshot, reports | `POST /check-in`, `POST /check-out`, `GET /verifications`, `POST /approve-verification/:id`, `POST /reject-verification/:id`, `GET /live/:taskId` |
| `/api/invitations` | Team invitations | `POST /invite`, `POST /accept-invite`, `POST /reject-invite`, `GET /worker-invitations`, `GET /manager-invitations`, `PUT /leave-team` |
| `/api/chat` | Direct messaging | `GET /:otherUserId`, `POST /send`, `DELETE /:messageId` |
| `/api/notifications` | In-app notifications | List, mark as read |
| `/api/admin` | Admin operations | `/admin-info`, `/manager-requests`, `/add-plan`, `/manual-payments`, ban/update/delete users |
| `/api/billing` | Subscription and checkout flows | Plan checkout, subscription management |
| `/api/system` | Maintenance mode status | Public maintenance status |
| `/api/safepay/webhook` | Safepay payment webhook | Raw-body webhook endpoint |

### Realtime Socket Events

| Event | Direction | Purpose |
| --- | --- | --- |
| `chat:send` | Client → Server | Send a chat message over socket |
| `chat:message` | Server → Client | New message delivered to sender and receiver |
| `chat:message_deleted` | Server → Client | Remove a deleted message from both sides |
| `live:location` | Client ↔ Server | Worker location update / manager live map update |
| `new_notification` | Server → Client | Push a new notification |
| `invite_received`, `invite_updated` | Server → Client | Invitation created or answered |
| `my_workers_updated`, `available_workers_updated` | Server → Client | Refresh team-related lists |
| `task_status_updated`, `verification_updated` | Server → Client | Sync task and verification state |

---

## Security Highlights

- JWT stored in **HTTP-only cookies**, with logout token blacklisting.
- Password hashing with **bcryptjs**.
- **Helmet** security headers and CORS origin allowlist.
- Origin checks for state-changing requests.
- Role and ownership checks on tasks, verification, chat, billing, and admin routes.
- Rate limiting for authentication, general API traffic, uploads, and verification actions.
- Safe user projection — password and sensitive fields are never returned.
- Banned users are blocked from REST and Socket.IO immediately.
- Upload type and size validation before ImageKit processing.

---

## Testing

```bash
cd backend
npm test
```

The backend test suite uses **Vitest**, **Supertest**, and **MongoDB Memory Server** (an isolated in-memory MongoDB replica set) so tests do not touch the shared database.

Current coverage includes:

- Authentication and session flows
- Task creation and retrieval
- Multi-worker verification and approval flows
- Chat authorization, deletion, and socket events
- Billing and manual payment flows

---

## Deployment

### Frontend — Vercel

1. Set the project root to `frontend/`.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Update `frontend/src/api/config.js` to point to the deployed backend URL before building.
5. Deploy. The PWA service worker is generated automatically.

### Backend — Render

1. Set the root directory to `backend/`.
2. Build command: `npm install`
3. Start command: `npm start`
4. Add all production environment variables in the Render dashboard.
5. Set `FRONTEND_URL` to your deployed frontend origin. For multiple origins, use a comma-separated list.

### Production Checklist

- [ ] Strong, unique `JWT_SECRET`
- [ ] `NODE_ENV=production`
- [ ] MongoDB Atlas IP allowlist configured
- [ ] Redis instance connected
- [ ] ImageKit production keys configured
- [ ] Safepay live keys configured and webhook verified
- [ ] `FRONTEND_URL` matches the deployed frontend origin
- [ ] Frontend API URL points to the production backend
- [ ] No `.env` files or credentials committed to Git
- [ ] Backend tests and frontend production build pass

---

## Troubleshooting

| Problem | Solution |
| --- | --- |
| `EADDRINUSE :::4000` | Another backend process is already running. Stop it or change `PORT`. |
| CORS error in browser | Make sure `FRONTEND_URL` in backend `.env` exactly matches the frontend origin. |
| API calls go to the wrong host | Update `frontend/src/api/config.js` and restart Vite. |
| Redis connection failed | Local dev can run without Redis; configure `REDIS_URL` for caching in production. |
| Socket.IO not connecting | Confirm cookies are being sent (`withCredentials`), the backend is running, and the frontend origin is allowed. |
| PWA shows an old build | Hard-refresh the page; the service worker is configured for auto-update with network-first navigation. |

---

## License & Usage

This is a private commercial project. All rights reserved by Proovix.

---

<div align="center">

**Built with care for teams that work in the field.**

</div>