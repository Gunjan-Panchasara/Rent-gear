'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_support_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_support_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');

// ─── Valid ObjectId helpers ───────────────────────────────────────────────────

const VALID_IDS = {
  USER: '94a1b2c3d4e5f6a7b8c9d0e1',
  OTHER_USER: '94a1b2c3d4e5f6a7b8c9d0e2',
  ADMIN: '94a1b2c3d4e5f6a7b8c9d0e3',
  RENTAL: '94a1b2c3d4e5f6a7b8c9d0e4',
  TICKET: '94a1b2c3d4e5f6a7b8c9d0e5',
  NONEXISTENT: '94a1b2c3d4e5f6a7b8c9d0ff',
  THIRD_PARTY: '94a1b2c3d4e5f6a7b8c9d0aa',
};

let mockTicketCounter = 0;
function makeOid() {
  return (++mockTicketCounter).toString(16).padStart(24, '0');
}

// ─── In-memory ticket store ───────────────────────────────────────────────────

const mockTicketStore = new Map();

function mockBuildTicketDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    ticketCode: fields.ticketCode || `TKT-${Date.now()}`,
    rental: fields.rental || null,
    raisedBy: fields.raisedBy || VALID_IDS.USER,
    assignedTo: fields.assignedTo || null,
    type: fields.type || 'general',
    status: fields.status || 'open',
    priority: fields.priority || 'medium',
    subject: fields.subject || 'Test subject',
    description: fields.description || 'Test description',
    attachments: fields.attachments || [],
    messages: fields.messages || [],
    resolutionNotes: fields.resolutionNotes || null,
    resolvedAt: fields.resolvedAt || null,
    resolvedBy: fields.resolvedBy || null,
    escrowFrozen: fields.escrowFrozen || false,
    escrowFrozenAt: fields.escrowFrozenAt || null,
    escrowUnfrozenAt: fields.escrowUnfrozenAt || null,
    damageClaimAmount: fields.damageClaimAmount || 0,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  };

  doc.save = jest.fn().mockImplementation(async () => {
    mockTicketStore.set(String(doc._id), doc);
    return doc;
  });
  doc.toObject = () => ({ ...doc });

  return doc;
}

// ─── Mock modules ─────────────────────────────────────────────────────────────

jest.mock('../models/SupportTicket', () => {
  const MockSupportTicket = jest.fn().mockImplementation((fields) => mockBuildTicketDoc(fields));

  MockSupportTicket.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  // Support chained populate + lean used by getTicketById
  const makeChain = (result) => {
    const chain = {};
    chain.populate = jest.fn().mockReturnValue(chain);
    chain.lean = jest.fn().mockResolvedValue(result);
    return chain;
  };
  MockSupportTicket.findById = jest.fn().mockReturnValue(makeChain(null));
  MockSupportTicket._makeChain = makeChain;
  MockSupportTicket.countDocuments = jest.fn().mockResolvedValue(0);

  return MockSupportTicket;
});

jest.mock('../models/Rental', () => {
  const MockRental = jest.fn();
  MockRental.findById = jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
  MockRental.findByIdAndUpdate = jest.fn().mockResolvedValue(null);
  return MockRental;
});

jest.mock('../models/User', () => {
  const MockUser = jest.fn();
  MockUser.findById = jest.fn((id) => {
    const isAdmin = String(id) === VALID_IDS.ADMIN;
    const user = {
      _id: id || 'test_user_id',
      firstName: isAdmin ? 'Admin' : 'Test',
      lastName: 'User',
      email: isAdmin ? 'admin@example.com' : 'test@example.com',
      role: isAdmin ? 'admin' : 'user',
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

function makeAuthHeader(userId = VALID_IDS.USER, role = 'user') {
  return `Bearer ${generateAccessToken(userId, role)}`;
}

function makeAdminHeader() {
  return makeAuthHeader(VALID_IDS.ADMIN, 'admin');
}

function mockRentalForUser(userId = VALID_IDS.USER) {
  return {
    _id: VALID_IDS.RENTAL,
    renter: userId,
    owner: VALID_IDS.OTHER_USER,
    status: 'rental_active',
  };
}

// Create a chainable mock for findById with multiple populate calls
// Supports both direct `await findById()` and `findById().populate().lean()` patterns
function makeTicketChain(result) {
  const chain = {};
  chain.populate = jest.fn().mockReturnValue(chain);
  chain.lean = jest.fn().mockResolvedValue(result);
  // Allow direct `await findById()` to work too
  chain.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return chain;
}

function resetMocks() {
  const SupportTicket = require('../models/SupportTicket');
  const Rental = require('../models/Rental');

  SupportTicket.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  SupportTicket.findById.mockReturnValue(makeTicketChain(null));
  SupportTicket.countDocuments.mockResolvedValue(0);

  Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
  Rental.findByIdAndUpdate.mockResolvedValue(null);
  mockTicketStore.clear();
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Support Tickets API', () => {
  beforeEach(resetMocks);

  // ── POST /api/v1/support ──────────────────────────────────────────────────

  describe('POST /api/v1/support', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).post('/api/v1/support').send({});
      expect(res.status).toBe(401);
    });

    it('should return 400 if required fields are missing', async () => {
      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/type|subject|description/i);
    });

    it('should return 400 for invalid ticket type', async () => {
      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({ type: 'invalid_type', subject: 'Test', description: 'Test description' });
      expect(res.status).toBe(400);
    });

    it('should return 400 for invalid priority', async () => {
      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({
          type: 'general',
          subject: 'Test',
          description: 'Test description',
          priority: 'critical',
        });
      expect(res.status).toBe(400);
    });

    it('should return 400 if rentalId is provided but invalid', async () => {
      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({
          type: 'general',
          subject: 'Test',
          description: 'Test description',
          rentalId: 'invalid-id',
        });
      expect(res.status).toBe(400);
    });

    it('should return 404 if rentalId references non-existent rental', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({
          type: 'general',
          subject: 'Test',
          description: 'Test description',
          rentalId: VALID_IDS.RENTAL,
        });
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not a party to the linked rental', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue({
        _id: VALID_IDS.RENTAL,
        renter: VALID_IDS.OTHER_USER,
        owner: VALID_IDS.ADMIN,
        status: 'rental_active',
      }) });

      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader(VALID_IDS.USER))
        .send({
          type: 'general',
          subject: 'Test',
          description: 'Test description',
          rentalId: VALID_IDS.RENTAL,
        });
      expect(res.status).toBe(403);
    });

    it('should create a general ticket without rental link', async () => {
      const SupportTicket = require('../models/SupportTicket');

      const createdTicket = mockBuildTicketDoc({
        raisedBy: VALID_IDS.USER,
        type: 'general',
        subject: 'I need help',
        description: 'Please help me with my account',
      });
      SupportTicket.mockImplementation(() => createdTicket);

      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({ type: 'general', subject: 'I need help', description: 'Please help me with my account' });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ticket).toBeDefined();
    });

    it('should create a dispute ticket linked to a rental', async () => {
      const Rental = require('../models/Rental');
      const SupportTicket = require('../models/SupportTicket');

      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRentalForUser()) });

      const createdTicket = mockBuildTicketDoc({
        raisedBy: VALID_IDS.USER,
        rental: VALID_IDS.RENTAL,
        type: 'dispute',
        subject: 'Item damaged',
        description: 'The item was returned with damage',
      });
      SupportTicket.mockImplementation(() => createdTicket);

      const res = await request(app)
        .post('/api/v1/support')
        .set('Authorization', makeAuthHeader())
        .send({
          type: 'dispute',
          subject: 'Item damaged',
          description: 'The item was returned with damage',
          rentalId: VALID_IDS.RENTAL,
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(Rental.findByIdAndUpdate).toHaveBeenCalled();
    });
  });

  // ── GET /api/v1/support ───────────────────────────────────────────────────

  describe('GET /api/v1/support', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/support');
      expect(res.status).toBe(401);
    });

    it('should return empty list when user has no tickets', async () => {
      const res = await request(app)
        .get('/api/v1/support')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.tickets).toEqual([]);
    });

    it('should return tickets for authenticated user', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const tickets = [
        mockBuildTicketDoc({ raisedBy: VALID_IDS.USER }),
        mockBuildTicketDoc({ raisedBy: VALID_IDS.USER }),
      ];
      SupportTicket.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(tickets),
      }));
      SupportTicket.countDocuments.mockResolvedValue(2);

      const res = await request(app)
        .get('/api/v1/support')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.tickets).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(2);
    });

    it('should allow admin to see all tickets', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const tickets = [
        mockBuildTicketDoc({ raisedBy: VALID_IDS.USER }),
        mockBuildTicketDoc({ raisedBy: VALID_IDS.OTHER_USER }),
      ];
      SupportTicket.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(tickets),
      }));
      SupportTicket.countDocuments.mockResolvedValue(2);

      const res = await request(app)
        .get('/api/v1/support')
        .set('Authorization', makeAdminHeader());
      expect(res.status).toBe(200);
      expect(res.body.data.tickets).toHaveLength(2);
    });
  });

  // ── GET /api/v1/support/:id ───────────────────────────────────────────────

  describe('GET /api/v1/support/:id', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get(`/api/v1/support/${VALID_IDS.TICKET}`);
      expect(res.status).toBe(401);
    });

    it('should return 400 for invalid ticket ID', async () => {
      const res = await request(app)
        .get('/api/v1/support/invalid-id')
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(400);
    });

    it('should return 404 if ticket not found', async () => {
      const res = await request(app)
        .get(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAuthHeader());
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not the ticket owner', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const populatedTicket = {
        ...mockBuildTicketDoc({ _id: VALID_IDS.TICKET }),
        raisedBy: { _id: VALID_IDS.OTHER_USER, firstName: 'Other', lastName: 'User' },
        messages: [],
      };
      SupportTicket.findById.mockReturnValue(makeTicketChain(populatedTicket));

      const res = await request(app)
        .get(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(403);
    });

    it('should return the ticket for its owner', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const populatedTicket = {
        ...mockBuildTicketDoc({ _id: VALID_IDS.TICKET }),
        raisedBy: { _id: VALID_IDS.USER, firstName: 'Test', lastName: 'User' },
        messages: [{ sender: VALID_IDS.USER, content: 'hello', isInternal: false }],
      };
      SupportTicket.findById.mockReturnValue(makeTicketChain(populatedTicket));

      const res = await request(app)
        .get(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(200);
      expect(res.body.data.ticket).toBeDefined();
    });

    it('should filter out internal messages for non-admin', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const populatedTicket = {
        ...mockBuildTicketDoc({ _id: VALID_IDS.TICKET }),
        raisedBy: { _id: VALID_IDS.USER, firstName: 'Test', lastName: 'User' },
        messages: [
          { sender: VALID_IDS.USER, content: 'public', isInternal: false },
          { sender: VALID_IDS.ADMIN, content: 'internal note', isInternal: true },
        ],
      };
      SupportTicket.findById.mockReturnValue(makeTicketChain(populatedTicket));

      const res = await request(app)
        .get(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER));
      expect(res.status).toBe(200);
      const messages = res.body.data.ticket.messages;
      expect(messages).toHaveLength(1);
      expect(messages[0].content).toBe('public');
    });
  });

  // ── POST /api/v1/support/:id/message ─────────────────────────────────────

  describe('POST /api/v1/support/:id/message', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app)
        .post(`/api/v1/support/${VALID_IDS.TICKET}/message`)
        .send({ content: 'Hello' });
      expect(res.status).toBe(401);
    });

    it('should return 400 if content is missing', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'open',
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .post(`/api/v1/support/${VALID_IDS.TICKET}/message`)
        .set('Authorization', makeAuthHeader())
        .send({});
      expect(res.status).toBe(400);
    });

    it('should return 404 if ticket not found', async () => {
      const res = await request(app)
        .post(`/api/v1/support/${VALID_IDS.TICKET}/message`)
        .set('Authorization', makeAuthHeader())
        .send({ content: 'Hello' });
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not the ticket owner', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.OTHER_USER,
        status: 'open',
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .post(`/api/v1/support/${VALID_IDS.TICKET}/message`)
        .set('Authorization', makeAuthHeader(VALID_IDS.USER))
        .send({ content: 'Hello' });
      expect(res.status).toBe(403);
    });

    it('should return 400 if ticket is already resolved', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'resolved',
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .post(`/api/v1/support/${VALID_IDS.TICKET}/message`)
        .set('Authorization', makeAuthHeader())
        .send({ content: 'Can I reopen?' });
      expect(res.status).toBe(400);
    });

    it('should add a message to the ticket', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'open',
        messages: [],
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .post(`/api/v1/support/${VALID_IDS.TICKET}/message`)
        .set('Authorization', makeAuthHeader())
        .send({ content: 'Please help me.' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.messagesCount).toBe(1);
    });
  });

  // ── PATCH /api/v1/support/:id ─────────────────────────────────────────────

  describe('PATCH /api/v1/support/:id (admin only)', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .send({ status: 'resolved' });
      expect(res.status).toBe(401);
    });

    it('should return 403 if not admin', async () => {
      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'resolved' });
      expect(res.status).toBe(403);
    });

    it('should return 404 if ticket not found', async () => {
      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAdminHeader())
        .send({ status: 'resolved' });
      expect(res.status).toBe(404);
    });

    it('should return 400 for invalid status', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'open',
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAdminHeader())
        .send({ status: 'invalid_status' });
      expect(res.status).toBe(400);
    });

    it('should allow admin to resolve a ticket', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'in_progress',
        escrowFrozen: false,
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAdminHeader())
        .send({ status: 'resolved', resolutionNotes: 'Issue resolved in favor of renter' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should allow admin to assign a ticket', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'open',
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAdminHeader())
        .send({ assignedTo: VALID_IDS.ADMIN });
      expect(res.status).toBe(200);
      expect(ticket.assignedTo).toBe(VALID_IDS.ADMIN);
    });

    it('should unfreeze escrow when resolving a frozen ticket', async () => {
      const SupportTicket = require('../models/SupportTicket');
      const ticket = mockBuildTicketDoc({
        _id: VALID_IDS.TICKET,
        raisedBy: VALID_IDS.USER,
        status: 'in_progress',
        escrowFrozen: true,
        rental: VALID_IDS.RENTAL,
      });
      SupportTicket.findById.mockReturnValue(makeTicketChain(ticket));

      const res = await request(app)
        .patch(`/api/v1/support/${VALID_IDS.TICKET}`)
        .set('Authorization', makeAdminHeader())
        .send({ status: 'resolved', resolutionNotes: 'Resolved' });
      expect(res.status).toBe(200);
      expect(ticket.escrowFrozen).toBe(false);
    });
  });
});
