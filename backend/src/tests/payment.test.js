'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_payment_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_payment_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';

const request = require('supertest');
const crypto = require('crypto');

function signedWebhookRequest(app, payload) {
  const rawBody = JSON.stringify(payload);
  const signature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  return request(app)
    .post('/api/v1/payments/webhook')
    .set('Content-Type', 'application/json')
    .set('X-Razorpay-Signature', signature)
    .send(rawBody);
}

// ─── Valid ObjectId helpers ───────────────────────────────────────────────────

const VALID_IDS = {
  RENTER: '74b1c3d4e5f6a7b8c9d0e1f2',
  OWNER: '74b1c3d4e5f6a7b8c9d0e1f3',
  ITEM: '74b1c3d4e5f6a7b8c9d0e1f4',
  RENTAL: '74b1c3d4e5f6a7b8c9d0e1f5',
  ESCROW: '74b1c3d4e5f6a7b8c9d0e1f6',
  NONEXISTENT: '74b1c3d4e5f6a7b8c9d0ffff',
  THIRD_PARTY: '74b1c3d4e5f6a7b8c9d0aaaa',
};

let oidCounter = 0;
function makeOid() {
  return (++oidCounter).toString(16).padStart(24, '0');
}

const RENTER_ID = VALID_IDS.RENTER;
const OWNER_ID = VALID_IDS.OWNER;
const RENTAL_ID = VALID_IDS.RENTAL;
const NONEXISTENT_ID = VALID_IDS.NONEXISTENT;

function mockBuildEscrowDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    rental: fields.rental || makeOid(),
    renter: fields.renter || RENTER_ID,
    owner: fields.owner || OWNER_ID,
    razorpayOrderId: fields.razorpayOrderId || 'order_test123',
    razorpayPaymentId: fields.razorpayPaymentId || null,
    razorpaySignature: fields.razorpaySignature || null,
    status: fields.status || 'pending',
    totalAmountPaid: fields.totalAmountPaid || 1618,
    rentalAmount: fields.rentalAmount || 1000,
    depositAmount: fields.depositAmount || 500,
    platformFeeAmount: fields.platformFeeAmount || 100,
    insuranceFeeAmount: fields.insuranceFeeAmount || 0,
    gstAmount: fields.gstAmount || 18,
    ownerPayoutAmount: fields.ownerPayoutAmount || 1000,
    currency: 'INR',
    cancellationWindowOpen: fields.cancellationWindowOpen || false,
    cancellationWindowExpiresAt: fields.cancellationWindowExpiresAt || null,
    refundStatus: fields.refundStatus || 'not_applicable',
    refundInitiatedAt: fields.refundInitiatedAt || null,
    refundTransactionId: fields.refundTransactionId || null,
    payoutBreakdown: fields.payoutBreakdown || {},
    authorizedAt: fields.authorizedAt || null,
    capturedAt: fields.capturedAt || null,
    paidAt: fields.paidAt || null,
    releasedAt: fields.releasedAt || null,
    refundedAt: fields.refundedAt || null,
    refundAmount: fields.refundAmount || 0,
    refundReason: fields.refundReason || null,
  };
  doc.save = jest.fn().mockResolvedValue(doc);
  return doc;
}

function mockBuildRentalDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    rentalCode: fields.rentalCode || `RG-${Date.now()}`,
    renter: fields.renter || RENTER_ID,
    owner: fields.owner || OWNER_ID,
    item: fields.item || { _id: VALID_IDS.ITEM, pricePerDay: 1000, depositAmount: 500 },
    status: fields.status || 'owner_accepted',
    totalRentalAmount: fields.totalRentalAmount || 1000,
    depositAmount: fields.depositAmount || 500,
    hasInsurance: fields.hasInsurance || false,
    platformFeeAmount: fields.platformFeeAmount || 100,
    gstAmount: fields.gstAmount || 18,
    totalAmountCharged: fields.totalAmountCharged || 1618,
    ownerPayoutAmount: fields.ownerPayoutAmount || 1000,
    escrowPayment: fields.escrowPayment || null,
    windowClosed: fields.windowClosed || false,
    cancellationWindowExpiresAt: fields.cancellationWindowExpiresAt || null,
    paymentAuthorizedAt: fields.paymentAuthorizedAt || null,
    isDisputeActive: fields.isDisputeActive || false,
    damageDetails: fields.damageDetails || {},
    pickupVerification: fields.pickupVerification || {},
    refundDetails: fields.refundDetails || {},
    actualPickupDate: fields.actualPickupDate || null,
    escrowPaidAt: fields.escrowPaidAt || null,
    paymentReleasedAt: fields.paymentReleasedAt || null,
    itemReturnedAt: fields.itemReturnedAt || null,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  };
  doc.save = jest.fn().mockResolvedValue(doc);
  return doc;
}

// ─── Mock Razorpay ────────────────────────────────────────────────────────────

jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => ({
    orders: {
      create: jest.fn().mockResolvedValue({
        id: 'order_test123',
        amount: 161800,
        currency: 'INR',
        receipt: 'RG-TEST',
        status: 'created',
      }),
    },
    payments: {
      capture: jest.fn().mockResolvedValue({ id: 'pay_test456', status: 'captured' }),
      refund: jest.fn().mockResolvedValue({ id: 'rfnd_test789' }),
    },
  }));
});

// ─── Mock Models ──────────────────────────────────────────────────────────────

jest.mock('../models/Rental', () => {
  const MockRental = jest.fn().mockImplementation((fields) => mockBuildRentalDoc(fields));
  MockRental.findById = jest.fn().mockResolvedValue(null);
  MockRental.findByIdAndUpdate = jest.fn().mockResolvedValue(null);
  MockRental.findOne = jest.fn().mockResolvedValue(null);
  MockRental.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  MockRental.countDocuments = jest.fn().mockResolvedValue(0);
  return MockRental;
});

jest.mock('../models/EscrowPayment', () => {
  const MockEscrow = jest.fn().mockImplementation((fields) => mockBuildEscrowDoc(fields));
  MockEscrow.findById = jest.fn().mockResolvedValue(null);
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

jest.mock('../models/Item', () => {
  const MockItem = jest.fn();
  MockItem.findById = jest.fn().mockResolvedValue(null);
  MockItem.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  MockItem.ITEM_CATEGORIES = ['Cars', 'Cameras_Lenses'];
  return MockItem;
});

jest.mock('../models/User', () => {
  const MockUser = jest.fn();
  MockUser.findById = jest.fn((id) => {
    const role = (typeof id === 'string' && id === VALID_IDS.OWNER) ? 'user' : 'user';
    const user = {
      _id: id || 'test_user_id',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      role,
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

function makeAuthHeader(userId = RENTER_ID, role = 'user') {
  return `Bearer ${generateAccessToken(userId, role)}`;
}

function resetMocks() {
  const Rental = require('../models/Rental');
  const EscrowPayment = require('../models/EscrowPayment');

  Rental.findById.mockResolvedValue(null);
  Rental.findOne.mockResolvedValue(null);
  Rental.findByIdAndUpdate.mockResolvedValue(null);
  Rental.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  Rental.countDocuments.mockResolvedValue(0);

  EscrowPayment.findById.mockResolvedValue(null);
  EscrowPayment.findOne.mockResolvedValue(null);
  EscrowPayment.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));
  EscrowPayment.countDocuments.mockResolvedValue(0);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Payment API', () => {
  beforeEach(() => {
    resetMocks();
  });

  // ── POST /api/v1/payments/create-order ──────────────────────────────────

  describe('POST /api/v1/payments/create-order', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).post('/api/v1/payments/create-order').send({});
      expect(res.status).toBe(401);
    });

    it('should return 400 if rentalId is missing', async () => {
      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(400);
    });

    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ rentalId: NONEXISTENT_ID });
      expect(res.status).toBe(404);
    });

    it('should return 403 if not the renter', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'owner_accepted' });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({ rentalId: RENTAL_ID });
      expect(res.status).toBe(403);
    });

    it('should return 400 if rental is not in valid status for payment', async () => {
      const Rental = require('../models/Rental');
      const rentalDoc = mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID, status: 'requested' });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ rentalId: RENTAL_ID });
      expect(res.status).toBe(400);
    });

    it('should create payment order successfully', async () => {
      const Rental = require('../models/Rental');
      const EscrowPayment = require('../models/EscrowPayment');

      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'owner_accepted',
        totalRentalAmount: 1000,
        depositAmount: 500,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const escrowDoc = mockBuildEscrowDoc({ rental: rentalDoc._id });
      EscrowPayment.mockImplementation(() => escrowDoc);

      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ rentalId: rentalDoc._id });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.orderId).toBe('order_test123');
      expect(res.body.data.priceBreakdown).toBeDefined();
    });
  });

  // ── POST /api/v1/payments/verify-payment ────────────────────────────────

  describe('POST /api/v1/payments/verify-payment', () => {
    it('should return 400 if signature fields are missing', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify-payment')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ razorpayOrderId: 'order_test123' });
      expect(res.status).toBe(400);
    });

    it('should return 400 if signature is invalid', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify-payment')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          razorpayOrderId: 'order_test123',
          razorpayPaymentId: 'pay_456',
          razorpaySignature: 'invalid_signature',
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid signature/i);
    });

    it('should verify payment and open 15-min window', async () => {
      const EscrowPayment = require('../models/EscrowPayment');
      const Rental = require('../models/Rental');

      const orderId = 'order_valid123';
      const paymentId = 'pay_valid456';
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      const validSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const escrowDoc = mockBuildEscrowDoc({ razorpayOrderId: orderId });
      EscrowPayment.findOne.mockResolvedValue(escrowDoc);

      const rentalDoc = mockBuildRentalDoc({
        renter: { _id: RENTER_ID, email: 'renter@test.com' },
        owner: { _id: OWNER_ID, email: 'owner@test.com' },
        item: { _id: VALID_IDS.ITEM, title: 'Test Camera' },
        status: 'owner_accepted',
        pickupVerification: {},
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post('/api/v1/payments/verify-payment')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: validSignature,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.cancellationWindowExpiresAt).toBeDefined();
      expect(res.body.data.paymentWindowMinutes).toBe(15);
    });

    it('should return 404 if escrow payment not found', async () => {
      const EscrowPayment = require('../models/EscrowPayment');
      EscrowPayment.findOne.mockResolvedValue(null);

      const orderId = 'order_notfound';
      const paymentId = 'pay_notfound';
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      const validSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const res = await request(app)
        .post('/api/v1/payments/verify-payment')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: validSignature,
        });
      expect(res.status).toBe(404);
    });
  });

  // ── GET /api/v1/payments/:rentalId ──────────────────────────────────────

  describe('GET /api/v1/payments/:rentalId', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get(`/api/v1/payments/${RENTAL_ID}`);
      expect(res.status).toBe(401);
    });

    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockResolvedValue(null);

      const res = await request(app)
        .get(`/api/v1/payments/${NONEXISTENT_ID}`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(404);
    });

    it('should return payment status when no payment record exists', async () => {
      const Rental = require('../models/Rental');
      const EscrowPayment = require('../models/EscrowPayment');

      Rental.findById.mockResolvedValue(
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID })
      );
      EscrowPayment.findOne.mockReturnValue({
        lean: jest.fn().mockResolvedValue(null),
      });

      const res = await request(app)
        .get(`/api/v1/payments/${RENTAL_ID}`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.payment).toBeNull();
    });

    it('should return payment with window status', async () => {
      const Rental = require('../models/Rental');
      const EscrowPayment = require('../models/EscrowPayment');

      Rental.findById.mockResolvedValue(
        mockBuildRentalDoc({ renter: RENTER_ID, owner: OWNER_ID })
      );

      const futureExpiry = new Date(Date.now() + 10 * 60 * 1000);
      const escrowDoc = mockBuildEscrowDoc({
        cancellationWindowOpen: true,
        cancellationWindowExpiresAt: futureExpiry,
      });
      EscrowPayment.findOne.mockReturnValue({
        lean: jest.fn().mockResolvedValue(escrowDoc),
      });

      const res = await request(app)
        .get(`/api/v1/payments/${RENTAL_ID}`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.payment.isCancellationWindowOpen).toBe(true);
      expect(res.body.data.payment.minutesRemaining).toBeGreaterThan(0);
    });
  });

  // ── POST /api/v1/payments/:rentalId/confirm-payment ─────────────────────

  describe('POST /api/v1/payments/:rentalId/confirm-payment', () => {
    it('should return 403 if not the owner', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ status: 'authorized' });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        escrowPayment: escrowDoc,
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
        .post(`/api/v1/payments/${RENTAL_ID}/confirm-payment`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(403);
    });

    it('should confirm payment and activate rental', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ status: 'authorized', razorpayPaymentId: 'pay_test' });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        escrowPayment: escrowDoc,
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
        .post(`/api/v1/payments/${RENTAL_ID}/confirm-payment`)
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('rental_active');
    });

    it('should return 400 if rental status is wrong', async () => {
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
        .post(`/api/v1/payments/${RENTAL_ID}/confirm-payment`)
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(400);
    });
  });

  // ── POST /api/v1/payments/:rentalId/refund ───────────────────────────────

  describe('POST /api/v1/payments/:rentalId/refund', () => {
    it('should return 400 if window has expired', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ totalAmountPaid: 1618 });
      const pastExpiry = new Date(Date.now() - 60000); // 1 min ago
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        cancellationWindowExpiresAt: pastExpiry,
        windowClosed: false,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/refund`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ reason: 'Changed mind' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/expired/i);
    });

    it('should return 400 if window is already closed', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ totalAmountPaid: 1618 });
      const futureExpiry = new Date(Date.now() + 10 * 60 * 1000);
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        cancellationWindowExpiresAt: futureExpiry,
        windowClosed: true,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/refund`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/closed/i);
    });

    it('should process full refund within 15-min window', async () => {
      const Rental = require('../models/Rental');
      const futureExpiry = new Date(Date.now() + 10 * 60 * 1000);
      const escrowDoc = mockBuildEscrowDoc({
        status: 'authorized',
        razorpayPaymentId: 'pay_test456',
        totalAmountPaid: 1618,
      });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        cancellationWindowExpiresAt: futureExpiry,
        windowClosed: false,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/refund`)
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ reason: 'Item not as described' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('cancelled_after_payment');
      expect(res.body.data.refundAmount).toBe(1618);
    });

    it('should allow owner to cancel within 15-min window too', async () => {
      const Rental = require('../models/Rental');
      const futureExpiry = new Date(Date.now() + 10 * 60 * 1000);
      const escrowDoc = mockBuildEscrowDoc({
        status: 'authorized',
        razorpayPaymentId: 'pay_test',
        totalAmountPaid: 1618,
      });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        cancellationWindowExpiresAt: futureExpiry,
        windowClosed: false,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/refund`)
        .set('Authorization', makeAuthHeader(OWNER_ID))
        .send({ reason: 'Emergency: cannot proceed' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('cancelled_after_payment');
    });

    it('should return 403 if not a party to the rental', async () => {
      const Rental = require('../models/Rental');
      const futureExpiry = new Date(Date.now() + 10 * 60 * 1000);
      const escrowDoc = mockBuildEscrowDoc({ totalAmountPaid: 1618 });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_picked_up',
        cancellationWindowExpiresAt: futureExpiry,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/refund`)
        .set('Authorization', makeAuthHeader(VALID_IDS.THIRD_PARTY))
        .send({});
      expect(res.status).toBe(403);
    });
  });

  // ── POST /api/v1/payments/:rentalId/release-escrow ──────────────────────

  describe('POST /api/v1/payments/:rentalId/release-escrow', () => {
    it('should return 403 if not the owner or admin', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ status: 'captured' });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_returned',
        isDisputeActive: false,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/release-escrow`)
        .set('Authorization', makeAuthHeader(RENTER_ID));
      expect(res.status).toBe(403);
    });

    it('should return 400 if item is not returned yet', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ status: 'captured' });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'rental_active',
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/release-escrow`)
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(400);
    });

    it('should return 400 if dispute is active', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({ status: 'captured' });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_returned',
        isDisputeActive: true,
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/release-escrow`)
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/dispute/i);
    });

    it('should release escrow and distribute funds correctly', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({
        status: 'captured',
        rentalAmount: 1000,
        depositAmount: 500,
        platformFeeAmount: 100,
        gstAmount: 18,
        insuranceFeeAmount: 0,
      });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_returned',
        isDisputeActive: false,
        damageDetails: { estimatedAmount: 0 },
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/release-escrow`)
        .set('Authorization', makeAuthHeader(OWNER_ID));

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('payment_released');
      expect(res.body.data.payoutBreakdown).toBeDefined();
      expect(res.body.data.payoutBreakdown.ownerReceives).toBe(1000);
      expect(res.body.data.payoutBreakdown.renterReceives).toBe(500);
      expect(res.body.data.payoutBreakdown.platformReceives).toBe(118);
    });

    it('should apply insurance compensation when damage exceeds deposit', async () => {
      const Rental = require('../models/Rental');
      const escrowDoc = mockBuildEscrowDoc({
        status: 'captured',
        rentalAmount: 1000,
        depositAmount: 500,
        platformFeeAmount: 100,
        gstAmount: 18,
        insuranceFeeAmount: 150,
      });
      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'item_returned',
        isDisputeActive: false,
        hasInsurance: true,
        damageDetails: { estimatedAmount: 800 },
        escrowPayment: escrowDoc,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const res = await request(app)
        .post(`/api/v1/payments/${RENTAL_ID}/release-escrow`)
        .set('Authorization', makeAuthHeader(OWNER_ID));

      expect(res.status).toBe(200);
      // damage=800, deposit=500 => insuranceCompensation=300
      // ownerReceives = 1000 + 500 + 300 = 1800
      expect(res.body.data.payoutBreakdown.ownerReceives).toBe(1800);
      expect(res.body.data.payoutBreakdown.renterReceives).toBe(0);
      expect(res.body.data.payoutBreakdown.damageCoveredByInsurance).toBe(true);
    });

    it('should return existing order on duplicate createPaymentOrder call', async () => {
      const Rental = require('../models/Rental');
      const EscrowPayment = require('../models/EscrowPayment');

      const rentalDoc = mockBuildRentalDoc({
        renter: RENTER_ID,
        owner: OWNER_ID,
        status: 'owner_accepted',
        totalRentalAmount: 1000,
        depositAmount: 500,
      });
      Rental.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(rentalDoc),
      });

      const existingEscrow = mockBuildEscrowDoc({
        rental: rentalDoc._id,
        status: 'pending',
        razorpayOrderId: 'order_existing123',
      });
      EscrowPayment.findOne.mockResolvedValue(existingEscrow);

      const res = await request(app)
        .post('/api/v1/payments/create-order')
        .set('Authorization', makeAuthHeader(RENTER_ID))
        .send({ rentalId: rentalDoc._id });

      expect(res.status).toBe(200);
      expect(res.body.data.orderId).toBe('order_existing123');
    });
  });

  // ── GET /api/v1/payments/owner/payouts ──────────────────────────────────

  describe('GET /api/v1/payments/owner/payouts', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).get('/api/v1/payments/owner/payouts');
      expect(res.status).toBe(401);
    });

    it('should return empty payouts list', async () => {
      const res = await request(app)
        .get('/api/v1/payments/owner/payouts')
        .set('Authorization', makeAuthHeader(OWNER_ID));
      expect(res.status).toBe(200);
      expect(res.body.data.payments).toEqual([]);
    });
  });

  // ── POST /api/v1/payments/webhook ───────────────────────────────────────

  describe('POST /api/v1/payments/webhook', () => {
    it('should handle payment.captured webhook', async () => {
      const EscrowPayment = require('../models/EscrowPayment');
      const Rental = require('../models/Rental');

      const escrowDoc = mockBuildEscrowDoc({ razorpayOrderId: 'order_webhook123' });
      EscrowPayment.findOne.mockResolvedValue(escrowDoc);
      Rental.findByIdAndUpdate.mockResolvedValue({ _id: 'rental_1', status: 'rental_active' });

      const res = await signedWebhookRequest(app, {
          event: 'payment.captured',
          payload: {
            payment: {
              entity: {
                id: 'pay_webhook456',
                order_id: 'order_webhook123',
                status: 'captured',
              },
            },
          },
        });
      expect(res.status).toBe(200);
    });

    it('should handle unknown event gracefully', async () => {
      const res = await signedWebhookRequest(app, {
          event: 'some.unknown.event',
          payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1' } } },
        });
      expect(res.status).toBe(200);
    });

    it('should handle webhook with no payment entity', async () => {
      const res = await signedWebhookRequest(app, { event: 'payment.captured', payload: {} });
      expect(res.status).toBe(200);
    });

    it('should reject a webhook with an invalid signature', async () => {
      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set('X-Razorpay-Signature', '00')
        .send({ event: 'payment.captured', payload: {} });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid webhook signature/i);
    });

    it('should fail closed when the webhook secret is not configured', async () => {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      delete process.env.RAZORPAY_WEBHOOK_SECRET;
      try {
        const res = await request(app)
          .post('/api/v1/payments/webhook')
          .set('X-Razorpay-Signature', '00')
          .send({ event: 'payment.captured', payload: {} });
        expect(res.status).toBe(500);
      } finally {
        process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;
      }
    });
  });
});
