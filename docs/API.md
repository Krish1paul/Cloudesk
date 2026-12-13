# CloudDesk REST API Reference

**Base URL (local development):** `http://localhost:5001/api`

## Conventions

- **Content-Type:** `application/json` (payload size limit: `10kb`)
- **Authentication:** Protected endpoints require `Authorization: Bearer <jwt-token>`
- **Error Format:**
  ```json
  {
    "success": false,
    "message": "Human-readable error description"
  }
  ```
  Validation errors (`400`) also include an `errors` array of `{ "field": "...", "message": "..." }`.
- **Common Status Codes:** `200` OK, `201` Created, `400` Validation / Invalid JSON / Invalid ObjectId, `401` Missing/Invalid/Expired JWT or Invalid Credentials, `404` Not Found or Unauthorized Resource, `409` Duplicate Email, `413` Payload Too Large, `429` Rate Limit Exceeded, `500` Internal Server Error.

---

## 1. Health Check

### `GET /api/health`
- **Auth:** Public
- **Purpose:** Verify API availability and MongoDB Atlas connection status.

**Response (`200 OK`):**
```json
{
  "success": true,
  "service": "CloudDesk API",
  "database": "connected",
  "timestamp": "2026-12-13T09:00:00.000Z"
}
```

---

## 2. Authentication (`/api/auth`)

> `POST /api/auth/register` and `POST /api/auth/login` are rate-limited to **20 requests per 15 minutes per IP** (`429` when exceeded).

### `POST /api/auth/register`
- **Auth:** Public (Rate-Limited)
- **Validation:** `name` (string, 2–80 chars), `email` (valid email string), `password` (string, 8–128 chars).

**Request Body:**
```json
{
  "name": "Alex O'Connor",
  "email": "alex@cloudesk.dev",
  "password": "SecurePassword123!"
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "token": "<jwt-token>",
  "user": {
    "id": "675a1f2b3c4d5e6f7a8b9c0d",
    "name": "Alex O'Connor",
    "email": "alex@cloudesk.dev",
    "createdAt": "2026-12-13T09:00:00.000Z",
    "updatedAt": "2026-12-13T09:00:00.000Z"
  }
}
```
- Returns `409 Conflict` if the email is already registered.

---

### `POST /api/auth/login`
- **Auth:** Public (Rate-Limited)
- **Validation:** `email` (valid email string), `password` (non-empty string, max 128 chars).

**Request Body:**
```json
{
  "email": "alex@cloudesk.dev",
  "password": "SecurePassword123!"
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "token": "<jwt-token>",
  "user": {
    "id": "675a1f2b3c4d5e6f7a8b9c0d",
    "name": "Alex O'Connor",
    "email": "alex@cloudesk.dev",
    "createdAt": "2026-12-13T09:00:00.000Z",
    "updatedAt": "2026-12-13T09:00:00.000Z"
  }
}
```
- Returns `401 Unauthorized` with `{ "success": false, "message": "Invalid email or password." }` for invalid credentials.

---

### `GET /api/auth/me`
- **Auth:** Protected (`Authorization: Bearer <token>`)
- **Purpose:** Return the currently authenticated user's safe profile.

**Response (`200 OK`):**
```json
{
  "success": true,
  "user": {
    "id": "675a1f2b3c4d5e6f7a8b9c0d",
    "name": "Alex O'Connor",
    "email": "alex@cloudesk.dev",
    "createdAt": "2026-12-13T09:00:00.000Z",
    "updatedAt": "2026-12-13T09:00:00.000Z"
  }
}
```

---

## 3. Incidents (`/api/incidents`)

> All `/api/incidents` routes require `Authorization: Bearer <token>` and are strictly scoped to `req.user._id`.

### `GET /api/incidents/stats`
- **Auth:** Protected
- **Purpose:** Return user-scoped incident statistics aggregated in MongoDB, including zero-count categories.

**Response (`200 OK`):**
```json
{
  "success": true,
  "stats": {
    "total": 3,
    "open": 1,
    "inProgress": 1,
    "resolved": 1,
    "critical": 1,
    "byPriority": {
      "Low": 1,
      "Medium": 0,
      "High": 1,
      "Critical": 1
    },
    "byStatus": {
      "Open": 1,
      "In Progress": 1,
      "Resolved": 1
    }
  }
}
```

---

### `GET /api/incidents`
- **Auth:** Protected
- **Purpose:** List the authenticated user's incidents (newest first) with optional search, filters, and pagination.
- **Query Parameters:**
  - `search` *(optional)* — Case-insensitive search across `title` and `description` (max 100 chars)
  - `priority` *(optional)* — `Low | Medium | High | Critical`
  - `status` *(optional)* — `Open | In Progress | Resolved`
  - `page` *(optional)* — Positive integer (default `1`)
  - `limit` *(optional)* — Integer `1`–`50` (default `10`)

**Example Request:** `GET /api/incidents?search=timeout&priority=Critical&status=Open&page=1&limit=10`

**Response (`200 OK`):**
```json
{
  "success": true,
  "incidents": [
    {
      "_id": "675b2c3d4e5f6a7b8c9d0e1f",
      "title": "Primary DB failover",
      "description": "Cluster write timeout detected in us-east",
      "service": "MongoDB Atlas",
      "priority": "Critical",
      "status": "Open",
      "createdBy": "675a1f2b3c4d5e6f7a8b9c0d",
      "createdAt": "2026-12-13T09:05:00.000Z",
      "updatedAt": "2026-12-13T09:05:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

---

### `POST /api/incidents`
- **Auth:** Protected
- **Validation:** `title` (string, 3–150 chars), `description` (string, 5–2000 chars), `service` (string, 2–80 chars), `priority` (optional enum, default `Medium`), `status` (optional enum, default `Open`). `createdBy` is always derived from `req.user._id`.

**Request Body:**
```json
{
  "title": "Primary DB failover",
  "description": "Cluster write timeout detected in us-east",
  "service": "MongoDB Atlas",
  "priority": "Critical",
  "status": "Open"
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "incident": {
    "_id": "675b2c3d4e5f6a7b8c9d0e1f",
    "title": "Primary DB failover",
    "description": "Cluster write timeout detected in us-east",
    "service": "MongoDB Atlas",
    "priority": "Critical",
    "status": "Open",
    "createdBy": "675a1f2b3c4d5e6f7a8b9c0d",
    "createdAt": "2026-12-13T09:05:00.000Z",
    "updatedAt": "2026-12-13T09:05:00.000Z"
  }
}
```

---

### `GET /api/incidents/:id`
- **Auth:** Protected
- **Validation:** `:id` must be a valid MongoDB ObjectId (`400` otherwise).
- **Response (`200 OK`):** `{ "success": true, "incident": { ... } }`
- Returns `404` if the incident does not exist or belongs to another user.

---

### `PUT /api/incidents/:id`
- **Auth:** Protected
- **Validation:** `:id` must be a valid MongoDB ObjectId. Accepts any subset of `title`, `description`, `service`, `priority`, `status` (at least one field required; `createdBy` cannot be changed).

**Request Body:**
```json
{
  "status": "In Progress",
  "priority": "High"
}
```

**Response (`200 OK`):** `{ "success": true, "incident": { ... } }`

---

### `DELETE /api/incidents/:id`
- **Auth:** Protected
- **Behavior:** Atomically deletes the owned incident and all of its associated comments inside a MongoDB transaction.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Incident deleted successfully.",
  "deletedId": "675b2c3d4e5f6a7b8c9d0e1f"
}
```

---

## 4. Incident Comments (`/api/incidents/:id/comments`)

> All comment endpoints require authentication and verify that incident `:id` belongs to `req.user._id` (`404` otherwise).

### `GET /api/incidents/:id/comments`
- **Auth:** Protected
- **Purpose:** List all comments for an owned incident in chronological order (oldest first). Populates `author.name` only.

**Response (`200 OK`):**
```json
{
  "success": true,
  "comments": [
    {
      "_id": "675c3d4e5f6a7b8c9d0e1f2a",
      "incident": "675b2c3d4e5f6a7b8c9d0e1f",
      "author": {
        "_id": "675a1f2b3c4d5e6f7a8b9c0d",
        "name": "Alex O'Connor"
      },
      "content": "Investigating primary replica logs.",
      "createdAt": "2026-12-13T09:10:00.000Z",
      "updatedAt": "2026-12-13T09:10:00.000Z"
    }
  ]
}
```

---

### `POST /api/incidents/:id/comments`
- **Auth:** Protected
- **Validation:** `content` (non-empty trimmed string, max 1000 chars). `author` is always set from `req.user._id`.

**Request Body:**
```json
{
  "content": "Failover completed cleanly."
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "comment": {
    "_id": "675d4e5f6a7b8c9d0e1f2a3b",
    "incident": "675b2c3d4e5f6a7b8c9d0e1f",
    "author": {
      "_id": "675a1f2b3c4d5e6f7a8b9c0d",
      "name": "Alex O'Connor"
    },
    "content": "Failover completed cleanly.",
    "createdAt": "2026-12-13T09:12:00.000Z",
    "updatedAt": "2026-12-13T09:12:00.000Z"
  }
}
```

---

### `DELETE /api/incidents/:id/comments/:commentId`
- **Auth:** Protected
- **Behavior:** Deletes comment `:commentId` only if incident `:id` belongs to `req.user._id`, the comment belongs to that incident, and `comment.author === req.user._id`. Returns `404` otherwise.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Comment deleted successfully.",
  "deletedId": "675d4e5f6a7b8c9d0e1f2a3b"
}
```
