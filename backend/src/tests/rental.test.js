'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_rental_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_rental_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');

// ─── Valid ObjectId helpers ───────────────────────────────────────────────────

// Pre-defined valid MongoDB ObjectId strings for use in tests
const VALID_IDS = {
  RENTER: '64a1b2c3d4e5f6a7b8c9d0e1',
  OWNER: '64a1b2c3d4e5f6a7b8c9d0e2',
  ITEM: '64a1b2c3d4e5f6a7b8c9d0e3',
  RENTAL: '64a1b2c3d4e5f6a7b8c9d0e4',
  RENTAL_2: '64a1b2c3d4e5f6a7b8c9d0e5',
  NONEXISTENT: '64a1b2c3d4e5f6a7b8c9d0ff',
  THIRD_PARTY: '64a1b2c3d4e5f6a7b8c9d0aa',
  OTHER_RENTER: '64a1b2c3d4e5f6a7b8c9d0bb',
};

let mockOidCounter = 0;
function makeOid() {
  const hex = (++mockOidCounter).toString(16).padStart(24, '0');
  return hex;
}

// ─── In-memory stores ─────────────────────────────────────────────────────────

const mockRentalStore = new Map();

function mockBuildRentalDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    rentalCode: fields.rentalCode || `RG-${Date.now()}`,
    renter: fields.renter || VALID_IDS.RENTER,
    owner: fields.owner || VALID_IDS.OWNER,
    item: fields.item || VALID_IDS.ITEM,
    status: fields.status || 'requested',
    startDate: fields.startDate || new Date(Date.now() + 86400000),
    endDate: fields.endDate || new Date(Date.now() + 2 * 86400000),
    totalDays: fields.totalDays || 1,
    rentalAmountPerDay: fields.rentalAmountPerDay || 100,
    totalRentalAmount: fields.totalRentalAmount || 100,
    depositAmount: fields.depositAmount || 0,
    hasInsurance: fields.hasInsurance || false,
    insuranceAmount: fields.insuranceAmount || 0,
    platformFeeAmount: fields.platformFeeAmount || 10,
    gstAmount: fields.gstAmount || 1.8,
    totalAmountCharged: fields.totalAmountCharged || 111.8,
    ownerPayoutAmount: fields.ownerPayoutAmount || 100,
    escrowPayment: fields.escrowPayment || null,
    pickupLocation: fields.pickupLocation || null,
    pickupVerification: fields.pickupVerification || {},
    returnVerification: fields.returnVerification || {},
    damageDetails: fields.damageDetails || {},
    refundDetails: fields.refundDetails || {},
    renterNotes: fields.renterNotes || '',
    ownerNotes: fields.ownerNotes || '',
    cancellationReason: fields.cancellationReason || '',
    cancelledBy: fields.cancelledBy || null,
    cancelledAt: fields.cancelledAt || null,
    isDisputeActive: fields.isDisputeActive || false,
    windowClosed: fields.windowClosed || false,
    paymentAuthorizedAt: fields.paymentAuthorizedAt || null,
    cancellationWindowExpiresAt: fields.cancellationWindowExpiresAt || null,
    ownerAcceptedAt: fields.ownerAcceptedAt || null,
    ownerRejectedAt: fields.ownerRejectedAt || null,
    escrowPaidAt: fields.escrowPaidAt || null,
    actualPickupDate: fields.actualPickupDate || null,
    itemReturnedAt: fields.itemReturnedAt || null,
    paymentReleasedAt: fields.paymentReleasedAt || null,
    scheduledReturnDate: fields.scheduledReturnDate || null,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
    disputeTicket: fields.disputeTicket || null,
    supportTicketId: fields.supportTicketId || null,
  };

  doc.save = async () => {
    doc.updatedAt = new Date();
    mockRentalStore.set(String(doc._id), doc);
    return doc;
  };

  doc.toObject = () => ({ ...doc });

  return doc;
}

function mockBuildItemDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    owner: fields.owner || VALID_IDS.OWNER,
    title: fields.title || 'Test Camera',
    description: fields.description || 'A nice camera',
    category: fields.category || 'Cameras_Lenses',
    pricePerDay: fields.pricePerDay || 100,
    pricePerWeek: fields.pricePerWeek || null,
    pricePerMonth: fields.pricePerMonth || null,
    depositAmount: fields.depositAmount || 500,
    minimumRentalDays: fields.minimumRentalDays || 1,
    maximumRentalDays: fields.maximumRentalDays || 30,
    isAvailable: fields.isAvailable !== undefined ? fields.isAvailable : true,
    isActive: fields.isActive !== undefined ? fields.isActive : true,
    insuranceAvailable: fields.insuranceAvailable || false,
  };
  return doc;
}

// ─── Mock modules before importing app ───────────────────────────────────────

jest.mock('../models/Rental', () => {
  const MockRental = jest.fn().mockImplementation((fields) => mockBuildRentalDoc(fields));

  MockRental.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  MockRental.findById = jest.fn().mockResolvedValue(null);
  MockRental.findOne = jest.fn().mockResolvedValue(null);
  MockRental.findByIdAndUpdate = jest.fn().mockResolvedValue(null);
  MockRental.countDocuments = jest.fn().mockResolvedValue(0);
  MockRental.RENTAL_STATUS = [
    'requested', 'owner_accepted', 'owner_rejected', 'awaiting_pickup',
    'cancelled', 'cancelled_after_payment', 'item_picked_up', 'rental_active',
    'item_returned', 'payment_released', 'disputed',
  ];

  return MockRental;
});

jest.mock('../models/Item', () => {
  const MockItem = jest.fn().mockImplementation((fields) => mockBuildItemDoc(fields));
  MockItem.findById = jest.fn().mockResolvedValue(null);
  MockItem.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  MockItem.countDocuments = jest.fn().mockResolvedValue(0);
  MockItem.ITEM_CATEGORIES = ['Cars', 'Cameras_Lenses'];
  return MockItem;
});

jest.mock('../models/EscrowPayment', () => {
  const MockEscrow = jest.fn().mockImplementation((fields) => ({
    ...fields,
    _id: `escrow_${Date.now()}`,
    save: jest.fn().mockResolvedValue(true),
  }));
  MockEscrow.findOne = jest.fn().mockResolvedValue(null);
  MockEscrow.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  MockEscrow.countDocuments = jest.fn().mockResolvedValue(0);
  return MockEscrow;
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
      isEmailVerified: true,
    };
    const result = Promise.resolve(user);
    return Object.assign(result, { select: () => result });
  });
  MockUser.findByEmail = jest.fn().mockResolvedValue(null);
  return MockUser;
});

jest.mock('../config/queues', () => ({
  emailQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  smsQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  notificationQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  escrowReleaseQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  invoiceQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  cleanupQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  initializeQueues: jest.fn(),
}));

jest.mock('../config/cloudinary', () => ({
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
}));

const app = require('../app');
const { generateAccessToken } = require('../utils/tokenUtils');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeAuthHeader(userId = 'user_1', role = 'user') {
  return `Bearer ${generateAccessToken(userId, role)}`;
}

const RENTER_ID = VALID_IDS.RENTER;
const OWNER_ID = VALID_IDS.OWNER;
const ITEM_ID = VALID_IDS.ITEM;
const RENTAL_ID = VALID_IDS.RENTAL;
const NONEXISTENT_ID = VALID_IDS.NONEXISTENT;

function resetMocks() {
  const Rental = require('../models/Rental');
  const Item = require('../models/Item');

  Item.findById.mockReturnValue({
    populate: jest.fn().mockResolvedValue(null),
    lean: jest.fn().mockResolvedValue(null),
    select: jest.fn().mockResolvedValue(null),
  });

  const nullChain = {
    populate: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(null),
    select: jest.fn().mockReturnThis(),
  };
  nullChain.populate.mockReturnValue(nullChain);
  Rental.findById.mockReturnValue(nullChain);
  Rental.findOne.mockResolvedValue(null);
  Rental.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  Rental.countDocuments.mockResolvedValue(0);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Rental API', () => {
  beforeEach(() => {
    resetMocks();
    mockRentalStore.clear();
  });

  // ── POST /api/v1/rentals ─────────────────────────────────────────────────

  describe('POST /api/v1/rentals', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).post('/api/v1/rentals').send({});
      expect(res.status).toBe(401);
    });

    it('should return 400 if required fields are missing', async () => {
      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 404 if item not found', async () => {
      const Item = require('../models/Item');
      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          itemId: ITEM_ID,
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        });
      expect(res.status).toBe(404);
    });

    it('should return 400 if renter tries to rent own item', async () => {
      const Item = require('../models/Item');
      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildItemDoc({ _id: ITEM_ID, owner: RENTER_ID })
        ),
      });

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          itemId: ITEM_ID,
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/own item/i);
    });

    it('should return 400 if item is not available', async () => {
      const Item = require('../models/Item');
      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildItemDoc({ _id: ITEM_ID, owner: OWNER_ID, isAvailable: false })
        ),
      });

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          itemId: ITEM_ID,
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        });
      expect(res.status).toBe(400);
    });

    it('should return 400 if renter has an active rental', async () => {
      const Item = require('../models/Item');
      const Rental = require('../models/Rental');

      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildItemDoc({ _id: ITEM_ID, owner: OWNER_ID })
        ),
      });
      Rental.findOne.mockResolvedValue(
        mockBuildRentalDoc({ _id: VALID_IDS.RENTAL_2, renter: RENTER_ID, status: 'rental_active' })
      );

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          itemId: ITEM_ID,
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/active rental/i);
    });

    it('should return 409 when the item has an overlapping active booking', async () => {
      const Item = require('../models/Item');
      const Rental = require('../models/Rental');
      const startDate = new Date(Date.now() + 2 * 86400000);
      const endDate = new Date(Date.now() + 4 * 86400000);

      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockBuildItemDoc({ _id: ITEM_ID, owner: OWNER_ID })),
      });
      Rental.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(
          mockBuildRentalDoc({
            _id: VALID_IDS.RENTAL_2,
            item: ITEM_ID,
            renter: VALID_IDS.OTHER_RENTER,
            status: 'owner_accepted',
            startDate: new Date(Date.now() + 86400000),
            endDate: new Date(Date.now() + 3 * 86400000),
          })
        );

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ itemId: ITEM_ID, startDate: startDate.toISOString(), endDate: endDate.toISOString() });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already booked/i);
      expect(Rental.findOne).toHaveBeenLastCalledWith(
        expect.objectContaining({
          item: ITEM_ID,
          startDate: { $lt: endDate },
          endDate: { $gt: startDate },
        })
      );
    });

    it('should return 400 if start date is in the past', async () => {
      const Item = require('../models/Item');
      const Rental = require('../models/Rental');

      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockBuildItemDoc({ _id: ITEM_ID, owner: OWNER_ID })),
      });
      Rental.findOne.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          itemId: ITEM_ID,
          startDate: new Date(Date.now() - 86400000).toISOString(),
          endDate: new Date(Date.now() + 86400000).toISOString(),
        });
      expect(res.status).toBe(400);
    });

    it('should create rental successfully with correct price breakdown', async () => {
      const Item = require('../models/Item');
      const Rental = require('../models/Rental');

      const mockItem = mockBuildItemDoc({
        _id: ITEM_ID,
        owner: OWNER_ID,
        pricePerDay: 500,
        depositAmount: 1000,
      });
      Item.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockItem),
      });
      Rental.findOne.mockResolvedValue(null);

      const savedRental = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        item: ITEM_ID,
        totalRentalAmount: 500,
        depositAmount: 1000,
        platformFeeAmount: 50,
        gstAmount: 9,
        totalAmountCharged: 1559,
      });

      Rental.mockImplementation(() => savedRental);

      const res = await request(app)
        .post('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          itemId: ITEM_ID,
          startDate: new Date(Date.now() + 86400000).toISOString(),
          endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
          hasInsurance: false,
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.rental).toBeDefined();
    });
  });

  // ── GET /api/v1/rentals ──────────────────────────────────────────────────

  describe('GET /api/v1/rentals', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/rentals');
      expect(res.status).toBe(401);
    });

    it('should return empty list when no rentals', async () => {
      const res = await request(app)
        .get('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.rentals).toEqual([]);
    });

    it('should return paginated rental list', async () => {
      const Rental = require('../models/Rental');
      const mockRentals = [
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID }),
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID }),
      ];

      Rental.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockRentals),
      }));
      Rental.countDocuments.mockResolvedValue(2);

      const res = await request(app)
        .get('/api/v1/rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.rentals).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(2);
    });
  });

  // ── GET /api/v1/rentals/:id ──────────────────────────────────────────────

  describe('GET /api/v1/rentals/:id', () => {
    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      const mockChain = {
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(null),
      };
      Rental.findById.mockReturnValue(mockChain);

      const res = await request(app)
        .get(`/api/v1/rentals/${NONEXISTENT_ID}`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not a party to the rental', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = {
        ...mockBuildRentalDoc({ renter: VALID_IDS.OTHER_RENTER, owner: OWNER_ID }),
        renter: { _id: VALID_IDS.OTHER_RENTER, firstName: 'Other', lastName: 'Renter' },
        owner: { _id: OWNER_ID, firstName: 'Owner', lastName: 'User' },
      };
      const mockChain = {
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(rentalDoc),
      };
      Rental.findById.mockReturnValue(mockChain);

      const res = await request(app)
        .get(`/api/v1/rentals/${RENTAL_ID}`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(403);
    });

    it('should return rental details for a party', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = {
        ...mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID }),
        renter: { _id: RENTER_ID, firstName: 'Renter', lastName: 'User' },
        owner: { _id: OWNER_ID, firstName: 'Owner', lastName: 'User' },
      };
      const mockChain = {
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(rentalDoc),
      };
      Rental.findById.mockReturnValue(mockChain);

      const res = await request(app)
        .get(`/api/v1/rentals/${RENTAL_ID}`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.rental).toBeDefined();
    });
  });

  // ── GET /api/v1/rentals/owner/my-rentals ────────────────────────────────

  describe('GET /api/v1/rentals/owner/my-rentals', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/rentals/owner/my-rentals');
      expect(res.status).toBe(401);
    });

    it('should return owner rentals', async () => {
      const res = await request(app)
        .get('/api/v1/rentals/owner/my-rentals')
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.rentals).toEqual([]);
    });
  });

  // ── GET /api/v1/rentals/renter/my-rentals ───────────────────────────────

  describe('GET /api/v1/rentals/renter/my-rentals', () => {
    it('should return renter rentals', async () => {
      const res = await request(app)
        .get('/api/v1/rentals/renter/my-rentals')
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ── POST /api/v1/rentals/:id/owner-accept ───────────────────────────────

  describe('POST /api/v1/rentals/:id/owner-accept', () => {
    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${NONEXISTENT_ID}/owner-accept`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({});
      expect(res.status).toBe(404);
    });

    it('should return 403 if user is not the owner', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'requested' })
        ),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/owner-accept`)
        .set('Authorization', makeAuthHeader(VALID_IDS.THIRD_PARTY))
        .send({});
      expect(res.status).toBe(403);
    });

    it('should return 400 if rental is not in requested status', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'owner_accepted' })
        ),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/owner-accept`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({});
      expect(res.status).toBe(400);
    });

    it('should accept rental successfully', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'requested',
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/owner-accept`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({ ownerNotes: 'Happy to rent!' });
      expect(res.status).toBe(200);
      expect(res.body.data.rental.status).toBe('owner_accepted');
    });
  });

  // ── POST /api/v1/rentals/:id/owner-reject ───────────────────────────────

  describe('POST /api/v1/rentals/:id/owner-reject', () => {
    it('should reject rental successfully', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'requested',
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/owner-reject`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({ reason: 'Not available' });
      expect(res.status).toBe(200);
      expect(res.body.data.rental.status).toBe('owner_rejected');
    });

    it('should return 403 if not the owner', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'requested' })
        ),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/owner-reject`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(403);
    });
  });

  // ── POST /api/v1/rentals/:id/cancel ─────────────────────────────────────

  describe('POST /api/v1/rentals/:id/cancel', () => {
    it('should cancel a requested rental without payment', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'requested',
        escrowPayment: null,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/cancel`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ reason: 'Changed my mind' });
      expect(res.status).toBe(200);
      expect(res.body.data.rental.status).toBe('cancelled');
    });

    it('should cancel an owner_accepted rental without payment', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'owner_accepted',
        escrowPayment: null,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/cancel`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({});
      expect(res.status).toBe(200);
    });

    it('should return 400 for active rental cancellation', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'rental_active',
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/cancel`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/support ticket/i);
    });

    it('should return 403 if user is not a party', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'requested',
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/cancel`)
        .set('Authorization', makeAuthHeader(VALID_IDS.THIRD_PARTY))
        .send({});
      expect(res.status).toBe(403);
    });
  });

  // ── GET /api/v1/rentals/:id/cancellation-window-status ──────────────────

  describe('GET /api/v1/rentals/:id/cancellation-window-status', () => {
    it('should return window status as closed when no window set', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        lean: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID })
        ),
      });

      const res = await request(app)
        .get(`/api/v1/rentals/${RENTAL_ID}/cancellation-window-status`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.isWindowOpen).toBe(false);
      expect(res.body.data.minutesRemaining).toBe(0);
    });

    it('should return window open when within 15 minutes', async () => {
      const Rental = require('../models/Rental');
      const futureExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min from now
      Rental.findById.mockReturnValue({
        lean: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({
            renter: RENTER_ID,
            owner: OWNER_ID,
            cancellationWindowExpiresAt: futureExpiry,
            windowClosed: false,
          })
        ),
      });

      const res = await request(app)
        .get(`/api/v1/rentals/${RENTAL_ID}/cancellation-window-status`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.isWindowOpen).toBe(true);
      expect(res.body.data.minutesRemaining).toBeGreaterThan(0);
    });
  });

  // ── POST /api/v1/rentals/:id/item-picked-up ─────────────────────────────

  describe('POST /api/v1/rentals/:id/item-picked-up', () => {
    it('should return 403 if not the owner', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/item-picked-up`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(403);
    });

    it('should mark rental as active when owner confirms handover', async () => {
      const Rental = require('../models/Rental');
      const escrowPayment = {
        _id: 'escrow_pickup',
        status: 'authorized',
        totalAmountPaid: 1618,
        razorpayPaymentId: null,
        save: jest.fn().mockResolvedValue(true),
      };
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        escrowPayment,
        pickupVerification: {
          photos: ['https://example.com/pickup.jpg'],
          verifiedByRenter: true,
          verifiedByOwner: false,
        },
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/item-picked-up`)
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.rental.status).toBe('rental_active');
    });

    it('should return 400 if status is not item_picked_up', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'requested' })
        ),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/item-picked-up`)
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(400);
    });
  });

  // ── POST /api/v1/rentals/:id/item-returned ──────────────────────────────

  describe('POST /api/v1/rentals/:id/item-returned', () => {
    it('should mark item as returned', async () => {
      const Rental = require('../models/Rental');
      const { escrowReleaseQueue } = require('../config/queues');
      const escrowPayment = {
        _id: 'escrow_return',
        status: 'captured',
        save: jest.fn().mockResolvedValue(true),
      };
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'rental_active',
        returnVerification: {},
        escrowPayment,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/item-returned`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({ conditionReported: 'same' });
      expect(res.status).toBe(200);
      expect(res.body.data.rental.status).toBe('item_returned');
      expect(escrowReleaseQueue.add).toHaveBeenCalledWith(
        'auto-release',
        { escrowPaymentId: 'escrow_return' },
        expect.objectContaining({ delay: expect.any(Number), jobId: 'escrow-release:escrow_return' })
      );
      expect(escrowPayment.autoReleaseScheduledAt).toBeInstanceOf(Date);
    });

    it('should return 403 if not the owner', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(
          mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'rental_active' })
        ),
      });

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/item-returned`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(403);
    });
  });

  // ── POST /api/v1/rentals/:id/report-damage ──────────────────────────────

  describe('POST /api/v1/rentals/:id/report-damage', () => {
    it('should report damage successfully', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_returned',
        damageDetails: {},
      });
      Rental.findById.mockResolvedValue(rentalDoc);

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/report-damage`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({
          description: 'Screen is cracked',
          estimatedAmount: 3000,
          photos: ['https://example.com/damage.jpg'],
        });
      expect(res.status).toBe(200);
      expect(res.body.data.rental.status).toBe('disputed');
    });

    it('should return 400 if description is missing', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'item_returned' })
      );

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/report-damage`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({ estimatedAmount: 500 });
      expect(res.status).toBe(400);
    });

    it('should return 403 if not the owner', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'item_returned' })
      );

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/report-damage`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ description: 'Damage' });
      expect(res.status).toBe(403);
    });
  });

  // ── POST /api/v1/rentals/:id/upload-pickup-photos ───────────────────────

  describe('POST /api/v1/rentals/:id/upload-pickup-photos', () => {
    it('should upload pickup photos successfully', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'owner_accepted',
        pickupVerification: { photos: [] },
      });
      Rental.findById.mockResolvedValue(rentalDoc);

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/upload-pickup-photos`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ photos: ['https://example.com/pickup1.jpg'] });
      expect(res.status).toBe(200);
    });

    it('should return 400 if no photos provided', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'owner_accepted' })
      );

      const res = await request(app)
        .post(`/api/v1/rentals/${RENTAL_ID}/upload-pickup-photos`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(400);
    });
  });
});

// ─── Pricing Utils Tests ──────────────────────────────────────────────────────

describe('Pricing Utils', () => {
  const {
    calculateRentalAmount,
    calculatePlatformFee,
    calculateInsuranceFee,
    calculateGST,
    calculatePriceBreakdown,
    calculateOwnerPayout,
  } = require('../utils/pricingUtils');

  describe('calculateRentalAmount', () => {
    it('should calculate simple per-day price', () => {
      expect(calculateRentalAmount(500, null, null, 5)).toBe(2500);
    });

    it('should apply weekly rate when available', () => {
      // 2 weeks at pricePerWeek=3000, no remainder
      expect(calculateRentalAmount(500, 3000, null, 14)).toBe(6000);
    });

    it('should cap a partial week at the weekly tier price', () => {
      expect(calculateRentalAmount(500, 2500, null, 6)).toBe(2500);
    });

    it('should select the cheapest mix instead of an expensive configured tier', () => {
      expect(calculateRentalAmount(500, 8000, null, 14)).toBe(7000);
    });

    it('should apply monthly rate for 30+ days', () => {
      expect(calculateRentalAmount(500, null, 10000, 30)).toBe(10000);
    });

    it('should mix monthly and daily rates', () => {
      // 30 days at 10000/month + 5 days at 500/day
      expect(calculateRentalAmount(500, null, 10000, 35)).toBe(12500);
    });

    it('should cap a partial month at the monthly tier price', () => {
      expect(calculateRentalAmount(500, null, 10000, 29)).toBe(10000);
    });
  });

  describe('calculatePlatformFee', () => {
    it('should calculate 10% of rental amount', () => {
      expect(calculatePlatformFee(1000)).toBe(100);
    });

    it('should use custom rate', () => {
      expect(calculatePlatformFee(1000, 0.15)).toBe(150);
    });
  });

  describe('calculateInsuranceFee', () => {
    it('should return 0 if no insurance selected', () => {
      expect(calculateInsuranceFee(1000, false)).toBe(0);
    });

    it('should calculate 15% if insurance selected', () => {
      expect(calculateInsuranceFee(1000, true)).toBe(150);
    });
  });

  describe('calculateGST', () => {
    it('should apply GST only on platform fee + insurance fee', () => {
      const platformFee = 100;
      const insuranceFee = 150;
      // GST = 18% of (100 + 150) = 18% of 250 = 45
      expect(calculateGST(platformFee, insuranceFee)).toBe(45);
    });

    it('should apply GST only on platform fee when no insurance', () => {
      // GST = 18% of 100 = 18
      expect(calculateGST(100, 0)).toBe(18);
    });
  });

  describe('calculatePriceBreakdown', () => {
    it('should compute correct totals without insurance', () => {
      // rentalAmount=1000, deposit=500, no insurance
      // platformFee = 100, insuranceFee = 0, gst = 18% * 100 = 18
      // total = 1000 + 500 + 100 + 0 + 18 = 1618
      const breakdown = calculatePriceBreakdown(1000, 500, false);
      expect(breakdown.platformFee).toBe(100);
      expect(breakdown.insuranceFee).toBe(0);
      expect(breakdown.gst).toBe(18);
      expect(breakdown.totalAmount).toBe(1618);
    });

    it('should compute correct totals with insurance', () => {
      // rentalAmount=1000, deposit=500, with insurance
      // platformFee = 100, insuranceFee = 150, gst = 18% * (100+150) = 45
      // total = 1000 + 500 + 100 + 150 + 45 = 1795
      const breakdown = calculatePriceBreakdown(1000, 500, true);
      expect(breakdown.platformFee).toBe(100);
      expect(breakdown.insuranceFee).toBe(150);
      expect(breakdown.gst).toBe(45);
      expect(breakdown.totalAmount).toBe(1795);
    });

    it('should match example from spec (5 days at ₹500/day, no insurance)', () => {
      // rentalAmount = 500 * 5 = 2500
      // platformFee = 250, insuranceFee = 0, gst = 18% * 250 = 45
      // total = 2500 + 500 + 250 + 0 + 45 = 3295
      const rentalAmount = calculateRentalAmount(500, null, null, 5);
      const breakdown = calculatePriceBreakdown(rentalAmount, 500, false);
      expect(breakdown.rentalAmount).toBe(2500);
      expect(breakdown.platformFee).toBe(250);
      expect(breakdown.insuranceFee).toBe(0);
      expect(breakdown.gst).toBe(45);
      expect(breakdown.totalAmount).toBe(3295);
    });

    it('should match example from spec (5 days at ₹500/day, with insurance)', () => {
      // rentalAmount = 2500
      // platformFee = 250, insuranceFee = 15% * 2500 = 375
      // gst = 18% * (250 + 375) = 18% * 625 = 112.5
      // total = 2500 + 500 + 250 + 375 + 112.5 = 3737.5
      const rentalAmount = calculateRentalAmount(500, null, null, 5);
      const breakdown = calculatePriceBreakdown(rentalAmount, 500, true);
      expect(breakdown.rentalAmount).toBe(2500);
      expect(breakdown.platformFee).toBe(250);
      expect(breakdown.insuranceFee).toBe(375);
      expect(breakdown.gst).toBeCloseTo(112.5, 1);
      expect(breakdown.totalAmount).toBeCloseTo(3737.5, 1);
    });
  });

  describe('calculateOwnerPayout', () => {
    it('should return full rental amount to owner', () => {
      expect(calculateOwnerPayout(2500)).toBe(2500);
    });
  });
});
