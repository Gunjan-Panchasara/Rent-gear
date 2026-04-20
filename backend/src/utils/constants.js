'use strict';

const RENTAL_STATUS = Object.freeze({
  REQUESTED: 'requested',
  OWNER_ACCEPTED: 'owner_accepted',
  OWNER_REJECTED: 'owner_rejected',
  AWAITING_PICKUP: 'awaiting_pickup',
  CANCELLED: 'cancelled',
  CANCELLED_AFTER_PAYMENT: 'cancelled_after_payment',
  ITEM_PICKED_UP: 'item_picked_up',
  RENTAL_ACTIVE: 'rental_active',
  ITEM_RETURNED: 'item_returned',
  PAYMENT_RELEASED: 'payment_released',
  DISPUTED: 'disputed',
});

const VERIFICATION_LEVELS = Object.freeze({
  UNVERIFIED: 'unverified',
  PHONE_EMAIL_VERIFIED: 'phone_email_verified',
  FULLY_VERIFIED: 'fully_verified',
});

const USER_ROLES = Object.freeze({
  USER: 'user',
  SUPPORT: 'support',
  ADMIN: 'admin',
});

const ITEM_CATEGORIES = Object.freeze([
  'Cars', 'Bikes', 'Motorcycles_Scooters', 'Spare_Parts', 'Bicycles',
  'For_Rent_Houses_Apartments', 'For_Sale_Houses_Apartments', 'Lands_Plots', 'PG_Guest_Houses',
  'TVs_Video_Audio', 'Kitchen_Appliances', 'Computers_Laptops', 'Cameras_Lenses',
  'Games_Entertainment', 'Fridges', 'Computer_Accessories', 'ACs', 'Washing_Machines',
  'Mobile_Phones', 'Mobile_Accessories', 'Tablets',
  'Commercial_Vehicles', 'Commercial_Spare_Parts',
  'Sofa_Dining', 'Beds_Wardrobes', 'Home_Decor_Garden', 'Kids_Furniture', 'Other_Household_Items',
  'Men_Fashion', 'Women_Fashion', 'Kids_Fashion',
  'Books', 'Gym_Fitness', 'Musical_Instruments', 'Sports_Equipment', 'Other_Hobbies',
]);

const TICKET_TYPES = Object.freeze({
  DISPUTE: 'dispute',
  CANCELLATION: 'cancellation',
  DAMAGE_CLAIM: 'damage_claim',
  PAYMENT_ISSUE: 'payment_issue',
  GENERAL: 'general',
});

const TICKET_STATUS = Object.freeze({
  OPEN: 'open',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
});

const PLATFORM_COMMISSION_RATE = parseFloat(process.env.PLATFORM_COMMISSION_RATE) || 0.10;
const GST_RATE = 0.18;
const ESCROW_AUTO_RELEASE_DAYS = parseInt(process.env.ESCROW_AUTO_RELEASE_DAYS, 10) || 7;
const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 10;
const PAYMENT_WINDOW_MINUTES = 15;

module.exports = {
  RENTAL_STATUS,
  VERIFICATION_LEVELS,
  USER_ROLES,
  ITEM_CATEGORIES,
  TICKET_TYPES,
  TICKET_STATUS,
  PLATFORM_COMMISSION_RATE,
  GST_RATE,
  ESCROW_AUTO_RELEASE_DAYS,
  OTP_EXPIRY_MINUTES,
  PAYMENT_WINDOW_MINUTES,
};
