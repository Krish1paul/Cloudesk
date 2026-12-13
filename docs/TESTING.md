# CloudDesk Testing & Verification

This document summarizes the automated backend integration test suite, frontend production build verification, and how to run both locally.

---

## 1. Prerequisites for Running Tests

- Node.js v20+ (required for `node --env-file` and the built-in `node:test` runner)
- Valid `server/.env` configured with `MONGO_URI` pointing to a **MongoDB Atlas replica set or sharded cluster** (required by the transactional deletion tests) and `JWT_SECRET`

---

## 2. Commands

```bash
# Run the backend integration suite (21 tests)
npm test --prefix server

# Run TypeScript compilation and Vite production bundle
npm run build --prefix client
```

`npm test --prefix server` executes:
```bash
node --env-file=.env --test tests/api.test.js
```

---

## 3. Verified Results

| Check | Command | Verified Result |
| --- | --- | --- |
| Backend Integration Suite (`server/tests/api.test.js`) | `npm test --prefix server` | **21 / 21 tests passed** |
| Frontend TypeScript + Production Build | `npm run build --prefix client` | **Passed** (`tsc -b && vite build`, 0 errors) |

---

## 4. Backend Integration Test Coverage (`server/tests/api.test.js`)

The suite connects to MongoDB Atlas, verifies replica-set/sharded topology in `before()`, starts the real Express app on an ephemeral localhost port, executes real HTTP requests via `fetch`, and cleans up all temporary users, incidents, and comments in `after()` so runs are repeatable and never modify existing user data.

| Test Group | Tests | What Is Verified |
| --- | :---: | --- |
| **Health Check** | 1 | `GET /api/health` returns `200` and `database: "connected"`. |
| **Validation & Malformed Payloads** | 3 | Malformed JSON returns `400` (`Invalid JSON`) instead of `500`; non-string auth payloads rejected with `400`; oversized password (`>128` chars) rejected with `400`. |
| **Authentication & JWT Security** | 6 | Registration preserves apostrophes in `name`, never leaks `password`, and returns `RateLimit-*` headers; second user registration for isolation tests; duplicate email returns `409`; valid login returns `200` + JWT; wrong password returns generic `401`; `GET /api/auth/me` enforces missing, invalid, and expired `HS256` JWTs (`401`) and returns safe profile for valid JWT (`200`). |
| **Dashboard Statistics (Zero-State & User-Scoped)** | 2 | Unauthenticated `GET /api/incidents/stats` returns `401`; brand-new user receives all zero-count `byPriority` and `byStatus` categories (`200`). |
| **Incidents CRUD, Search, Filters, Pagination, Comments & Transactions** | 8 | Unauthenticated access returns `401`; missing/non-string fields rejected (`400`); creation ignores spoofed `createdBy`; user-scoped listing, description search, priority/status filtering, pagination boundaries (`page=1`, `page=99` empty slice, `limit=100` rejected with `400`); ObjectId validation (`400`), update immutability on `createdBy`, cross-user `GET`/`PUT`/`DELETE` blocked (`404`); user-scoped stats exclude other users; comment validation (empty / `>1000` chars), chronological ordering, author-name-only population, cross-user comment access blocked (`404`), non-author comment deletion blocked (`404`), author comment deletion (`200`), transactional cascade deletion on `DELETE /api/incidents/:id`; **transactional rollback test** injecting a comment-cleanup failure and asserting both the incident and its comment remain intact (`500`). |
| **Auth Rate Limiting** | 1 | Repeated login attempts trigger `429 Too Many Requests` with `"Too many authentication attempts..."`. |
| **Total** | **21** | **21 / 21 passed** |

---

## 5. Current Testing Scope & Notes

- **Automated frontend unit/component tests** (e.g., Vitest / React Testing Library) are not currently configured; frontend verification relies on strict TypeScript compilation (`tsc -b`), Vite production bundling (`vite build`), and manual/live end-to-end walkthroughs against the running Express + MongoDB Atlas backend.
- Because `server/tests/api.test.js` executes real MongoDB transactions, running it against a standalone (non-replica-set) local MongoDB instance will fail the topology assertion in `before()`.
