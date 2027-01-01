'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_review_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_review_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');

// ─── Valid ObjectId helpers ───────────────────────────────────────────────────

const VALID_IDS = {
  RENTER: '84a1b2c3d4e5f6a7b8c9d0e1',
  OWNER: '84a1b2c3d4e5f6a7b8c9d0e2',
  ITEM: '84a1b2c3d4e5f6a7b8c9d0e3',
  RENTAL: '84a1b2c3d4e5f6a7b8c9d0e4',
  REVIEW: '84a1b2c3d4e5f6a7b8c9d0e5',
  NONEXISTENT: '84a1b2c3d4e5f6a7b8c9d0ff',
  THIRD_PARTY: '84a1b2c3d4e5f6a7b8c9d0aa',
};

let mockReviewCounter = 0;
function makeOid() {
  return (++mockReviewCounter).toString(16).padStart(24, '0');
}

// ─── In-memory review store ───────────────────────────────────────────────────

function mockBuildReviewDoc(fields) {
  const doc = {
    _id: fields._id || makeOid(),
    rental: fields.rental || VALID_IDS.RENTAL,
    reviewer: fields.reviewer || VALID_IDS.RENTER,
    reviewedUser: fields.reviewedUser || null,
    reviewedItem: fields.reviewedItem || null,
    reviewType: fields.reviewType || 'renter_review_of_owner',
    rating: fields.rating !== undefined ? fields.rating : 4,
    comment: fields.comment || 'Good experience',
    isVisible: fields.isVisible !== undefined ? fields.isVisible : true,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  };

  doc.save = jest.fn().mockResolvedValue(doc);
  doc.toObject = () => ({ ...doc });

  return doc;
}

// ─── Mock modules ─────────────────────────────────────────────────────────────

jest.mock('../models/Review', () => {
  const MockReview = jest.fn().mockImplementation((fields) => mockBuildReviewDoc(fields));

  MockReview.find = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  MockReview.findById = jest.fn(() => ({
    populate: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(null),
  }));

  MockReview.countDocuments = jest.fn().mockResolvedValue(0);
  MockReview.exists = jest.fn().mockResolvedValue(null);

  return MockReview;
});

jest.mock('../models/Rental', () => {
  const MockRental = jest.fn();
  MockRental.findById = jest.fn().mockReturnValue({
    lean: jest.fn().mockResolvedValue(null),
  });
  return MockRental;
});

jest.mock('../models/Item', () => {
  const ITEM_CATEGORIES = [
    'Cars', 'Bikes', 'Motorcycles_Scooters', 'Spare_Parts', 'Bicycles',
    'For_Rent_Houses_Apartments', 'For_Sale_Houses_Apartments', 'Lands_Plots', 'PG_Guest_Houses',
    'TVs_Video_Audio', 'Kitchen_Appliances', 'Computers_Laptops', 'Cameras_Lenses',
    'Games_Entertainment', 'Fridges', 'Computer_Accessories', 'ACs', 'Washing_Machines',
    'Mobile_Phones', 'Mobile_Accessories', 'Tablets',
    'Commercial_Vehicles', 'Commercial_Spare_Parts',
    'Sofa_Dining', 'Beds_Wardrobes', 'Home_Decor_Garden', 'Kids_Furniture', 'Other_Household_Items',
    'Men_Fashion', 'Women_Fashion', 'Kids_Fashion',
    'Books', 'Gym_Fitness', 'Musical_Instruments', 'Sports_Equipment', 'Other_Hobbies',
  ];
  const MockItem = jest.fn();
  MockItem.findByIdAndUpdate = jest.fn().mockResolvedValue(null);
  MockItem.ITEM_CATEGORIES = ITEM_CATEGORIES;
  return Object.assign(MockItem, { ITEM_CATEGORIES });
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
  MockUser.findByIdAndUpdate = jest.fn().mockResolvedValue(null);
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
    item: { _id: VALID_IDS.ITEM, owner: VALID_IDS.OWNER },
    status: 'payment_released',
    ...overrides,
  };
}

function resetMocks() {
  const Review = require('../models/Review');
  const Rental = require('../models/Rental');

  Review.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  Review.findById.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(null),
  }));
  Review.exists.mockResolvedValue(null);

  Review.countDocuments.mockResolvedValue(0);

  Rental.findById.mockReturnValue({
    lean: jest.fn().mockResolvedValue(null),
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Reviews API', () => {
  beforeEach(resetMocks);

  // ── GET /api/v1/reviews ───────────────────────────────────────────────────

  describe('GET /api/v1/reviews', () => {
    it('should return 200 with empty list when no reviews exist', async () => {
      const res = await request(app).get('/api/v1/reviews');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reviews).toEqual([]);
    });

    it('should return 400 for invalid rentalId filter', async () => {
      const res = await request(app).get('/api/v1/reviews?rentalId=invalid-id');
      expect(res.status).toBe(400);
    });

    it('should return 400 for invalid reviewedUserId filter', async () => {
      const res = await request(app).get('/api/v1/reviews?reviewedUserId=bad');
      expect(res.status).toBe(400);
    });

    it('should return reviews list with pagination', async () => {
      const Review = require('../models/Review');
      const reviews = [
        mockBuildReviewDoc({ rental: VALID_IDS.RENTAL }),
        mockBuildReviewDoc({ rental: VALID_IDS.RENTAL }),
      ];
      Review.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(reviews),
      }));
      Review.countDocuments.mockResolvedValue(2);

      const res = await request(app).get('/api/v1/reviews');
      expect(res.status).toBe(200);
      expect(res.body.data.reviews).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(2);
    });
  });

  // ── GET /api/v1/reviews/:id ───────────────────────────────────────────────

  describe('GET /api/v1/reviews/:id', () => {
    it('should return 400 for invalid ID', async () => {
      const res = await request(app).get('/api/v1/reviews/not-an-id');
      expect(res.status).toBe(400);
    });

    it('should return 404 if review not found', async () => {
      const res = await request(app).get(`/api/v1/reviews/${VALID_IDS.REVIEW}`);
      expect(res.status).toBe(404);
    });

    it('should return 404 for hidden reviews', async () => {
      const Review = require('../models/Review');
      const hiddenReview = mockBuildReviewDoc({ _id: VALID_IDS.REVIEW, isVisible: false });
      Review.findById.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(hiddenReview),
      }));

      const res = await request(app).get(`/api/v1/reviews/${VALID_IDS.REVIEW}`);
      expect(res.status).toBe(404);
    });

    it('should return the review for a valid ID', async () => {
      const Review = require('../models/Review');
      const review = mockBuildReviewDoc({ _id: VALID_IDS.REVIEW });
      Review.findById.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(review),
      }));

      const res = await request(app).get(`/api/v1/reviews/${VALID_IDS.REVIEW}`);
      expect(res.status).toBe(200);
      expect(res.body.data.review).toBeDefined();
    });
  });

  // ── GET /api/v1/reviews/rental/:rentalId ─────────────────────────────────

  describe('GET /api/v1/reviews/rental/:rentalId', () => {
    it('should return 400 for invalid rental ID', async () => {
      const res = await request(app).get('/api/v1/reviews/rental/bad-id');
      expect(res.status).toBe(400);
    });

    it('should return reviews for a rental', async () => {
      const Review = require('../models/Review');
      const reviews = [mockBuildReviewDoc({ rental: VALID_IDS.RENTAL })];
      Review.find.mockImplementation(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(reviews),
      }));

      const res = await request(app).get(`/api/v1/reviews/rental/${VALID_IDS.RENTAL}`);
      expect(res.status).toBe(200);
      expect(res.body.data.reviews).toHaveLength(1);
    });
  });

  // ── POST /api/v1/reviews ──────────────────────────────────────────────────

  describe('POST /api/v1/reviews', () => {
    it('should return 401 if not authenticated', async () => {
      const res = await request(app).post('/api/v1/reviews').send({});
      expect(res.status).toBe(401);
    });

    it('should return 400 if required fields are missing', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader())
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/rentalId|reviewType|rating/i);
    });

    it('should return 400 for invalid rental ID', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader())
        .send({ rentalId: 'bad', reviewType: 'renter_review_of_owner', rating: 4 });
      expect(res.status).toBe(400);
    });

    it('should return 400 for invalid reviewType', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader())
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'invalid_type', rating: 4 });
      expect(res.status).toBe(400);
    });

    it('should return 400 for rating out of range', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader())
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'renter_review_of_owner', rating: 6 });
      expect(res.status).toBe(400);
    });

    it('should return 404 if rental not found', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader())
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'renter_review_of_owner', rating: 4 });
      expect(res.status).toBe(404);
    });

    it('should return 400 if rental is not in a reviewable status', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental({ status: 'rental_active' })) });

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader())
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'renter_review_of_owner', rating: 4 });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/completed/i);
    });

    it('should return 403 if user is not a party to the rental', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.THIRD_PARTY))
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'renter_review_of_owner', rating: 4 });
      expect(res.status).toBe(403);
    });

    it('should return 403 if owner tries to submit renter_review_of_owner', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.OWNER))
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'renter_review_of_owner', rating: 4 });
      expect(res.status).toBe(403);
    });

    it('should return 403 if renter tries to submit owner_review_of_renter', async () => {
      const Rental = require('../models/Rental');
      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({ rentalId: VALID_IDS.RENTAL, reviewType: 'owner_review_of_renter', rating: 4 });
      expect(res.status).toBe(403);
    });

    it('should create a renter_review_of_owner successfully', async () => {
      const Rental = require('../models/Rental');
      const Review = require('../models/Review');

      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const createdReview = mockBuildReviewDoc({
        rental: VALID_IDS.RENTAL,
        reviewer: VALID_IDS.RENTER,
        reviewedUser: VALID_IDS.OWNER,
        reviewType: 'renter_review_of_owner',
        rating: 5,
        comment: 'Excellent owner!',
      });

      // MockReview constructor returns the doc with a save method
      Review.mockImplementation(() => createdReview);

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({
          rentalId: VALID_IDS.RENTAL,
          reviewType: 'renter_review_of_owner',
          rating: 5,
          comment: 'Excellent owner!',
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.review).toBeDefined();
    });

    it('should create an owner_review_of_renter successfully', async () => {
      const Rental = require('../models/Rental');
      const Review = require('../models/Review');

      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const createdReview = mockBuildReviewDoc({
        rental: VALID_IDS.RENTAL,
        reviewer: VALID_IDS.OWNER,
        reviewedUser: VALID_IDS.RENTER,
        reviewType: 'owner_review_of_renter',
        rating: 3,
        comment: 'Average renter',
      });

      Review.mockImplementation(() => createdReview);

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.OWNER))
        .send({
          rentalId: VALID_IDS.RENTAL,
          reviewType: 'owner_review_of_renter',
          rating: 3,
          comment: 'Average renter',
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should create a renter_review_of_item successfully', async () => {
      const Rental = require('../models/Rental');
      const Review = require('../models/Review');

      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const createdReview = mockBuildReviewDoc({
        rental: VALID_IDS.RENTAL,
        reviewer: VALID_IDS.RENTER,
        reviewedItem: VALID_IDS.ITEM,
        reviewType: 'renter_review_of_item',
        rating: 4,
        comment: 'Good item',
      });

      Review.mockImplementation(() => createdReview);

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({
          rentalId: VALID_IDS.RENTAL,
          reviewType: 'renter_review_of_item',
          rating: 4,
          comment: 'Good item',
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should return 409 if duplicate review is submitted', async () => {
      const Rental = require('../models/Rental');
      const Review = require('../models/Review');

      Rental.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockRental()) });

      const dupDoc = mockBuildReviewDoc({ rental: VALID_IDS.RENTAL });
      dupDoc.save = jest.fn().mockRejectedValue({ code: 11000 });
      Review.mockImplementation(() => dupDoc);

      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', makeAuthHeader(VALID_IDS.RENTER))
        .send({
          rentalId: VALID_IDS.RENTAL,
          reviewType: 'renter_review_of_owner',
          rating: 4,
        });
      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already submitted/i);
    });
  });
});
