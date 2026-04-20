'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_notification_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_notification_tests';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');

// ─── Valid ObjectId helpers ───────────────────────────────────────────────────
const VALID_IDS = {
  USER: '64a1b2c3d4e5f6a7b8c9d0e1',
  OTHER_USER: '64a1b2c3d4e5f6a7b8c9d0e2',
  NOTIFICATION: '64a1b2c3d4e5f6a7b8c9d0e3',
  NONEXISTENT: '64a1b2c3d4e5f6a7b8c9d0ff',
};

// ─── In-memory notification store ────────────────────────────────────────────
let mockNotifCounter = 0;

function makeOid() {
  return (++mockNotifCounter).toString(16).padStart(24, '0');
}

function mockBuildNotificationDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    user: fields.user || VALID_IDS.USER,
    title: fields.title || 'Test Notification',
    body: fields.body || 'Test notification body',
    type: fields.type || 'general',
    isRead: fields.isRead !== undefined ? fields.isRead : false,
    readAt: fields.readAt || null,
    relatedRental: fields.relatedRental || null,
    relatedItem: fields.relatedItem || null,
    relatedTicket: fields.relatedTicket || null,
    channels: fields.channels || { email: false, sms: false, push: false },
    metadata: fields.metadata || null,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  };

  doc.save = jest.fn().mockResolvedValue(doc);
  doc.deleteOne = jest.fn().mockResolvedValue({ deletedCount: 1 });
  doc.toObject = () => ({ ...doc });

  return doc;
}

// ─── Mock modules ─────────────────────────────────────────────────────────────

jest.mock('../models/Notification', () => {
  const MockNotification = jest.fn().mockImplementation((fields) => mockBuildNotificationDoc(fields));

  MockNotification.find = jest.fn(() => ({
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  MockNotification.findById = jest.fn().mockResolvedValue(null);
  MockNotification.create = jest.fn().mockImplementation(async (fields) => mockBuildNotificationDoc(fields));
  MockNotification.countDocuments = jest.fn().mockResolvedValue(0);
  MockNotification.updateMany = jest.fn().mockResolvedValue({ modifiedCount: 0 });

  return MockNotification;
});

jest.mock('../models/User', () => {
  const MockUser = jest.fn();
  const buildUser = (id) => ({
    _id: id || VALID_IDS.USER,
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    role: 'user',
    isActive: true,
    isBanned: false,
    refreshTokens: [],
    fcmDeviceTokens: [],
    save: jest.fn(function saveMock() {
      return Promise.resolve(this);
    }),
  });

  MockUser.findById = jest.fn((id) => {
    if (!globalThis.__rentGearNotifUserStore) {
      globalThis.__rentGearNotifUserStore = new Map();
    }
    const store = globalThis.__rentGearNotifUserStore;
    const key = String(id || VALID_IDS.USER);
    if (!store.has(key)) {
      store.set(key, buildUser(id));
    }
    const user = store.get(key);
    const result = Promise.resolve(user);
    return Object.assign(result, { select: () => result });
  });
  MockUser.updateMany = jest.fn().mockResolvedValue({ modifiedCount: 0 });
  MockUser.updateOne = jest.fn().mockResolvedValue({ modifiedCount: 1 });
  return MockUser;
});

jest.mock('../config/queues', () => ({
  emailQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  smsQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  notificationQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  escrowReleaseQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  invoiceQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  cleanupQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  returnReminderQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  reviewRequestQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  initializeQueues: jest.fn(),
}));

jest.mock('../config/socket', () => ({
  initializeSocket: jest.fn(),
  getIO: jest.fn(() => ({
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
  })),
}));

jest.mock('../config/cloudinary', () => ({
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
}));

const app = require('../app');
const { generateAccessToken } = require('../utils/tokenUtils');

function makeAuthHeader(userId = VALID_IDS.USER, role = 'user') {
  return `Bearer ${generateAccessToken(userId, role)}`;
}

function resetMocks() {
  if (globalThis.__rentGearNotifUserStore) {
    globalThis.__rentGearNotifUserStore.clear();
  }
  const Notification = require('../models/Notification');

  Notification.findById.mockResolvedValue(null);
  Notification.countDocuments.mockResolvedValue(0);
  Notification.updateMany.mockResolvedValue({ modifiedCount: 0 });
  Notification.find.mockImplementation(() => ({
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Notifications API', () => {
  beforeEach(resetMocks);

  // ── GET /api/v1/notifications ────────────────────────────────────────────

  describe('GET /api/v1/notifications', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/notifications');
      expect(res.status).toBe(401);
    });

    it('should return empty notification list', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.notifications).toEqual([]);
      expect(res.body.data.unreadCount).toBe(0);
    });

    it('should return notifications for the user', async () => {
      const Notification = require('../models/Notification');

      const mockNotifs = [
        mockBuildNotificationDoc({ user: VALID_IDS.USER, type: 'rental_request' }),
        mockBuildNotificationDoc({ user: VALID_IDS.USER, type: 'payment_received' }),
      ];

      Notification.find.mockImplementation(() => ({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockNotifs),
      }));
      Notification.countDocuments
        .mockResolvedValueOnce(2)  // total
        .mockResolvedValueOnce(1); // unreadCount

      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.notifications).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(2);
    });

    it('should filter unread-only notifications', async () => {
      const res = await request(app)
        .get('/api/v1/notifications?unreadOnly=true')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
    });
  });

  // ── GET /api/v1/notifications/unread-count ───────────────────────────────

  describe('GET /api/v1/notifications/unread-count', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/notifications/unread-count');
      expect(res.status).toBe(401);
    });

    it('should return unread count', async () => {
      const Notification = require('../models/Notification');
      Notification.countDocuments.mockResolvedValue(5);

      const res = await request(app)
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.unreadCount).toBe(5);
    });
  });

  // ── POST /api/v1/notifications/mark-all-read ─────────────────────────────

  describe('POST /api/v1/notifications/mark-all-read', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).post('/api/v1/notifications/mark-all-read');
      expect(res.status).toBe(401);
    });

    it('should mark all notifications as read', async () => {
      const Notification = require('../models/Notification');
      Notification.updateMany.mockResolvedValue({ modifiedCount: 4 });

      const res = await request(app)
        .post('/api/v1/notifications/mark-all-read')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.updatedCount).toBe(4);
    });
  });

  // ── POST /api/v1/notifications/:id/read ─────────────────────────────────

  describe('POST /api/v1/notifications/:id/read', () => {
    it('should return 400 for invalid notification ID', async () => {
      const res = await request(app)
        .post('/api/v1/notifications/invalid-id/read')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(400);
    });

    it('should return 404 if notification not found', async () => {
      const Notification = require('../models/Notification');
      Notification.findById.mockResolvedValue(null);

      const res = await request(app)
        .post(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}/read`)
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(404);
    });

    it('should return 403 if notification belongs to another user', async () => {
      const Notification = require('../models/Notification');
      const notif = mockBuildNotificationDoc({
        _id: VALID_IDS.NOTIFICATION,
        user: VALID_IDS.OTHER_USER,
      });
      Notification.findById.mockResolvedValue(notif);

      const res = await request(app)
        .post(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}/read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(403);
    });

    it('should mark notification as read', async () => {
      const Notification = require('../models/Notification');
      const notif = mockBuildNotificationDoc({
        _id: VALID_IDS.NOTIFICATION,
        user: VALID_IDS.USER,
        isRead: false,
      });
      Notification.findById.mockResolvedValue(notif);

      const res = await request(app)
        .post(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}/read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(200);
      expect(res.body.data.isRead).toBe(true);
    });

    it('should handle already-read notification gracefully', async () => {
      const Notification = require('../models/Notification');
      const notif = mockBuildNotificationDoc({
        _id: VALID_IDS.NOTIFICATION,
        user: VALID_IDS.USER,
        isRead: true,
        readAt: new Date(),
      });
      Notification.findById.mockResolvedValue(notif);

      const res = await request(app)
        .post(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}/read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(200);
    });
  });

  // ── DELETE /api/v1/notifications/:id ────────────────────────────────────

  describe('DELETE /api/v1/notifications/:id', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).delete(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}`);
      expect(res.status).toBe(401);
    });

    it('should return 404 if notification not found', async () => {
      const Notification = require('../models/Notification');
      Notification.findById.mockResolvedValue(null);

      const res = await request(app)
        .delete(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}`)
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(404);
    });

    it('should return 403 if notification belongs to another user', async () => {
      const Notification = require('../models/Notification');
      const notif = mockBuildNotificationDoc({
        _id: VALID_IDS.NOTIFICATION,
        user: VALID_IDS.OTHER_USER,
      });
      Notification.findById.mockResolvedValue(notif);

      const res = await request(app)
        .delete(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(403);
    });

    it('should delete notification', async () => {
      const Notification = require('../models/Notification');
      const notif = mockBuildNotificationDoc({
        _id: VALID_IDS.NOTIFICATION,
        user: VALID_IDS.USER,
      });
      Notification.findById.mockResolvedValue(notif);

      const res = await request(app)
        .delete(`/api/v1/notifications/${VALID_IDS.NOTIFICATION}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(200);
      expect(res.body.data.notificationId).toBe(VALID_IDS.NOTIFICATION);
    });
  });

  // ── FCM device token ─────────────────────────────────────────────────────

  const fakeFcmToken = `fcm.${'x'.repeat(100)}.test`;

  describe('POST /api/v1/notifications/fcm-token', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).post('/api/v1/notifications/fcm-token').send({ token: fakeFcmToken });
      expect(res.status).toBe(401);
    });

    it('should register FCM token', async () => {
      const res = await request(app)
        .post('/api/v1/notifications/fcm-token')
        .set('Authorization', makeAuthHeader())
        .send({ token: fakeFcmToken, userAgent: 'jest' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const userDoc = globalThis.__rentGearNotifUserStore.get(String(VALID_IDS.USER));
      expect(userDoc.fcmDeviceTokens).toHaveLength(1);
      expect(userDoc.save).toHaveBeenCalled();
    });
  });

  describe('DELETE /api/v1/notifications/fcm-token', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).delete('/api/v1/notifications/fcm-token').send({ token: fakeFcmToken });
      expect(res.status).toBe(401);
    });

    it('should unregister FCM token', async () => {
      const User = require('../models/User');
      const res = await request(app)
        .delete('/api/v1/notifications/fcm-token')
        .set('Authorization', makeAuthHeader())
        .send({ token: fakeFcmToken });
      expect(res.status).toBe(200);
      expect(User.updateOne).toHaveBeenCalled();
    });
  });
});
