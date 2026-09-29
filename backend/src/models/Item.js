'use strict';

const mongoose = require('mongoose');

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

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    isMain: { type: Boolean, default: false },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    address: { type: String },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
    latitude: { type: Number },
    longitude: { type: Number },
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: ITEM_CATEGORIES, required: true },
    images: { type: [imageSchema], default: [] },
    condition: {
      type: String,
      enum: ['new', 'like_new', 'good', 'fair', 'poor'],
      required: true,
    },
    pricePerDay: { type: Number, required: true, min: 0 },
    pricePerWeek: { type: Number, min: 0 },
    pricePerMonth: { type: Number, min: 0 },
    depositAmount: { type: Number, default: 0, min: 0 },
    minimumRentalDays: { type: Number, default: 1, min: 1 },
    maximumRentalDays: { type: Number, default: 365 },
    location: { type: locationSchema, default: () => ({}) },
    isAvailable: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    totalRentals: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    tags: [{ type: String, trim: true }],
    specifications: { type: Map, of: String },
    insuranceAvailable: { type: Boolean, default: false },
    insurancePricePerDay: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Indexes
itemSchema.index({ owner: 1 });
itemSchema.index({ category: 1 });
itemSchema.index({ 'location.city': 1 });
itemSchema.index({ isAvailable: 1, isActive: 1 });
itemSchema.index({ category: 1, isAvailable: 1, 'location.city': 1 });
itemSchema.index({ averageRating: -1 });
itemSchema.index({ title: 'text', description: 'text', tags: 'text' });

// Virtual: main image URL
itemSchema.virtual('mainImage').get(function () {
  const main = this.images.find((image) => image.isMain);
  return main ? main.url : this.images[0]?.url || null;
});

module.exports = mongoose.model('Item', itemSchema);
module.exports.ITEM_CATEGORIES = ITEM_CATEGORIES;
