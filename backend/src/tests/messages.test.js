'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_message_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_message_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');

// ─── Valid ObjectId helpers ───────────────────────────────────────────────────
const VALID_IDS = {
  RENTER: '64a1b2c3d4e5f6a7b8c9d0e1',
  OWNER: '64a1b2c3d4e5f6a7b8c9d0e2',
  ITEM: '64a1b2c3d4e5f6a7b8c9d0e3',
  RENTAL: '64a1b2c3d4e5f6a7b8c9d0e4',
  MESSAGE: '64a1b2c3d4e5f6a7b8c9d0e5',
  NONEXISTENT: '64a1b2c3d4e5f6a7b8c9d0ff',
  THIRD_PARTY: '64a1b2c3d4e5f6a7b8c9d0aa',
};

// ─── In-memory message store ──────────────────────────────────────────────────
const mockMessageStore = new Map();
let mockMsgCounter = 0;

function makeOid() {
  return (++mockMsgCounter).toString(16).padStart(24, '0');
}

function mockBuildMessageDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    rental: fields.rental || VALID_IDS.RENTAL,
    sender: fields.sender || VALID_IDS.RENTER,
    receiver: fields.receiver || VALID_IDS.OWNER,
    content: fields.content || 'Hello there',
    messageType: fields.messageType || 'text',
    imageUrl: fields.imageUrl || null,
    isRead: fields.isRead !== undefined ? fields.isRead : false,
    readAt: fields.readAt || null,
    isDeleted: fields.isDeleted || false,
    deletedAt: fields.deletedAt || null,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  };

  doc.save = jest.fn().mockImplementation(async () => {
    mockMessageStore.set(String(doc._id), doc);
    return doc;
  });

  doc.deleteOne = jest.fn().mockResolvedValue({ deletedCount: 1 });
  doc.toObject = () => ({ ...doc });

  return doc;
}

// ─── Mock modules ─────────────────────────────────────────────────────────────

jest.mock('../models/Message', () => {
  const MockMessage = jest.fn().mockImplementation((fields) => mockBuildMessageDoc(fields));

  MockMessage.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  MockMessage.findById = jest.fn().mockResolvedValue(null);
  MockMessage.create = jest.fn().mockImplementation(async (fields) => mockBuildMessageDoc(fields));
  MockMessage.countDocuments = jest.fn().mockResolvedValue(0);
  MockMessage.updateMany = jest.fn().mockResolvedValue({ modifiedCount: 0 });

  return MockMessage;
});

jest.mock('../models/Rental', () => {
  const MockRental = jest.fn();
  MockRental.findById = jest.fn().mockResolvedValue(null);
  return MockRental;
});

jest.mock('../models/User', () => {
  const MockUser = jest.fn();
  MockUser.findById = jest.fn((id) => {
    const user = {
      _id: id || 'test_user_id',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      role: 'user',
      isActive: true,
      isBanned: false,
    };
    const result = Promise.resolve(user);
    return Object.assign(result, { select: () => result });
  });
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

function makeAuthHeader(userId = VALID_IDS.RENTER, role = 'user') {
  return `Bearer ${generateAccessToken(userId, role)}`;
}

function mockRental(overrides = {}) {
  return {
    _id: VALID_IDS.RENTAL,
    renter: VALID_IDS.RENTER,
    owner: VALID_IDS.OWNER,
    item: VALID_IDS.ITEM,
    status: 'rental_active',
    ...overrides,
  };
}

function resetMocks() {
  const Message = require('../models/Message');
  const Rental = require('../models/Rental');

  Message.findById.mockResolvedValue(null);
  Message.countDocuments.mockResolvedValue(0);
  Message.updateMany.mockResolvedValue({ modifiedCount: 0 });
  Message.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  Rental.findById.mockResolvedValue(null);
  mockMessageStore.clear();
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Messages API', () => {
  beforeEach(resetMocks);

  // ── GET /api/v1/messages/rental/:rentalId ────────────────────────────────

  describe('GET /api/v1/messages/rental/:rentalId', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`);
      expect(res.status).toBe(401);
    });

    it('should return 400 for invalid rental ID', async () => {
      const res = await request(app)
        .get('/api/v1/messages/rental/invalid-id')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(400);
    });

    it('should return 404 if rental does not exist', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(null);

      const res = await request(app)
        .get(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not a party to the rental', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(mockRental());

      const res = await request(app)
        .get(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.THIRD_PARTY));
      expect(res.status).toBe(403);
    });

    it('should return empty message list for a valid rental', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(mockRental());

      const res = await request(app)
        .get(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.messages).toEqual([]);
    });

    it('should return messages for the rental', async () => {
      const Rental = require('../models/Rental');
      const Message = require('../models/Message');

      Rental.findById.mockResolvedValue(mockRental());

      const mockMessages = [
        mockBuildMessageDoc({ rental: VALID_IDS.RENTAL, sender: VALID_IDS.RENTER }),
        mockBuildMessageDoc({ rental: VALID_IDS.RENTAL, sender: VALID_IDS.OWNER }),
      ];

      Message.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockMessages),
      }));
      Message.countDocuments.mockResolvedValue(2);

      const res = await request(app)
        .get(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(200);
      expect(res.body.data.messages).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(2);
    });
  });

  // ── POST /api/v1/messages/rental/:rentalId ───────────────────────────────

  describe('POST /api/v1/messages/rental/:rentalId', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .send({ content: 'Hello' });
      expect(res.status).toBe(401);
    });

    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(null);

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({ content: 'Hello' });
      expect(res.status).toBe(404);
    });

    it('should return 400 if content is missing', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(mockRental());

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/content/i);
    });

    it('should return 400 if content exceeds 2000 characters', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(mockRental());

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({ content: 'a'.repeat(2001) });
      expect(res.status).toBe(400);
    });

    it('should return 403 if user is not a party', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(mockRental());

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.THIRD_PARTY))
        .send({ content: 'Hello' });
      expect(res.status).toBe(403);
    });

    it('should send message successfully', async () => {
      const Rental = require('../models/Rental');
      const Message = require('../models/Message');

      Rental.findById.mockResolvedValue(mockRental());

      const createdMsg = mockBuildMessageDoc({
        rental: VALID_IDS.RENTAL,
        sender: VALID_IDS.RENTER,
        receiver: VALID_IDS.OWNER,
        content: 'Hello from renter',
      });

      Message.create.mockResolvedValue(createdMsg);
      Message.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue({ ...createdMsg, sender: { _id: VALID_IDS.RENTER, firstName: 'Test' } }),
      });

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({ content: 'Hello from renter' });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toBeDefined();
    });
  });

  // ── POST /api/v1/messages/rental/:rentalId/mark-read ─────────────────────

  describe('POST /api/v1/messages/rental/:rentalId/mark-read', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}/mark-read`);
      expect(res.status).toBe(401);
    });

    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(null);

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}/mark-read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(404);
    });

    it('should mark rental messages as read', async () => {
      const Rental = require('../models/Rental');
      const Message = require('../models/Message');

      Rental.findById.mockResolvedValue(mockRental());
      Message.updateMany.mockResolvedValue({ modifiedCount: 3 });

      const res = await request(app)
        .post(`/api/v1/messages/rental/${VALID_IDS.RENTAL}/mark-read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(200);
      expect(res.body.data.updatedCount).toBe(3);
    });
  });

  // ── POST /api/v1/messages/:id/read ───────────────────────────────────────

  describe('POST /api/v1/messages/:id/read', () => {
    it('should return 404 if message not found', async () => {
      const Message = require('../models/Message');
      Message.findById.mockResolvedValue(null);

      const res = await request(app)
        .post(`/api/v1/messages/${VALID_IDS.MESSAGE}/read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.OWNER));
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not the receiver', async () => {
      const Message = require('../models/Message');
      const msg = mockBuildMessageDoc({
        _id: VALID_IDS.MESSAGE,
        sender: VALID_IDS.RENTER,
        receiver: VALID_IDS.OWNER,
      });
      Message.findById.mockResolvedValue(msg);

      // RENTER tries to mark as read (but RENTER is sender, not receiver)
      const res = await request(app)
        .post(`/api/v1/messages/${VALID_IDS.MESSAGE}/read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(403);
    });

    it('should mark message as read', async () => {
      const Message = require('../models/Message');
      const msg = mockBuildMessageDoc({
        _id: VALID_IDS.MESSAGE,
        sender: VALID_IDS.RENTER,
        receiver: VALID_IDS.OWNER,
        isRead: false,
      });
      Message.findById.mockResolvedValue(msg);

      const res = await request(app)
        .post(`/api/v1/messages/${VALID_IDS.MESSAGE}/read`)
        .set('Authorization', makeAuthHeader(VALID_IDS.OWNER));
      expect(res.status).toBe(200);
      expect(res.body.data.isRead).toBe(true);
    });
  });

  // ── DELETE /api/v1/messages/:id ──────────────────────────────────────────

  describe('DELETE /api/v1/messages/:id', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).delete(`/api/v1/messages/${VALID_IDS.MESSAGE}`);
      expect(res.status).toBe(401);
    });

    it('should return 404 if message not found', async () => {
      const Message = require('../models/Message');
      Message.findById.mockResolvedValue(null);

      const res = await request(app)
        .delete(`/api/v1/messages/${VALID_IDS.MESSAGE}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not the sender', async () => {
      const Message = require('../models/Message');
      const msg = mockBuildMessageDoc({
        _id: VALID_IDS.MESSAGE,
        sender: VALID_IDS.OWNER,
        receiver: VALID_IDS.RENTER,
      });
      Message.findById.mockResolvedValue(msg);

      const res = await request(app)
        .delete(`/api/v1/messages/${VALID_IDS.MESSAGE}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(403);
    });

    it('should soft-delete the message', async () => {
      const Message = require('../models/Message');
      const msg = mockBuildMessageDoc({
        _id: VALID_IDS.MESSAGE,
        sender: VALID_IDS.RENTER,
        receiver: VALID_IDS.OWNER,
        isDeleted: false,
      });
      Message.findById.mockResolvedValue(msg);

      const res = await request(app)
        .delete(`/api/v1/messages/${VALID_IDS.MESSAGE}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(200);
      expect(res.body.data.messageId).toBeDefined();
    });

    it('should return 400 if message already deleted', async () => {
      const Message = require('../models/Message');
      const msg = mockBuildMessageDoc({
        _id: VALID_IDS.MESSAGE,
        sender: VALID_IDS.RENTER,
        receiver: VALID_IDS.OWNER,
        isDeleted: true,
      });
      Message.findById.mockResolvedValue(msg);

      const res = await request(app)
        .delete(`/api/v1/messages/${VALID_IDS.MESSAGE}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER));
      expect(res.status).toBe(400);
    });
  });

  // ── GET /api/v1/messages/search ──────────────────────────────────────────

  describe('GET /api/v1/messages/search', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/messages/search?q=hello');
      expect(res.status).toBe(401);
    });

    it('should return 400 if query is too short', async () => {
      const res = await request(app)
        .get('/api/v1/messages/search?q=a')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(400);
    });

    it('should return search results', async () => {
      const Message = require('../models/Message');
      const matchedMsg = mockBuildMessageDoc({ content: 'Hello there' });

      Message.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([matchedMsg]),
      }));

      const res = await request(app)
        .get('/api/v1/messages/search?q=hello')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.messages).toHaveLength(1);
      expect(res.body.data.query).toBe('hello');
    });
  });
});
