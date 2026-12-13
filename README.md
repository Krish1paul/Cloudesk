# CloudDesk – Cloud Incident Management System

A full-stack MERN application built for the **Frigga Cloud Labs Software Developer Intern Assessment** to track, triage, filter, analyze, and discuss cloud infrastructure incidents with JWT authentication and strict per-user data isolation.

## Project Links

- **Repository:** `<YOUR_GITHUB_REPOSITORY_URL>`
- **Live Demo:** `<LIVE_DEMO_URL_IF_DEPLOYED>`
- **Documentation:** [Architecture](docs/ARCHITECTURE.md) · [API Reference](docs/API.md) · [Testing](docs/TESTING.md) · [Antigravity Usage](docs/ANTIGRAVITY_USAGE.md)

---

## Overview & Problem Statement

Engineering teams operating cloud infrastructure need a reliable way to log outages, classify severity, monitor resolution progress, and preserve triage notes in one place. Without structured tracking, incident context gets scattered across chat threads and spreadsheets, making it hard to see active critical issues or review incident history.

**CloudDesk** solves this with a clean, full-stack incident management workflow backed by MongoDB Atlas—providing authenticated per-user workspaces, real-time MongoDB-aggregated dashboard metrics, server-side search/filter/pagination, and chronological incident comment threads.

---

## Features

- **User Authentication & Route Protection:** Registration and login with `bcryptjs` password hashing (12 salt rounds), `HS256` JWT issuance/verification, `localStorage` session persistence validated via `GET /api/auth/me`, automatic logout on mid-session `401` expiry, and guarded React routes.
- **Dashboard Statistics:** Five summary cards (`Total Incidents`, `Open`, `In Progress`, `Resolved`, `Critical`) plus accessible **Priority Distribution** and **Status Distribution** charts calculated in MongoDB via `$match` + `$facet` aggregation.
- **Incident Management (CRUD):** Create, view, edit, and delete incidents with `Low | Medium | High | Critical` priorities and `Open | In Progress | Resolved` statuses, scoped strictly to `req.user._id`.
- **Search, Filtering & Pagination:** Debounced (300ms) search across incident `title` and `description`, priority and status dropdown filters, one-click filter reset, and server-side pagination (`page`, `limit`).
- **Incident Comments & Transactional Deletion:** Chronological comment threads inside the incident detail view with a 1000-character limit and live counter, author-only deletion, and atomic multi-document MongoDB transaction cleanup when deleting an incident.
- **Security Hardening:** `Helmet` HTTP headers, CORS restricted to `CLIENT_URL`, rate limiting on auth routes (`express-rate-limit`), strict `express-validator` string/type/length checks, ObjectId validation, and allowlisted field updates to prevent mass assignment.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, TypeScript 5.8, Tailwind CSS v4, React Router 7, Axios |
| **Backend** | Node.js (ES Modules), Express 4, Mongoose 8, MongoDB Atlas |
| **Security** | `jsonwebtoken` (`HS256`), `bcryptjs`, `helmet`, `cors`, `express-validator`, `express-rate-limit` |
| **Testing** | Node.js built-in test runner (`node:test` + `node:assert/strict`) |

---

## Architecture & Folder Structure

CloudDesk uses a decoupled client-server architecture:

- **Backend (`server/`):** Follows **Routes → Middleware (Auth / Validation / Rate Limit) → Controllers → Models**, backed by MongoDB Atlas (replica set topology supporting transactions) and centralized error handling.
- **Frontend (`client/`):** Follows **Pages → Components → Context / API**, with a single Axios client (`src/api/axios.ts`) that injects JWT headers and handles `401` session expiration globally.

```text
ClouDesk/
├── client/                              # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── api/                         # axios.ts, authApi.ts, incidentApi.ts, commentApi.ts
│   │   ├── components/
│   │   │   ├── common/                  # ProtectedRoute.tsx, IncidentBadges.tsx
│   │   │   ├── dashboard/               # DashboardStats.tsx
│   │   │   └── incidents/               # IncidentFormModal, IncidentDetailModal, DeleteConfirmModal, CommentSection
│   │   ├── context/                     # AuthContext.tsx
│   │   ├── pages/                       # LoginPage.tsx, RegisterPage.tsx, DashboardPage.tsx
│   │   └── types/                       # Shared TypeScript interfaces
│   ├── .env.example
│   └── package.json
├── server/                              # Express + Mongoose backend API
│   ├── src/
│   │   ├── config/                      # db.js
│   │   ├── controllers/                 # authController.js, incidentController.js, commentController.js
│   │   ├── middleware/                  # authMiddleware.js, errorMiddleware.js, rateLimitMiddleware.js, validateMiddleware.js
│   │   ├── models/                      # User.js, Incident.js, Comment.js
│   │   ├── routes/                      # authRoutes.js, incidentRoutes.js, commentRoutes.js
│   │   ├── app.js                       # Express app & middleware wiring
│   │   └── server.js                    # Env validation, DB startup & graceful shutdown
│   ├── tests/                           # api.test.js (21 automated integration tests)
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── TESTING.md
│   ├── ANTIGRAVITY_USAGE.md
│   └── screenshots/                     # UI screenshots
├── .gitignore
└── README.md
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for a detailed architectural breakdown.

---

## Prerequisites

- **Node.js** v20+ (tested on Node v24.13.0; required for `node --env-file` and `node:test`)
- **npm** v10+
- **MongoDB Atlas** cluster (replica set topology is required for transactional incident deletion)

---

## Installation & Environment Configuration

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd ClouDesk
```

### 2. Configure Environment Variables

Create local `.env` files from the tracked `.env.example` templates (`.env` files are excluded via `.gitignore`):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env` variables** (see [server/.env.example](server/.env.example)):

| Variable | Example / Default | Purpose |
| --- | --- | --- |
| `PORT` | `5001` | Port for the Express API server |
| `NODE_ENV` | `development` | Runtime environment (`development` or `production`) |
| `MONGO_URI` | `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/cloudesk?retryWrites=true&w=majority` | MongoDB Atlas connection string |
| `CLIENT_URL` | `http://localhost:5173` | Allowed frontend origin for CORS |
| `JWT_SECRET` | `<strong-random-secret>` | Secret key used to sign/verify `HS256` JWTs |
| `JWT_EXPIRES_IN` | `1d` | Token expiration window |

**`client/.env` variables** (see [client/.env.example](client/.env.example)):

| Variable | Example / Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5001/api` | Base URL for the backend REST API |

### 3. Install Dependencies

```bash
npm install --prefix server
npm install --prefix client
```

---

## Running Locally

Start the backend and frontend in two separate terminals:

```bash
# Terminal 1 — Start Backend API (http://localhost:5001)
cd server
npm run dev
```

```bash
# Terminal 2 — Start Frontend Dev Server (http://localhost:5173)
cd client
npm run dev
```

Verify the API health endpoint at `http://localhost:5001/api/health`, then open `http://localhost:5173` in your browser.

---

## API Documentation

Complete endpoint documentation, authentication rules, validation constraints, and request/response examples are available in **[docs/API.md](docs/API.md)**.

---

## Testing & Verification

### Commands

```bash
# Run the backend integration test suite against MongoDB Atlas
npm test --prefix server

# Run TypeScript type-checking and Vite production build
npm run build --prefix client
```

### Verified Results

- **Backend Integration Suite (`server/tests/api.test.js`):** **21 / 21 tests passed** (health check, validation & malformed JSON, auth & JWT security, zero-state & user-scoped stats, incident CRUD/search/filters/pagination, cross-user isolation, comments, transactional incident deletion & rollback, and auth rate limiting).
- **Frontend Production Build (`tsc -b && vite build`):** **Passed** with 0 TypeScript errors.

See [docs/TESTING.md](docs/TESTING.md) for the complete test matrix and coverage details.

---

## Screenshots

### Login Page
![CloudDesk Login Page](docs/screenshots/login.png)

### Incident Dashboard & Statistics
![CloudDesk Dashboard](docs/screenshots/dashboard.png)

### Create Incident Modal
![CloudDesk Create Incident Modal](docs/screenshots/create-incident.png)

### Incident Details & Comments
![CloudDesk Incident Details and Comments](docs/screenshots/incident-details.png)

---

## AI-Assisted Development Using Antigravity

Google Antigravity was used for **implementation** across five milestone-driven development phases, while **CodeZero** was used separately for **selected repository analysis and review** (detailed below). All generated code was reviewed, configured locally against MongoDB Atlas, and verified through automated tests and live browser workflows.

### 1. MERN Project Scaffolding and Architecture Setup
- **What Antigravity helped implement:** Created the `client/`, `server/`, and `docs/` folder structure, initialized Express (ES Modules) with `helmet`, `cors`, MongoDB connection logic, centralized error middleware, and scaffolded the React + Vite + TypeScript + Tailwind CSS v4 frontend with a shared Axios client and live `/api/health` check.
- **What I reviewed or independently verified:** Configured local `.env` files with MongoDB Atlas, adjusted the backend port to `5001` to avoid local port conflicts, and verified live frontend-to-backend connectivity.
- **Outcome:** A clean, modular MERN baseline that built without TypeScript or runtime errors before feature work began.

### 2. Authentication Implementation with JWT, bcrypt Password Hashing, and Protected Routes
- **What Antigravity helped implement:** Built the `User` Mongoose model (`bcryptjs` pre-save hashing, `select: false`, `toJSON` password stripping), `authController`, `authMiddleware` (`protect`), `authRateLimiter`, `AuthContext`, `ProtectedRoute`/`PublicOnlyRoute`, and responsive `LoginPage` and `RegisterPage` screens.
- **What I reviewed or independently verified:** Verified password non-exposure in API responses, tested duplicate registration (`409`), generic login errors (`401`), session persistence across page refreshes via `GET /api/auth/me`, and route redirection after login/logout.
- **Outcome:** End-to-end JWT authentication with rate-limited auth endpoints and protected frontend routing.

### 3. Incident CRUD Implementation with Search, Filters, and Pagination
- **What Antigravity helped implement:** Built the `Incident` model with compound indexes, owner-scoped CRUD endpoints (`POST`, `GET`, `PUT`, `DELETE /api/incidents`), regex-safe search, priority/status filters, server-side pagination, and upgraded `DashboardPage` with debounced search, filter controls, loading skeletons, and create/edit/detail/delete modals.
- **What I reviewed or independently verified:** Verified that cross-user read/update/delete requests return `404`, mass-assignment attempts on `createdBy` are ignored, pagination resets cleanly on filter changes, and desktop/mobile layouts render without overflow.
- **Outcome:** Complete, responsive, per-user incident management backed by live MongoDB queries.

### 4. Dashboard Statistics and Incident Comments Implementation
- **What Antigravity helped implement:** Added `GET /api/incidents/stats` using a single MongoDB `$match` + `$facet` aggregation pipeline with zero-count defaults, built the `Comment` model and nested `/api/incidents/:id/comments` endpoints with author-name-only population and author-only deletion, and integrated `DashboardStats` and `CommentSection` into the React UI.
- **What I reviewed or independently verified:** Confirmed stats match MongoDB counts and update immediately after creating, editing, or deleting incidents; verified chronological comment ordering, 1000-character validation, and author-only delete controls.
- **Outcome:** Real-time dashboard visibility and chronological incident collaboration without fetching entire collections into memory.

### 5. Backend Security Hardening, Integration Testing, and Transactional Incident Deletion
- **What Antigravity helped implement:** Conducted a severity-classified security and quality audit, fixed malformed JSON `400` handling, removed duplicate auth middleware and redundant indexes, added `.isString()` / password-length guards, pinned `HS256` JWT signing/verification, added frontend `401` session-expiry handling, and built the `node:test` backend integration suite in `server/tests/api.test.js`.
- **What I reviewed or independently verified:** Sanitized `server/.env.example` and checked Git history for secrets, upgraded `deleteIncident` to use MongoDB multi-document transactions (`mongoose.startSession()` + `session.withTransaction()`) with a rollback test verifying incident and comment retention on failure, and verified all **21 / 21** integration tests and the frontend production build pass.
- **Outcome:** A hardened, tested, assessment-ready application with atomic incident-and-comment deletion.

For a deeper breakdown of each activity, see [docs/ANTIGRAVITY_USAGE.md](docs/ANTIGRAVITY_USAGE.md).

---

## CodeZero-Assisted Activities

While **Antigravity** was used for application implementation, **CodeZero** was used for selected repository analysis and review. The table below accurately separates completed CodeZero analysis from proposed reviews that have not yet been independently executed in CodeZero.

| # | Activity | Status | Scope & Distinction |
| --- | --- | --- | --- |
| 1 | **Repository architecture and security review** | **Completed** | Used CodeZero to analyze the existing repository structure and security posture. Analysis only—code changes were not implemented by CodeZero. |
| 2 | **Investigation of incident deletion atomicity and orphaned comments** | **Completed** | Used CodeZero to investigate the sequential incident/comment deletion flow and identify the orphaned-comment risk if comment cleanup fails partway through. This analysis informed the MongoDB transaction hardening in `deleteIncident`. |
| 3 | **Review of authentication, JWT security and authorization** | **Proposed (not yet verified in CodeZero)** | Planned for independent CodeZero review; currently verified via Antigravity audit and `server/tests/api.test.js`. |
| 4 | **Review of backend integration tests and test coverage** | **Proposed (not yet verified in CodeZero)** | Planned for independent CodeZero review; the 21-test suite has been executed locally against MongoDB Atlas. |
| 5 | **Review of API validation, error handling and production readiness** | **Proposed (not yet verified in CodeZero)** | Planned for independent CodeZero review; validation and error-handling fixes were implemented during Milestone 5. |

See [docs/ANTIGRAVITY_USAGE.md](docs/ANTIGRAVITY_USAGE.md#codezero-assisted-activities) for full details on each activity.
