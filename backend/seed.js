'use strict';

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const Item = require('./src/models/Item');

// Real-looking Unsplash image URLs
const IMAGES = {
  camera:    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&auto=format&fit=crop',
  dslr:      'https://images.unsplash.com/photo-1502982720700-bfff97f2ecac?w=600&auto=format&fit=crop',
  laptop:    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&auto=format&fit=crop',
  macbook:   'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&auto=format&fit=crop',
  guitar:    'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=600&auto=format&fit=crop',
  keyboard:  'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=600&auto=format&fit=crop',
  drone:     'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=600&auto=format&fit=crop',
  bicycle:   'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=600&auto=format&fit=crop',
  tent:      'https://images.unsplash.com/photo-1478827536114-da961b7f86d2?w=600&auto=format&fit=crop',
  projector: 'https://images.unsplash.com/photo-1604871000636-074fa5117945?w=600&auto=format&fit=crop',
  treadmill: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&auto=format&fit=crop',
  scooter:   'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop',
  ipad:      'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&auto=format&fit=crop',
  tv:        'https://images.unsplash.com/photo-1593359677879-a4bb92f4834a?w=600&auto=format&fit=crop',
  sofa:      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&auto=format&fit=crop',
  bike:      'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=600&auto=format&fit=crop',
};

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run seed script in production.');
  }

  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/rent-gear';
  await mongoose.connect(mongoUri);
  console.log('✅ Connected to MongoDB');

  // Get the existing testuser
  let owner = await User.findByEmail('testuser1@example.com');
  if (!owner) {
    if (!process.env.SEED_USER_PASSWORD) {
      throw new Error('SEED_USER_PASSWORD must be set before creating the seed user.');
    }
    console.log('Creating owner user...');
    owner = new User({
      firstName: 'Demo',
      lastName: 'Owner',
      email: 'testuser1@example.com',
      passwordHash: process.env.SEED_USER_PASSWORD,
      isEmailVerified: true,
    });
    await owner.save();
    console.log('✅ Owner user created');
  } else {
    console.log(`✅ Using existing owner: ${owner.email}`);
  }

  // Clear existing items
  await Item.deleteMany({});
  console.log('🗑️  Cleared existing items');

  const items = [
    {
      owner: owner._id,
      title: 'Canon EOS 200D DSLR Camera',
      description: 'Perfect entry-level DSLR for photography enthusiasts. Includes 18-55mm kit lens, 2 batteries, charger, and carry bag. Great for events, travel and street photography.',
      category: 'Cameras_Lenses',
      condition: 'like_new',
      pricePerDay: 500,
      pricePerWeek: 2800,
      pricePerMonth: 9000,
      depositAmount: 5000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.dslr, isMain: true }, { url: IMAGES.camera }],
      location: { city: 'Ahmedabad', state: 'Gujarat', pincode: '380001', address: 'CG Road, Navrangpura' },
      tags: ['camera', 'photography', 'canon', 'dslr'],
      averageRating: 4.7,
      totalReviews: 18,
      totalRentals: 23,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'MacBook Pro 14" M3 (2024)',
      description: 'Latest MacBook Pro with M3 chip, 16GB RAM, 512GB SSD. Ideal for video editing, design, development. Includes original charger and sleeve.',
      category: 'Computers_Laptops',
      condition: 'like_new',
      pricePerDay: 800,
      pricePerWeek: 4500,
      pricePerMonth: 15000,
      depositAmount: 20000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.macbook, isMain: true }, { url: IMAGES.laptop }],
      location: { city: 'Bangalore', state: 'Karnataka', pincode: '560001', address: 'Koramangala, 5th Block' },
      tags: ['macbook', 'laptop', 'apple', 'mac', 'm3'],
      averageRating: 4.9,
      totalReviews: 31,
      totalRentals: 45,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Yamaha F310 Acoustic Guitar',
      description: 'Full-size acoustic guitar with a rich, warm tone. Great for beginners and intermediate players. Comes with plectrums and a gig bag.',
      category: 'Musical_Instruments',
      condition: 'good',
      pricePerDay: 150,
      pricePerWeek: 800,
      pricePerMonth: 2500,
      depositAmount: 2000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.guitar, isMain: true }],
      location: { city: 'Mumbai', state: 'Maharashtra', pincode: '400001', address: 'Bandra West, Linking Road' },
      tags: ['guitar', 'acoustic', 'yamaha', 'music'],
      averageRating: 4.5,
      totalReviews: 12,
      totalRentals: 17,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'DJI Mini 3 Pro Drone',
      description: 'Lightweight foldable drone with 4K/60fps camera, obstacle sensing, and 34-min battery life. Perfect for aerial photography & videography. Includes 2 batteries and controller.',
      category: 'Cameras_Lenses',
      condition: 'like_new',
      pricePerDay: 1200,
      pricePerWeek: 7000,
      pricePerMonth: 22000,
      depositAmount: 25000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.drone, isMain: true }],
      location: { city: 'Delhi', state: 'Delhi', pincode: '110001', address: 'Connaught Place' },
      tags: ['drone', 'dji', 'aerial', '4k', 'photography'],
      averageRating: 4.8,
      totalReviews: 9,
      totalRentals: 11,
      isAvailable: true,
      insuranceAvailable: true,
      insurancePricePerDay: 200,
    },
    {
      owner: owner._id,
      title: 'Trek FX3 Hybrid Bicycle',
      description: 'Versatile hybrid bike, great for city commuting and light trails. 21-speed gears, disc brakes. Helmet included. Available in size M/L.',
      category: 'Bicycles',
      condition: 'good',
      pricePerDay: 200,
      pricePerWeek: 1000,
      pricePerMonth: 3500,
      depositAmount: 3000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.bicycle, isMain: true }],
      location: { city: 'Pune', state: 'Maharashtra', pincode: '411001', address: 'FC Road, Shivajinagar' },
      tags: ['bicycle', 'cycle', 'trek', 'bike', 'cycling'],
      averageRating: 4.3,
      totalReviews: 22,
      totalRentals: 38,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Camping Tent (4-Person, Waterproof)',
      description: 'Spacious 4-person dome tent with waterproof 2000mm rating, double-layer design, and UV protection. Setup in under 10 minutes. Includes carry bag.',
      category: 'Sports_Equipment',
      condition: 'good',
      pricePerDay: 300,
      pricePerWeek: 1500,
      pricePerMonth: 5000,
      depositAmount: 3500,
      minimumRentalDays: 2,
      images: [{ url: IMAGES.tent, isMain: true }],
      location: { city: 'Ahmedabad', state: 'Gujarat', pincode: '380006', address: 'Satellite, Anand Nagar' },
      tags: ['tent', 'camping', 'outdoor', 'trekking', 'adventure'],
      averageRating: 4.4,
      totalReviews: 14,
      totalRentals: 19,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Full HD Projector with Screen',
      description: '1080p portable projector with 3500 lumens brightness. Supports HDMI, USB, WiFi. Includes a 100-inch pull-up projection screen. Great for office presentations and movie nights.',
      category: 'TVs_Video_Audio',
      condition: 'like_new',
      pricePerDay: 700,
      pricePerWeek: 3500,
      pricePerMonth: 12000,
      depositAmount: 8000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.projector, isMain: true }],
      location: { city: 'Hyderabad', state: 'Telangana', pincode: '500001', address: 'HITEC City, Madhapur' },
      tags: ['projector', 'screen', 'presentation', 'home theatre', 'movie'],
      averageRating: 4.6,
      totalReviews: 26,
      totalRentals: 34,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Commercial Treadmill (Heavy Duty)',
      description: 'Heavy duty treadmill with 20km/h max speed, 15% incline, heart rate monitor. Perfect for temporary home gym setup or fitness events. Delivery & pickup available in Bangalore.',
      category: 'Gym_Fitness',
      condition: 'good',
      pricePerDay: 400,
      pricePerWeek: 2000,
      pricePerMonth: 7000,
      depositAmount: 10000,
      minimumRentalDays: 7,
      images: [{ url: IMAGES.treadmill, isMain: true }],
      location: { city: 'Bangalore', state: 'Karnataka', pincode: '560029', address: 'HSR Layout, Sector 2' },
      tags: ['treadmill', 'gym', 'fitness', 'exercise', 'cardio'],
      averageRating: 4.2,
      totalReviews: 8,
      totalRentals: 12,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Ather 450X Electric Scooter',
      description: 'Smart electric scooter with 146km range, top speed 90km/h, fast charging. Perfect for city commutes. Charging cable included. Valid driving license required.',
      category: 'Motorcycles_Scooters',
      condition: 'like_new',
      pricePerDay: 600,
      pricePerWeek: 3500,
      pricePerMonth: 12000,
      depositAmount: 15000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.scooter, isMain: true }],
      location: { city: 'Chennai', state: 'Tamil Nadu', pincode: '600001', address: 'Anna Nagar, 2nd Avenue' },
      tags: ['electric scooter', 'ather', 'ev', 'scooter', 'eco'],
      averageRating: 4.7,
      totalReviews: 15,
      totalRentals: 20,
      isAvailable: true,
      insuranceAvailable: true,
      insurancePricePerDay: 100,
    },
    {
      owner: owner._id,
      title: 'Apple iPad Pro 12.9" (M2)',
      description: 'iPad Pro M2 with Liquid Retina XDR display, 256GB storage, Wi-Fi + Cellular. Comes with Apple Pencil 2 and Magic Keyboard. Perfect for design, content creation.',
      category: 'Tablets',
      condition: 'like_new',
      pricePerDay: 700,
      pricePerWeek: 4000,
      pricePerMonth: 13000,
      depositAmount: 18000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.ipad, isMain: true }],
      location: { city: 'Mumbai', state: 'Maharashtra', pincode: '400069', address: 'Andheri West, Versova' },
      tags: ['ipad', 'apple', 'tablet', 'pro', 'pencil'],
      averageRating: 4.8,
      totalReviews: 20,
      totalRentals: 28,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Samsung 55" OLED Smart TV',
      description: 'Crystal clear 55-inch OLED panel with 4K resolution, HDR10+, and built-in Alexa. Ideal for events, parties, or temporary home setup.',
      category: 'TVs_Video_Audio',
      condition: 'like_new',
      pricePerDay: 800,
      pricePerWeek: 4500,
      pricePerMonth: 15000,
      depositAmount: 20000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.tv, isMain: true }],
      location: { city: 'Delhi', state: 'Delhi', pincode: '110016', address: 'Lajpat Nagar, Central Market' },
      tags: ['tv', 'samsung', 'oled', 'smart tv', '4k'],
      averageRating: 4.6,
      totalReviews: 10,
      totalRentals: 14,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'L-Shaped Premium Sofa Set (6-Seater)',
      description: 'Luxury fabric L-shaped sofa in neutral grey. Perfect for home events, parties or shooting. Available for short-term use only within Ahmedabad city.',
      category: 'Sofa_Dining',
      condition: 'good',
      pricePerDay: 500,
      pricePerWeek: 2500,
      pricePerMonth: 8000,
      depositAmount: 5000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.sofa, isMain: true }],
      location: { city: 'Ahmedabad', state: 'Gujarat', pincode: '380054', address: 'Bopal, South Bopal' },
      tags: ['sofa', 'furniture', 'couch', 'living room', 'event'],
      averageRating: 4.1,
      totalReviews: 7,
      totalRentals: 9,
      isAvailable: true,
    },
    {
      owner: owner._id,
      title: 'Royal Enfield Classic 350 Motorcycle',
      description: 'Iconic Royal Enfield Classic 350 in Gunmetal Grey. Ideal for weekend rides or road trips. Fuel-efficient, smooth ride. Valid DL required. Insurance included.',
      category: 'Bikes',
      condition: 'good',
      pricePerDay: 900,
      pricePerWeek: 5000,
      pricePerMonth: 18000,
      depositAmount: 10000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.bike, isMain: true }],
      location: { city: 'Pune', state: 'Maharashtra', pincode: '411014', address: 'Viman Nagar, North Main Rd' },
      tags: ['royal enfield', 'motorcycle', 'bike', 'classic 350', 'ride'],
      averageRating: 4.5,
      totalReviews: 19,
      totalRentals: 25,
      isAvailable: true,
      insuranceAvailable: true,
      insurancePricePerDay: 150,
    },
    {
      owner: owner._id,
      title: 'Roland FP-30X Digital Piano',
      description: 'Portable 88-key weighted digital piano with Roland\'s SuperNATURAL sound engine. Ideal for practice, events, or recording. Includes stand, sustain pedal, and power adapter.',
      category: 'Musical_Instruments',
      condition: 'like_new',
      pricePerDay: 400,
      pricePerWeek: 2200,
      pricePerMonth: 7500,
      depositAmount: 8000,
      minimumRentalDays: 1,
      images: [{ url: IMAGES.keyboard, isMain: true }],
      location: { city: 'Hyderabad', state: 'Telangana', pincode: '500082', address: 'Banjara Hills, Road No.12' },
      tags: ['piano', 'digital piano', 'roland', 'keyboard', 'music'],
      averageRating: 4.7,
      totalReviews: 11,
      totalRentals: 16,
      isAvailable: true,
    },
  ];

  const created = await Item.insertMany(items);
  console.log(`✅ Created ${created.length} items successfully!`);

  const itemCount = await Item.countDocuments();
  console.log(`📦 Total items in database: ${itemCount}`);

  await mongoose.connection.close();
  console.log('✅ Done! Refresh http://localhost:3000 to see the items.');
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
