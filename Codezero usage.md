# AI tool usage

## CodeZero-Assisted Activities

To maintain a clear separation of tool usage: **Antigravity** was used for end-to-end feature implementation, security fixes, and test authoring, whereas **CodeZero** was used for selected repository analysis and review. Only activities with actual CodeZero usage are marked as completed below.

### 1. Repository Architecture and Security Review *(Completed)*
- **Role of CodeZero:** Used for read-only repository analysis of CloudDesk's backend/frontend structure and overall security posture.
- **Boundary:** CodeZero was used for analysis and review only; no application code changes are attributed to CodeZero for this activity.

### 2. Investigation of Incident Deletion Atomicity and Orphaned Comments *(Completed)*
- **Role of CodeZero:** Used to analyze the original sequential `deleteIncident` implementation (`Incident.findOneAndDelete` followed by `Comment.deleteMany`) and evaluate the risk of orphaned comments if the second operation failed.
- **Boundary:** CodeZero provided the atomicity investigation; the resulting transactional deletion (`mongoose.startSession()` + `session.withTransaction()`) and rollback test in `server/tests/api.test.js` were applied and verified separately in the repository.

### 3. Review of Authentication, JWT Security and Authorization *(Proposed — Not Yet Independently Verified in CodeZero)*
- **Status:** Not yet performed in CodeZero.
- **Current Verification:** Authentication, `HS256` JWT handling, rate limiting, and per-user ownership checks were implemented with Antigravity and verified through `server/tests/api.test.js`.

### 4. Review of Backend Integration Tests and Test Coverage *(Proposed — Not Yet Independently Verified in CodeZero)*
- **Status:** Not yet performed in CodeZero.
- **Current Verification:** The 21-test backend integration suite (`server/tests/api.test.js`) was authored and executed directly against MongoDB Atlas (`21 / 21` passing).

### 5. Review of API Validation, Error Handling and Production Readiness *(Proposed — Not Yet Independently Verified in CodeZero)*
- **Status:** Not yet performed in CodeZero.
- **Current Verification:** Input validation (`.isString()`, password bounds, ObjectId checks), malformed JSON `400` handling, startup `JWT_SECRET` checks, and graceful shutdown were implemented and verified during Milestone 5.
