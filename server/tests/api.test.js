import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import connectDB from '../src/config/db.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Incident from '../src/models/Incident.js';
import Comment from '../src/models/Comment.js';

const runId = Date.now();
const userAEmail = `suite.usera.${runId}@cloudesk.dev`;
const userBEmail = `suite.userb.${runId}@cloudesk.dev`;
const testPassword = 'SecurePassword123!';

let server;
let baseUrl;
let tokenA;
let userAId;
let tokenB;
let userBId;
const createdUserIds = [];
const createdIncidentIds = [];

const apiRequest = async (method, urlPath, { body, rawBody, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
};

describe('CloudDesk Backend Integration Suite', () => {
  before(async () => {
    await connectDB();

    const topology = mongoose.connection.client?.topology?.description?.type;
    assert.ok(
      ['ReplicaSetWithPrimary', 'Sharded'].includes(topology),
      `MongoDB transactions require a replica set or sharded cluster; connected topology: ${topology ?? 'unknown'}`
    );

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    try {
      if (mongoose.connection.readyState === 1) {
        if (createdIncidentIds.length > 0) {
          await Comment.deleteMany({ incident: { $in: createdIncidentIds } });
        }
        if (createdUserIds.length > 0) {
          await Incident.deleteMany({ createdBy: { $in: createdUserIds } });
          await User.deleteMany({ _id: { $in: createdUserIds } });
        }
        await mongoose.disconnect();
      }
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
    }
  });

  describe('Health Check', () => {
    it('GET /api/health returns 200 and connected database status', async () => {
      const res = await apiRequest('GET', '/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.database, 'connected');
    });
  });

  describe('Validation & Malformed Payloads', () => {
    it('returns 400 for malformed JSON body instead of 500', async () => {
      const res = await apiRequest('POST', '/api/auth/login', {
        rawBody: '{"email": "broken@json"',
      });
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
      assert.match(res.data.message, /Invalid JSON/i);
    });

    it('rejects non-string values in auth payloads with 400', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        body: {
          name: { $ne: '' },
          email: ['array@email.com'],
          password: { $gt: '' },
        },
      });
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });

    it('rejects oversized password (>128 chars) on registration with 400', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        body: {
          name: 'Oversized Password User',
          email: `oversized.${runId}@cloudesk.dev`,
          password: 'A'.repeat(129),
        },
      });
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });
  });

  describe('Authentication & JWT Security', () => {
    it('registers User A preserving apostrophes in name and never exposes password', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        body: {
          name: "Alex O'Connor",
          email: userAEmail,
          password: testPassword,
        },
      });
      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.ok(res.data.token);
      assert.equal(res.data.user.name, "Alex O'Connor");
      assert.equal(res.data.user.email, userAEmail.toLowerCase());
      assert.equal('password' in res.data.user, false);

      // Verify rate limit standard headers are present on auth responses
      assert.ok(res.headers.get('ratelimit-limit') || res.headers.get('ratelimit-policy'));

      tokenA = res.data.token;
      userAId = res.data.user.id;
      createdUserIds.push(userAId);
    });

    it('registers User B for cross-user authorization tests', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        body: {
          name: 'Jordan DevOps',
          email: userBEmail,
          password: testPassword,
        },
      });
      assert.equal(res.status, 201);
      tokenB = res.data.token;
      userBId = res.data.user.id;
      createdUserIds.push(userBId);
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        body: {
          name: 'Duplicate User',
          email: userAEmail,
          password: testPassword,
        },
      });
      assert.equal(res.status, 409);
      assert.equal(res.data.success, false);
    });

    it('logs in with valid credentials and returns JWT + safe user', async () => {
      const res = await apiRequest('POST', '/api/auth/login', {
        body: { email: userAEmail, password: testPassword },
      });
      assert.equal(res.status, 200);
      assert.ok(res.data.token);
      assert.equal('password' in res.data.user, false);
    });

    it('rejects invalid credentials with generic 401 message', async () => {
      const res = await apiRequest('POST', '/api/auth/login', {
        body: { email: userAEmail, password: 'WrongPassword999!' },
      });
      assert.equal(res.status, 401);
      assert.equal(res.data.message, 'Invalid email or password.');
    });

    it('handles missing, invalid, and expired JWTs on GET /api/auth/me', async () => {
      const missing = await apiRequest('GET', '/api/auth/me');
      assert.equal(missing.status, 401);

      const invalid = await apiRequest('GET', '/api/auth/me', { token: 'invalid.token.value' });
      assert.equal(invalid.status, 401);

      const expiredToken = jwt.sign({ id: userAId }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: '-1s',
      });
      const expired = await apiRequest('GET', '/api/auth/me', { token: expiredToken });
      assert.equal(expired.status, 401);
      assert.match(expired.data.message, /expired/i);

      const valid = await apiRequest('GET', '/api/auth/me', { token: tokenA });
      assert.equal(valid.status, 200);
      assert.equal(valid.data.user.email, userAEmail.toLowerCase());
      assert.equal('password' in valid.data.user, false);
    });
  });

  describe('Dashboard Statistics (Zero-State & User-Scoped)', () => {
    it('blocks unauthenticated stats access with 401', async () => {
      const res = await apiRequest('GET', '/api/incidents/stats');
      assert.equal(res.status, 401);
    });

    it('returns all zero-count categories for a user with no incidents', async () => {
      const res = await apiRequest('GET', '/api/incidents/stats', { token: tokenA });
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.stats, {
        total: 0,
        open: 0,
        inProgress: 0,
        resolved: 0,
        critical: 0,
        byPriority: { Low: 0, Medium: 0, High: 0, Critical: 0 },
        byStatus: { Open: 0, 'In Progress': 0, Resolved: 0 },
      });
    });
  });

  describe('Incidents CRUD, Search, Filters, Pagination & Isolation', () => {
    let incA1Id;
    let incA2Id;
    let incA3Id;

    it('rejects unauthenticated incident access with 401', async () => {
      const res = await apiRequest('GET', '/api/incidents');
      assert.equal(res.status, 401);
    });

    it('rejects missing fields and non-string values when creating incidents', async () => {
      const missing = await apiRequest('POST', '/api/incidents', {
        token: tokenA,
        body: { title: 'Only title' },
      });
      assert.equal(missing.status, 400);

      const nonString = await apiRequest('POST', '/api/incidents', {
        token: tokenA,
        body: {
          title: ['Not', 'a', 'string'],
          description: 'Valid description here',
          service: 'API',
        },
      });
      assert.equal(nonString.status, 400);
    });

    it('creates incidents for User A and User B while ignoring spoofed createdBy', async () => {
      const r1 = await apiRequest('POST', '/api/incidents', {
        token: tokenA,
        body: {
          title: 'Primary DB failover',
          description: 'Cluster write timeout detected in us-east',
          service: 'MongoDB Atlas',
          priority: 'Critical',
          status: 'Open',
          createdBy: userBId,
        },
      });
      assert.equal(r1.status, 201);
      assert.equal(r1.data.incident.createdBy, userAId);
      incA1Id = r1.data.incident._id;

      const r2 = await apiRequest('POST', '/api/incidents', {
        token: tokenA,
        body: {
          title: 'Gateway 502 spike',
          description: 'Edge proxy returning intermittent 502 responses',
          service: 'API Gateway',
          priority: 'High',
          status: 'In Progress',
        },
      });
      assert.equal(r2.status, 201);
      incA2Id = r2.data.incident._id;

      const r3 = await apiRequest('POST', '/api/incidents', {
        token: tokenA,
        body: {
          title: 'Billing webhook retry',
          description: 'Stripe webhook delivery retried after deploy',
          service: 'Billing Worker',
          priority: 'Low',
          status: 'Resolved',
        },
      });
      assert.equal(r3.status, 201);
      incA3Id = r3.data.incident._id;

      const rB = await apiRequest('POST', '/api/incidents', {
        token: tokenB,
        body: {
          title: 'User B private outage',
          description: 'Must remain completely isolated from User A',
          service: 'CDN',
          priority: 'Critical',
          status: 'Open',
        },
      });
      assert.equal(rB.status, 201);
      createdIncidentIds.push(incA1Id, incA2Id, incA3Id, rB.data.incident._id);
    });

    it('lists only User A incidents, supports search, filters, and pagination boundaries', async () => {
      const list = await apiRequest('GET', '/api/incidents', { token: tokenA });
      assert.equal(list.status, 200);
      assert.equal(list.data.incidents.length, 3);
      assert.ok(list.data.incidents.every((i) => i.createdBy === userAId));

      // Search across description
      const search = await apiRequest('GET', '/api/incidents?search=Stripe%20webhook', {
        token: tokenA,
      });
      assert.equal(search.status, 200);
      assert.equal(search.data.incidents.length, 1);
      assert.equal(search.data.incidents[0]._id, incA3Id);

      // Filter by priority & status
      const filtered = await apiRequest('GET', '/api/incidents?priority=High&status=In%20Progress', {
        token: tokenA,
      });
      assert.equal(filtered.status, 200);
      assert.equal(filtered.data.incidents.length, 1);
      assert.equal(filtered.data.incidents[0]._id, incA2Id);

      // Pagination boundaries: page 1, page 2, and beyond totalPages
      const page1 = await apiRequest('GET', '/api/incidents?page=1&limit=2', { token: tokenA });
      assert.equal(page1.status, 200);
      assert.equal(page1.data.incidents.length, 2);
      assert.equal(page1.data.pagination.totalPages, 2);
      assert.equal(page1.data.pagination.hasNextPage, true);
      assert.equal(page1.data.pagination.hasPrevPage, false);

      const pageBeyond = await apiRequest('GET', '/api/incidents?page=99&limit=2', {
        token: tokenA,
      });
      assert.equal(pageBeyond.status, 200);
      assert.equal(pageBeyond.data.incidents.length, 0);
      assert.equal(pageBeyond.data.pagination.hasNextPage, false);

      // Out-of-bounds pagination parameters rejected
      const badLimit = await apiRequest('GET', '/api/incidents?limit=100', { token: tokenA });
      assert.equal(badLimit.status, 400);
    });

    it('enforces ObjectId validation, update immutability, and cross-user isolation', async () => {
      const badId = await apiRequest('GET', '/api/incidents/not-an-object-id', { token: tokenA });
      assert.equal(badId.status, 400);

      // Owner update ignores createdBy
      const updated = await apiRequest('PUT', `/api/incidents/${incA1Id}`, {
        token: tokenA,
        body: { status: 'In Progress', createdBy: userBId },
      });
      assert.equal(updated.status, 200);
      assert.equal(updated.data.incident.status, 'In Progress');
      assert.equal(updated.data.incident.createdBy, userAId);

      // Cross-user GET, PUT, DELETE blocked with 404
      const crossGet = await apiRequest('GET', `/api/incidents/${incA1Id}`, { token: tokenB });
      const crossPut = await apiRequest('PUT', `/api/incidents/${incA1Id}`, {
        token: tokenB,
        body: { status: 'Resolved' },
      });
      const crossDel = await apiRequest('DELETE', `/api/incidents/${incA1Id}`, { token: tokenB });
      assert.equal(crossGet.status, 404);
      assert.equal(crossPut.status, 404);
      assert.equal(crossDel.status, 404);
    });

    it('calculates user-scoped stats accurately excluding User B', async () => {
      const stats = await apiRequest('GET', '/api/incidents/stats', { token: tokenA });
      assert.equal(stats.status, 200);
      assert.deepEqual(stats.data.stats, {
        total: 3,
        open: 0,
        inProgress: 2,
        resolved: 1,
        critical: 1,
        byPriority: { Low: 1, Medium: 0, High: 1, Critical: 1 },
        byStatus: { Open: 0, 'In Progress': 2, Resolved: 1 },
      });
    });

    it('supports comments CRUD, author-only deletion, cross-user blocks, and cascade delete', async () => {
      // Empty & oversized rejected
      const empty = await apiRequest('POST', `/api/incidents/${incA1Id}/comments`, {
        token: tokenA,
        body: { content: '   ' },
      });
      assert.equal(empty.status, 400);

      const oversized = await apiRequest('POST', `/api/incidents/${incA1Id}/comments`, {
        token: tokenA,
        body: { content: 'x'.repeat(1001) },
      });
      assert.equal(oversized.status, 400);

      // Create two comments chronologically
      const c1 = await apiRequest('POST', `/api/incidents/${incA1Id}/comments`, {
        token: tokenA,
        body: { content: 'First triage update.', author: userBId },
      });
      assert.equal(c1.status, 201);
      assert.equal(c1.data.comment.author._id, userAId);
      assert.equal(c1.data.comment.author.name, "Alex O'Connor");
      assert.equal('email' in c1.data.comment.author, false);
      assert.equal('password' in c1.data.comment.author, false);

      const c2 = await apiRequest('POST', `/api/incidents/${incA1Id}/comments`, {
        token: tokenA,
        body: { content: 'Second triage update.' },
      });
      assert.equal(c2.status, 201);

      // Chronological list
      const listC = await apiRequest('GET', `/api/incidents/${incA1Id}/comments`, { token: tokenA });
      assert.equal(listC.status, 200);
      assert.equal(listC.data.comments.length, 2);
      assert.equal(listC.data.comments[0]._id, c1.data.comment._id);
      assert.equal(listC.data.comments[1]._id, c2.data.comment._id);

      // Cross-user comment access blocked
      const crossC = await apiRequest('GET', `/api/incidents/${incA1Id}/comments`, {
        token: tokenB,
      });
      assert.equal(crossC.status, 404);

      // Non-author cannot delete another author's comment even on own incident
      const foreignComment = await Comment.create({
        incident: incA1Id,
        author: userBId,
        content: 'Foreign author comment',
      });
      const nonAuthorDel = await apiRequest(
        'DELETE',
        `/api/incidents/${incA1Id}/comments/${foreignComment._id}`,
        { token: tokenA }
      );
      assert.equal(nonAuthorDel.status, 404);

      // Author deletes own comment
      const ownDel = await apiRequest(
        'DELETE',
        `/api/incidents/${incA1Id}/comments/${c1.data.comment._id}`,
        { token: tokenA }
      );
      assert.equal(ownDel.status, 200);

      // Deleting incident cascade-deletes all remaining comments
      const delInc = await apiRequest('DELETE', `/api/incidents/${incA1Id}`, { token: tokenA });
      assert.equal(delInc.status, 200);

      const remainingComments = await Comment.countDocuments({ incident: incA1Id });
      assert.equal(remainingComments, 0);
      assert.equal(await Incident.findById(incA1Id), null);
    });

    it('keeps the incident and comments when transactional comment cleanup fails', async () => {
      const created = await apiRequest('POST', '/api/incidents', {
        token: tokenA,
        body: {
          title: 'Rollback verification incident',
          description: 'Incident retained when comment cleanup fails',
          service: 'Test service',
          priority: 'Medium',
          status: 'Open',
        },
      });
      assert.equal(created.status, 201);

      const incidentId = created.data.incident._id;
      createdIncidentIds.push(incidentId);

      const createdComment = await apiRequest('POST', `/api/incidents/${incidentId}/comments`, {
        token: tokenA,
        body: { content: 'This comment should survive the aborted transaction.' },
      });
      assert.equal(createdComment.status, 201);

      const originalDeleteMany = Comment.deleteMany;
      Comment.deleteMany = function failCommentCleanup() {
        throw new Error('Injected test-only comment cleanup failure.');
      };

      try {
        const response = await apiRequest('DELETE', `/api/incidents/${incidentId}`, {
          token: tokenA,
        });

        assert.equal(response.status, 500);
        assert.ok(await Incident.findById(incidentId));
        assert.equal(await Comment.countDocuments({ incident: incidentId }), 1);
      } finally {
        Comment.deleteMany = originalDeleteMany;
      }
    });
  });

  describe('Auth Rate Limiting', () => {
    it('enforces 429 Too Many Requests after exceeding auth rate limit window', async () => {
      let lastRes;
      for (let i = 0; i < 25; i += 1) {
        lastRes = await apiRequest('POST', '/api/auth/login', {
          body: { email: userAEmail, password: 'WrongPassword!' },
        });
        if (lastRes.status === 429) {
          break;
        }
      }

      assert.equal(lastRes.status, 429);
      assert.equal(lastRes.data.success, false);
      assert.match(lastRes.data.message, /Too many authentication attempts/i);
    });
  });
});
