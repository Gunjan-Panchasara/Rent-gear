'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_item_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_item_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');

// ─── In-memory item store (replaces MongoDB for unit tests) ───────────────────

const mockItemStore = new Map();
let mockItemIdCounter = 0;

function makeItemId() {
  return `item_mockid${++mockItemIdCounter}`;
}

function makeUserId() {
  return `user_mockid_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function mockBuildItemDoc(fields) {
  const doc = {
    _id: fields._id || makeItemId(),
    owner: fields.owner,
    title: fields.title || '',
    description: fields.description || '',
    category: fields.category || 'Cars',
    images: fields.images || [],
    condition: fields.condition || 'good',
    pricePerDay: fields.pricePerDay || 100,
    pricePerWeek: fields.pricePerWeek,
    pricePerMonth: fields.pricePerMonth,
    depositAmount: fields.depositAmount || 0,
    minimumRentalDays: fields.minimumRentalDays || 1,
    maximumRentalDays: fields.maximumRentalDays || 365,
    location: fields.location || {},
    isAvailable: fields.isAvailable !== undefined ? fields.isAvailable : true,
    isActive: fields.isActive !== undefined ? fields.isActive : true,
    averageRating: fields.averageRating || 0,
    totalReviews: fields.totalReviews || 0,
    totalRentals: fields.totalRentals || 0,
    viewCount: fields.viewCount || 0,
    wishlistCount: fields.wishlistCount || 0,
    tags: fields.tags || [],
    specifications: fields.specifications || {},
    insuranceAvailable: fields.insuranceAvailable || false,
    insurancePricePerDay: fields.insurancePricePerDay || 0,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  };

  doc.save = async () => {
    doc.updatedAt = new Date();
    mockItemStore.set(String(doc._id), doc);
    return doc;
  };

  doc.toObject = () => ({ ...doc });

  return doc;
}

// ─── Mock modules before importing app ───────────────────────────────────────

jest.mock('../models/Item', () => {
  const MockItem = jest.fn().mockImplementation((fields) => {
    return mockBuildItemDoc(fields);
  });

  MockItem.find = jest.fn(() => {
    const chainable = {
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    };
    return chainable;
  });

  MockItem.findById = jest.fn(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { populate: () => result, lean: () => result });
  });

  MockItem.findOne = jest.fn(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { populate: () => result, lean: () => result });
  });

  MockItem.findByIdAndUpdate = jest.fn(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { exec: () => Promise.resolve(null) });
  });

  MockItem.countDocuments = jest.fn().mockResolvedValue(0);

  MockItem.aggregate = jest.fn().mockResolvedValue([]);

  MockItem.ITEM_CATEGORIES = [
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

  return MockItem;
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

// Mock Cloudinary so no actual uploads happen
jest.mock('../config/cloudinary', () => ({
  uploader: {
    upload_stream: jest.fn((options, callback) => {
      callback(null, { secure_url: 'https://res.cloudinary.com/test/image.jpg', public_id: 'rent-gear/items/test' });
      return { end: jest.fn() };
    }),
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
}));

const app = require('../app');
const { generateAccessToken } = require('../utils/tokenUtils');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeAuthToken(userId = 'test_owner_id', role = 'user') {
  return generateAccessToken(userId, role);
}

const validItemPayload = {
  title: 'Professional DSLR Camera',
  description: 'Canon EOS 5D Mark IV with kit lens, excellent condition, perfect for photography events.',
  category: 'Cameras_Lenses',
  condition: 'like_new',
  pricePerDay: 800,
  pricePerWeek: 4500,
  depositAmount: 5000,
  minimumRentalDays: 1,
  maximumRentalDays: 30,
  insuranceAvailable: true,
  insurancePricePerDay: 100,
  location: {
    address: '123 MG Road',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560001',
  },
};

function resetItemMocks() {
  const Item = require('../models/Item');

  Item.find.mockImplementation(() => ({
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  }));

  Item.findById.mockImplementation(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { populate: () => result, lean: () => result });
  });

  Item.findOne.mockImplementation(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { populate: () => result, lean: () => result });
  });

  Item.findByIdAndUpdate.mockImplementation(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { exec: () => Promise.resolve(null) });
  });

  Item.countDocuments.mockResolvedValue(0);
  Item.aggregate.mockResolvedValue([]);
}

beforeEach(() => {
  mockItemStore.clear();
  jest.clearAllMocks();
  resetItemMocks();
});

// ─── GET /api/v1/categories ───────────────────────────────────────────────────

describe('GET /api/v1/categories', () => {
  test('returns all categories', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.categories).toBeDefined();
    expect(Array.isArray(res.body.data.categories)).toBe(true);
    expect(res.body.data.categories.length).toBeGreaterThan(0);
  });

  test('each category has label, value, and icon', async () => {
    const res = await request(app).get('/api/v1/categories');
    const firstCategory = res.body.data.categories[0];
    expect(firstCategory).toHaveProperty('label');
    expect(firstCategory).toHaveProperty('value');
    expect(firstCategory).toHaveProperty('icon');
  });

  test('returns allValues array with flat category list', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.body.data.allValues).toBeDefined();
    expect(Array.isArray(res.body.data.allValues)).toBe(true);
    expect(res.body.data.allValues).toContain('Cars');
    expect(res.body.data.allValues).toContain('Cameras_Lenses');
  });

  test('response has correct shape', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.body).toHaveProperty('success');
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('data');
  });
});

// ─── GET /api/v1/items (list items) ──────────────────────────────────────────

describe('GET /api/v1/items', () => {
  test('returns item list with pagination meta', async () => {
    const Item = require('../models/Item');
    const mockItems = [
      mockBuildItemDoc({ _id: 'item1', title: 'Camera', owner: 'owner1', category: 'Cameras_Lenses', pricePerDay: 500 }),
    ];

    Item.find.mockImplementation(() => ({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(mockItems),
    }));
    Item.countDocuments.mockResolvedValue(1);

    const res = await request(app).get('/api/v1/items');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.meta).toBeDefined();
    expect(res.body.meta.totalCount).toBe(1);
    expect(res.body.meta.page).toBe(1);
  });

  test('returns empty array when no items', async () => {
    const res = await request(app).get('/api/v1/items');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
  });

  test('accepts pagination params', async () => {
    const res = await request(app).get('/api/v1/items?page=2&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(2);
    expect(res.body.meta.limit).toBe(5);
  });

  test('returns 400 for invalid page param', async () => {
    const res = await request(app).get('/api/v1/items?page=0');
    expect(res.status).toBe(400);
  });

  test('returns 400 for invalid sortBy param', async () => {
    const res = await request(app).get('/api/v1/items?sortBy=invalid_sort');
    expect(res.status).toBe(400);
  });

  test('filters by category', async () => {
    const Item = require('../models/Item');
    Item.countDocuments.mockResolvedValue(0);

    const res = await request(app).get('/api/v1/items?category=Cars');
    expect(res.status).toBe(200);
  });

  test('returns 400 for invalid category', async () => {
    const res = await request(app).get('/api/v1/items?category=FakeCategory');
    expect(res.status).toBe(400);
  });
});

// ─── GET /api/v1/items/:id (get item by ID) ───────────────────────────────────

describe('GET /api/v1/items/:id', () => {
  test('returns 404 when item not found', async () => {
    const res = await request(app).get('/api/v1/items/nonexistent_id');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('returns item when found', async () => {
    const Item = require('../models/Item');
    const mockItem = mockBuildItemDoc({
      _id: 'item_detail_1',
      title: 'Canon Camera',
      owner: 'owner1',
      category: 'Cameras_Lenses',
      pricePerDay: 800,
    });

    Item.findOne.mockImplementation(() => {
      const result = Promise.resolve(mockItem);
      return Object.assign(result, { populate: () => result, lean: () => Promise.resolve(mockItem) });
    });

    Item.findByIdAndUpdate.mockImplementation(() => ({
      exec: jest.fn().mockResolvedValue(null),
    }));

    const res = await request(app).get('/api/v1/items/item_detail_1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.item).toBeDefined();
  });
});

// ─── POST /api/v1/items (create item) ────────────────────────────────────────

describe('POST /api/v1/items', () => {
  test('returns 401 when not authenticated', async () => {
    const res = await request(app).post('/api/v1/items').send(validItemPayload);
    expect(res.status).toBe(401);
  });

  test('creates item with valid data', async () => {
    const Item = require('../models/Item');
    const ownerId = makeUserId();
    const token = makeAuthToken(ownerId);

    Item.mockImplementation((fields) => {
      const doc = mockBuildItemDoc({ ...fields, owner: ownerId });
      doc.save = jest.fn().mockResolvedValue(doc);
      return doc;
    });

    const res = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validItemPayload, location: JSON.stringify(validItemPayload.location) });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.item).toBeDefined();
    expect(res.body.data.item.title).toBe(validItemPayload.title);
  });

  test('returns 400 when title is missing', async () => {
    const token = makeAuthToken();
    const { title, ...rest } = validItemPayload;
    const res = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${token}`)
      .send(rest);
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  test('returns 400 when category is invalid', async () => {
    const token = makeAuthToken();
    const res = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validItemPayload, category: 'InvalidCategory' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when condition is invalid', async () => {
    const token = makeAuthToken();
    const res = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validItemPayload, condition: 'perfect' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when pricePerDay is missing', async () => {
    const token = makeAuthToken();
    const { pricePerDay, ...rest } = validItemPayload;
    const res = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${token}`)
      .send(rest);
    expect(res.status).toBe(400);
  });

  test('returns 400 when pricePerDay is negative', async () => {
    const token = makeAuthToken();
    const res = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validItemPayload, pricePerDay: -100 });
    expect(res.status).toBe(400);
  });
});

// ─── PUT /api/v1/items/:id (update item) ──────────────────────────────────────

describe('PUT /api/v1/items/:id', () => {
  test('returns 401 when not authenticated', async () => {
    const res = await request(app).put('/api/v1/items/some_item_id').send({ title: 'Updated' });
    expect(res.status).toBe(401);
  });

  test('returns 404 when item not found', async () => {
    const token = makeAuthToken();
    const res = await request(app)
      .put('/api/v1/items/nonexistent_id')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Title' });
    expect(res.status).toBe(404);
  });

  test('returns 403 when user is not the owner', async () => {
    const Item = require('../models/Item');
    const ownerId = makeUserId();
    const differentUserId = makeUserId();
    const token = makeAuthToken(differentUserId);

    const mockItem = mockBuildItemDoc({ _id: 'item_update_1', owner: ownerId, title: 'Camera' });
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .put('/api/v1/items/item_update_1')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Hacked Title' });
    expect(res.status).toBe(403);
  });

  test('updates item when user is owner', async () => {
    const Item = require('../models/Item');
    const ownerId = 'test_owner_id'; // matches makeAuthToken default
    const token = makeAuthToken(ownerId);

    const mockItem = mockBuildItemDoc({ _id: 'item_update_2', owner: ownerId, title: 'Old Title', pricePerDay: 500 });
    mockItem.save = jest.fn().mockResolvedValue(mockItem);
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .put('/api/v1/items/item_update_2')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'New Title', pricePerDay: 600 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('returns 400 for invalid condition', async () => {
    const Item = require('../models/Item');
    const ownerId = 'test_owner_id';
    const token = makeAuthToken(ownerId);
    const mockItem = mockBuildItemDoc({ _id: 'item_update_3', owner: ownerId });
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .put('/api/v1/items/item_update_3')
      .set('Authorization', `Bearer ${token}`)
      .send({ condition: 'excellent' });
    expect(res.status).toBe(400);
  });
});

// ─── DELETE /api/v1/items/:id (soft delete item) ──────────────────────────────

describe('DELETE /api/v1/items/:id', () => {
  test('returns 401 when not authenticated', async () => {
    const res = await request(app).delete('/api/v1/items/some_item_id');
    expect(res.status).toBe(401);
  });

  test('returns 404 when item not found', async () => {
    const token = makeAuthToken();
    const res = await request(app)
      .delete('/api/v1/items/nonexistent_id')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  test('returns 403 when user is not the owner', async () => {
    const Item = require('../models/Item');
    const ownerId = makeUserId();
    const differentUserId = makeUserId();
    const token = makeAuthToken(differentUserId);

    const mockItem = mockBuildItemDoc({ _id: 'item_delete_1', owner: ownerId });
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .delete('/api/v1/items/item_delete_1')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test('soft-deletes item when user is owner', async () => {
    const Item = require('../models/Item');
    const ownerId = 'test_owner_id';
    const token = makeAuthToken(ownerId);

    const mockItem = mockBuildItemDoc({ _id: 'item_delete_2', owner: ownerId, isActive: true });
    mockItem.save = jest.fn().mockImplementation(async () => {
      mockItem.isActive = false;
      return mockItem;
    });
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .delete('/api/v1/items/item_delete_2')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockItem.isActive).toBe(false);
  });

  test('admin can delete any item', async () => {
    const Item = require('../models/Item');
    const ownerId = makeUserId();
    const adminId = 'admin_user_id';
    const token = makeAuthToken(adminId, 'admin');

    // Make User.findById return an admin user
    const User = require('../models/User');
    User.findById.mockImplementation((id) => {
      const user = {
        _id: id,
        role: 'admin',
        isActive: true,
        isBanned: false,
      };
      const result = Promise.resolve(user);
      return Object.assign(result, { select: () => result });
    });

    const mockItem = mockBuildItemDoc({ _id: 'item_delete_3', owner: ownerId });
    mockItem.save = jest.fn().mockResolvedValue(mockItem);
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .delete('/api/v1/items/item_delete_3')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});

// ─── GET /api/v1/items/search ─────────────────────────────────────────────────

describe('GET /api/v1/items/search', () => {
  test('returns search results', async () => {
    const Item = require('../models/Item');
    const mockItems = [
      mockBuildItemDoc({ _id: 'search_item_1', title: 'Camera', category: 'Cameras_Lenses', pricePerDay: 500 }),
    ];

    Item.find.mockImplementation(() => ({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(mockItems),
    }));
    Item.countDocuments.mockResolvedValue(1);

    const res = await request(app).get('/api/v1/items/search?q=camera');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  test('returns empty array when no results', async () => {
    const res = await request(app).get('/api/v1/items/search?q=nonexistentitem12345');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
  });

  test('filters by city', async () => {
    const Item = require('../models/Item');
    Item.countDocuments.mockResolvedValue(0);

    const res = await request(app).get('/api/v1/items/search?city=Bangalore');
    expect(res.status).toBe(200);
  });
});

// ─── GET /api/v1/items/category/:category ─────────────────────────────────────

describe('GET /api/v1/items/category/:category', () => {
  test('returns items for valid category', async () => {
    const Item = require('../models/Item');
    Item.countDocuments.mockResolvedValue(0);

    const res = await request(app).get('/api/v1/items/category/Cars');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('returns 400 for invalid category', async () => {
    const res = await request(app).get('/api/v1/items/category/InvalidCategoryName');
    expect(res.status).toBe(400);
  });
});

// ─── GET /api/v1/items/estimate-price ─────────────────────────────────────────

describe('GET /api/v1/items/estimate-price', () => {
  test('returns price estimate for valid inputs', async () => {
    const res = await request(app).get('/api/v1/items/estimate-price?category=Cameras_Lenses&condition=good');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.suggestedPricePerDay).toBeDefined();
    expect(res.body.data.suggestedPricePerDay).toBeGreaterThan(0);
  });

  test('returns price estimate for Cars', async () => {
    const res = await request(app).get('/api/v1/items/estimate-price?category=Cars&condition=new');
    expect(res.status).toBe(200);
    expect(res.body.data.suggestedPricePerDay).toBe(1500);
  });

  test('returns 400 when category is missing', async () => {
    const res = await request(app).get('/api/v1/items/estimate-price?condition=good');
    expect(res.status).toBe(400);
  });

  test('returns 400 when condition is invalid', async () => {
    const res = await request(app).get('/api/v1/items/estimate-price?category=Cars&condition=excellent');
    expect(res.status).toBe(400);
  });

  test('includes platform commission in response', async () => {
    const res = await request(app).get('/api/v1/items/estimate-price?category=Bikes&condition=good');
    expect(res.status).toBe(200);
    expect(res.body.data.platformCommission).toBeDefined();
  });

  test('includes suggested weekly and monthly prices', async () => {
    const res = await request(app).get('/api/v1/items/estimate-price?category=Sports_Equipment&condition=like_new');
    expect(res.status).toBe(200);
    expect(res.body.data.suggestedPricePerWeek).toBeDefined();
    expect(res.body.data.suggestedPricePerMonth).toBeDefined();
  });
});

// ─── GET /api/v1/items/:id/availability ───────────────────────────────────────

describe('GET /api/v1/items/:id/availability', () => {
  test('returns 404 when item not found', async () => {
    const res = await request(app).get('/api/v1/items/nonexistent_id/availability');
    expect(res.status).toBe(404);
  });

  test('returns availability status', async () => {
    const Item = require('../models/Item');
    const mockItem = mockBuildItemDoc({ _id: 'avail_item_1', isAvailable: true, pricePerDay: 500 });

    Item.findOne.mockImplementation(() => {
      const result = Promise.resolve(mockItem);
      return Object.assign(result, {
        populate: () => result,
        lean: () => Promise.resolve(mockItem),
      });
    });

    const res = await request(app).get('/api/v1/items/avail_item_1/availability');
    expect(res.status).toBe(200);
    expect(res.body.data.isAvailable).toBe(true);
    expect(res.body.data.pricePerDay).toBe(500);
  });

  test('calculates estimated total for date range', async () => {
    const Item = require('../models/Item');
    const mockItem = mockBuildItemDoc({ _id: 'avail_item_2', isAvailable: true, pricePerDay: 100 });

    Item.findOne.mockImplementation(() => {
      const result = Promise.resolve(mockItem);
      return Object.assign(result, {
        populate: () => result,
        lean: () => Promise.resolve(mockItem),
      });
    });

    const startDate = '2026-05-01';
    const endDate = '2026-05-08';
    const res = await request(app).get(
      `/api/v1/items/avail_item_2/availability?startDate=${startDate}&endDate=${endDate}`
    );
    expect(res.status).toBe(200);
    expect(res.body.data.rentalDays).toBe(7);
    expect(res.body.data.estimatedTotal).toBe(700);
  });
});

// ─── GET /api/v1/items/owner/:ownerId ─────────────────────────────────────────

describe('GET /api/v1/items/owner/:ownerId', () => {
  test('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/api/v1/items/owner/some_owner_id');
    expect(res.status).toBe(401);
  });

  test('returns owner items when authenticated', async () => {
    const Item = require('../models/Item');
    const ownerId = 'test_owner_id';
    const token = makeAuthToken(ownerId);

    const mockItems = [
      mockBuildItemDoc({ _id: 'owner_item_1', owner: ownerId, title: 'Camera' }),
    ];

    Item.find.mockImplementation(() => ({
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(mockItems),
    }));
    Item.countDocuments.mockResolvedValue(1);

    const res = await request(app)
      .get(`/api/v1/items/owner/${ownerId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toBeDefined();
  });
});

// ─── POST /api/v1/items/:id/mark-unavailable ──────────────────────────────────

describe('POST /api/v1/items/:id/mark-unavailable', () => {
  test('returns 401 when not authenticated', async () => {
    const res = await request(app)
      .post('/api/v1/items/some_item_id/mark-unavailable')
      .send({ isAvailable: false });
    expect(res.status).toBe(401);
  });

  test('returns 404 when item not found', async () => {
    const token = makeAuthToken();
    const res = await request(app)
      .post('/api/v1/items/nonexistent_id/mark-unavailable')
      .set('Authorization', `Bearer ${token}`)
      .send({ isAvailable: false });
    expect(res.status).toBe(404);
  });

  test('marks item as unavailable', async () => {
    const Item = require('../models/Item');
    const ownerId = 'test_owner_id';
    const token = makeAuthToken(ownerId);

    const mockItem = mockBuildItemDoc({ _id: 'avail_toggle_1', owner: ownerId, isAvailable: true });
    mockItem.save = jest.fn().mockImplementation(async () => {
      return mockItem;
    });
    Item.findById.mockResolvedValue(mockItem);

    const res = await request(app)
      .post('/api/v1/items/avail_toggle_1/mark-unavailable')
      .set('Authorization', `Bearer ${token}`)
      .send({ isAvailable: false });
    expect(res.status).toBe(200);
    expect(res.body.data.isAvailable).toBe(false);
  });
});
