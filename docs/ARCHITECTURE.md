# CloudDesk Architecture

This document describes the implemented frontend and backend architecture, MongoDB data models, authentication and authorization mechanisms, and transactional deletion behavior in CloudDesk.

---

## 1. System Overview

CloudDesk is a decoupled two-tier MERN application:

```text
React + Vite + TypeScript SPA (http://localhost:5173)
        │  Axios (JSON + Authorization: Bearer <JWT>)
        ▼
Express REST API — ES Modules (http://localhost:5001/api)
        │  Helmet · CORS · Rate Limit · express-validator · JWT protect
        ▼
Mongoose ODM
        │
        ▼
MongoDB Atlas (Replica Set — supports multi-document transactions)
```

---

## 2. Backend Architecture (`server/`)

The backend follows a modular **Routes → Middleware → Controllers → Models** structure using JavaScript ES Modules (`"type": "module"`).

### Startup & Application Separation
- **`src/server.js`**: Loads environment variables (`import 'dotenv/config'`), validates that `JWT_SECRET` is present at startup, connects to MongoDB Atlas via `connectDB()`, starts the HTTP server (default port `5001`), and registers graceful shutdown handlers for `SIGINT`, `SIGTERM`, and `unhandledRejection`.
- **`src/app.js`**: Configures Express middleware in order:
  1. `helmet()` for secure HTTP response headers.
  2. `cors()` restricted to `process.env.CLIENT_URL || 'http://localhost:5173'` with credentials enabled.
  3. `express.json({ limit: '10kb' })` to parse JSON payloads with size protection.
  4. Public `GET /api/health` endpoint reporting live Mongoose connection state.
  5. Route mounts: `/api/auth` and `/api/incidents` (which nests `/:id/comments`).
  6. `notFoundHandler` (`404`) and centralized `errorHandler`.

### Middleware Layer (`src/middleware/`)
- **`authMiddleware.js` (`protect`)**: Extracts `Bearer <token>`, verifies it with `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })`, loads the user from MongoDB, attaches `req.user`, and forwards missing/invalid/expired token errors to `errorHandler`.
- **`rateLimitMiddleware.js` (`authRateLimiter`)**: Limits `/api/auth/register` and `/api/auth/login` to 20 requests per 15 minutes per IP, emitting standard `RateLimit-*` headers and returning `429` when exceeded.
- **`validateMiddleware.js` (`validateRequest`)**: Reads `express-validator` results and returns structured `400` responses with field-level messages.
- **`errorMiddleware.js` (`notFoundHandler`, `errorHandler`)**: Centralizes JSON error formatting for malformed JSON (`400`), oversized payloads (`413`), Mongoose `CastError` (`400`), duplicate keys `11000` (`409`), schema `ValidationError` (`400`), and JWT errors (`401`). Stack traces are omitted outside `development`.

---

## 3. Frontend Architecture (`client/`)

The frontend is a React 19 + Vite 6 + TypeScript + Tailwind CSS v4 single-page application organized by concern:

- **API Layer (`src/api/`):**
  - `axios.ts`: Single Axios instance configured from `import.meta.env.VITE_API_URL` (default `http://localhost:5001/api`). Includes a request interceptor that attaches `Bearer <token>` from `localStorage` (`cloudesk_token`), a response interceptor that clears expired sessions on `401` and dispatches `cloudesk:auth-expired`, and `extractApiError()` for consistent UI error messages.
  - `authApi.ts`, `incidentApi.ts`, `commentApi.ts`: Strongly typed endpoint wrappers.
- **State & Routing (`src/context/`, `src/App.tsx`, `src/components/common/ProtectedRoute.tsx`):**
  - `AuthContext.tsx` manages `user`, `token`, `isAuthenticated`, `isLoading`, `register`, `login`, and `logout`.
  - `ProtectedRoute` guards `/dashboard`, waiting on `isLoading` before redirecting unauthenticated visitors to `/login`.
  - `PublicOnlyRoute` redirects already-authenticated users away from `/login` and `/register` to `/dashboard`.
- **Pages & Components (`src/pages/`, `src/components/`):**
  - `LoginPage.tsx` and `RegisterPage.tsx`: Responsive, validated auth forms with loading/disabled states.
  - `DashboardPage.tsx`: Orchestrates `DashboardStats`, debounced (300ms) search, priority/status filters, server-side pagination, incident table, and modals (`IncidentFormModal`, `IncidentDetailModal`, `DeleteConfirmModal`).
  - `CommentSection.tsx`: Embedded inside `IncidentDetailModal` to load, post, and delete comments with live character counts.
- **Types (`src/types/index.ts`):** Shared TypeScript interfaces for users, incidents, pagination, statistics, and comments.

---

## 4. Database Models & Indexes (`server/src/models/`)

### `User`
| Field | Type | Constraints / Behavior |
| --- | --- | --- |
| `name` | `String` | Required, trimmed, 2–80 chars |
| `email` | `String` | Required, unique, lowercase, trimmed, email regex |
| `password` | `String` | Required, min 8 chars, `select: false`, hashed via `bcryptjs` (12 salt rounds) in pre-save hook |
| `createdAt`, `updatedAt` | `Date` | Managed by `{ timestamps: true }` |

`toJSON` explicitly strips `password` and `__v`.

### `Incident`
| Field | Type | Constraints / Behavior |
| --- | --- | --- |
| `title` | `String` | Required, trimmed, 3–150 chars |
| `description` | `String` | Required, trimmed, 5–2000 chars |
| `service` | `String` | Required, trimmed, 2–80 chars |
| `priority` | `String` | Enum `Low \| Medium \| High \| Critical`, default `Medium` |
| `status` | `String` | Enum `Open \| In Progress \| Resolved`, default `Open` |
| `createdBy` | `ObjectId` | Required ref to `User` |
| `createdAt`, `updatedAt` | `Date` | Managed by `{ timestamps: true }` |

**Compound Indexes:** `{ createdBy: 1, createdAt: -1 }` (user-scoped newest-first listing) and `{ createdBy: 1, status: 1, priority: 1 }` (user-scoped filtering and aggregation).

### `Comment`
| Field | Type | Constraints / Behavior |
| --- | --- | --- |
| `incident` | `ObjectId` | Required ref to `Incident` |
| `author` | `ObjectId` | Required ref to `User` |
| `content` | `String` | Required, trimmed, 1–1000 chars |
| `createdAt`, `updatedAt` | `Date` | Managed by `{ timestamps: true }` |

**Compound Index:** `{ incident: 1, createdAt: 1 }` (chronological comment retrieval per incident).

---

## 5. Authentication Flow

1. **Registration / Login:** Client submits credentials to `POST /api/auth/register` or `POST /api/auth/login`. The backend verifies or hashes the password with `bcryptjs`, signs an `HS256` JWT containing `{ id: user._id }` with `JWT_SECRET` and `JWT_EXPIRES_IN`, and returns `{ success, token, user }` (never including `password`).
2. **Persistence & Startup Validation:** The frontend stores only the JWT in `localStorage` (`cloudesk_token`). On app startup or refresh, `AuthProvider` calls `GET /api/auth/me` to verify the token with the server. Invalid or expired tokens are cleared immediately.
3. **Mid-Session Expiry:** If any protected API call returns `401` while the user is active, the Axios response interceptor removes `cloudesk_token` and dispatches `cloudesk:auth-expired`, causing `AuthContext` to clear state and `ProtectedRoute` to redirect to `/login`.
4. **Logout:** Clears `cloudesk_token` and React auth state, then redirects to `/login`.

---

## 6. Authorization & Ownership Isolation

- Every `/api/incidents` and `/api/incidents/:id/comments` route is protected by `protect` (mounted once at the top of `incidentRoutes.js`).
- **Per-User Incident Scoping:** All incident reads, updates, deletes, and dashboard statistics filter strictly by `{ createdBy: req.user._id }`. Requesting or mutating another user's incident ID returns `404 Incident not found.` to prevent resource enumeration.
- **Mass-Assignment Protection:** `createIncident` derives `createdBy` exclusively from `req.user._id`; `updateIncident` explicitly allowlists `['title', 'description', 'service', 'priority', 'status']`; `createComment` accepts only `content` and derives `author` from `req.user._id`.
- **Comment Access Control:** Listing or posting comments first verifies the parent incident belongs to `req.user._id`. Deleting a comment requires matching `{ _id: commentId, incident: id, author: req.user._id }`. Author population selects only `name` (never `email` or `password`).

---

## 7. Transactional Incident Deletion

In `server/src/controllers/incidentController.js`, `deleteIncident` uses a MongoDB multi-document transaction (`mongoose.startSession()` + `session.withTransaction()`):

1. Deletes the incident scoped to `{ _id: req.params.id, createdBy: req.user._id }` within the transaction session. If no incident matches, throws a `404` error and aborts the transaction.
2. Deletes all associated comments via `Comment.deleteMany({ incident: incident._id }).session(session)`.
3. If either operation fails, MongoDB rolls back the entire transaction so neither orphaned comments nor partial deletions occur.
4. Always closes the session in `finally`.

Because MongoDB transactions require a replica set or sharded cluster (standard on MongoDB Atlas), `server/tests/api.test.js` verifies topology support and explicitly tests rollback behavior when comment cleanup fails.
