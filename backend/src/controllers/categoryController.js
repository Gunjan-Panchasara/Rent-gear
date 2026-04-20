'use strict';

const { sendSuccess } = require('../utils/responseHandler');
const { ITEM_CATEGORIES } = require('../models/Item');

const CATEGORY_TREE = [
  {
    label: 'Cars',
    value: 'Cars',
    icon: '🚗',
    subcategories: [],
  },
  {
    label: 'Bikes',
    value: 'Bikes',
    icon: '🚲',
    subcategories: [],
  },
  {
    label: 'Motorcycles & Scooters',
    value: 'Motorcycles_Scooters',
    icon: '🛵',
    subcategories: [
      { label: 'Spare Parts', value: 'Spare_Parts' },
      { label: 'Bicycles', value: 'Bicycles' },
    ],
  },
  {
    label: 'Properties',
    value: 'For_Rent_Houses_Apartments',
    icon: '🏠',
    subcategories: [
      { label: 'For Sale: Houses & Apartments', value: 'For_Sale_Houses_Apartments' },
      { label: 'Lands & Plots', value: 'Lands_Plots' },
      { label: 'PG & Guest Houses', value: 'PG_Guest_Houses' },
    ],
  },
  {
    label: 'Electronics & Appliances',
    value: 'Computers_Laptops',
    icon: '💻',
    subcategories: [
      { label: 'TVs & Video/Audio', value: 'TVs_Video_Audio' },
      { label: 'Kitchen & Appliances', value: 'Kitchen_Appliances' },
      { label: 'Cameras & Lenses', value: 'Cameras_Lenses' },
      { label: 'Games & Entertainment', value: 'Games_Entertainment' },
      { label: 'Fridges', value: 'Fridges' },
      { label: 'Computer Accessories', value: 'Computer_Accessories' },
      { label: 'ACs', value: 'ACs' },
      { label: 'Washing Machines', value: 'Washing_Machines' },
    ],
  },
  {
    label: 'Mobiles',
    value: 'Mobile_Phones',
    icon: '📱',
    subcategories: [
      { label: 'Accessories', value: 'Mobile_Accessories' },
      { label: 'Tablets', value: 'Tablets' },
    ],
  },
  {
    label: 'Commercial Vehicles & Spares',
    value: 'Commercial_Vehicles',
    icon: '🚛',
    subcategories: [
      { label: 'Commercial Spare Parts', value: 'Commercial_Spare_Parts' },
    ],
  },
  {
    label: 'Furniture',
    value: 'Sofa_Dining',
    icon: '🛋️',
    subcategories: [
      { label: 'Beds & Wardrobes', value: 'Beds_Wardrobes' },
      { label: 'Home Decor & Garden', value: 'Home_Decor_Garden' },
      { label: 'Kids Furniture', value: 'Kids_Furniture' },
      { label: 'Other Household Items', value: 'Other_Household_Items' },
    ],
  },
  {
    label: 'Fashion',
    value: 'Men_Fashion',
    icon: '👔',
    subcategories: [
      { label: 'Women', value: 'Women_Fashion' },
      { label: 'Kids', value: 'Kids_Fashion' },
    ],
  },
  {
    label: 'Books, Sports & Hobbies',
    value: 'Books',
    icon: '📚',
    subcategories: [
      { label: 'Gym & Fitness', value: 'Gym_Fitness' },
      { label: 'Musical Instruments', value: 'Musical_Instruments' },
      { label: 'Sports Equipment', value: 'Sports_Equipment' },
      { label: 'Other Hobbies', value: 'Other_Hobbies' },
    ],
  },
];

async function getCategories(req, res, next) {
  try {
    return sendSuccess(res, 200, 'Categories retrieved successfully', {
      categories: CATEGORY_TREE,
      allValues: ITEM_CATEGORIES,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getCategories, CATEGORY_TREE };
