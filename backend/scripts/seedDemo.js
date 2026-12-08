const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

for (const envPath of [path.resolve(__dirname, '../../.env'), path.resolve(__dirname, '../.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

const HUBS = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Distribution Hub', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'Rajkot Express Hub', city: 'Rajkot', pincode: '360001', isOperational: true },
  { name: 'Vadodara Regional Hub', city: 'Vadodara', pincode: '390001', isOperational: false },
];

function computeCharge(weightKg, serviceType) {
  return Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
}

async function seedDemo() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to seed demo data.');
  }

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'Swift@1234';
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  await mongoose.connect(process.env.MONGO_URI);

  const hubMap = {};
  for (const hub of HUBS) {
    const savedHub = await Hub.findOneAndUpdate(
      { name: hub.name },
      { $set: hub },
      { upsert: true, new: true, runValidators: true },
    );
    hubMap[hub.city] = savedHub;
  }

  const users = [
    {
      name: 'Aarav Patel',
      email: 'customer@swiftparcel.test',
      phone: '+91 9876543210',
      role: 'customer',
      password: passwordHash,
    },
    {
      name: 'Priya Shah',
      email: 'priya@swiftparcel.test',
      phone: '+91 9825012345',
      role: 'customer',
      password: passwordHash,
    },
    {
      name: 'Vikram Desai',
      email: 'agent@swiftparcel.test',
      phone: '+91 9909988776',
      role: 'agent',
      password: passwordHash,
    },
  ];

  const userMap = {};
  for (const user of users) {
    const savedUser = await Customer.findOneAndUpdate(
      { email: user.email },
      { $set: user },
      { upsert: true, new: true, runValidators: true },
    );
    userMap[user.email] = savedUser;
  }

  const sampleParcels = [
    {
      trackingId: 'SP2026120800101',
      customerId: userMap['customer@swiftparcel.test']._id,
      originHubId: hubMap.Ahmedabad._id,
      destinationCity: 'Surat',
      weightKg: 2,
      serviceType: 'express',
      charge: computeCharge(2, 'express'),
      status: 'booked',
    },
    {
      trackingId: 'SP2026120800102',
      customerId: userMap['customer@swiftparcel.test']._id,
      originHubId: hubMap.Surat._id,
      destinationCity: 'Mumbai',
      weightKg: 4.5,
      serviceType: 'standard',
      charge: computeCharge(4.5, 'standard'),
      status: 'in-transit',
    },
    {
      trackingId: 'SP2026120800103',
      customerId: userMap['customer@swiftparcel.test']._id,
      originHubId: hubMap.Rajkot._id,
      destinationCity: 'Pune',
      weightKg: 1.5,
      serviceType: 'express',
      charge: computeCharge(1.5, 'express'),
      status: 'out-for-delivery',
    },
    {
      trackingId: 'SP2026120800104',
      customerId: userMap['customer@swiftparcel.test']._id,
      originHubId: hubMap.Ahmedabad._id,
      destinationCity: 'Gandhinagar',
      weightKg: 1,
      serviceType: 'standard',
      charge: computeCharge(1, 'standard'),
      status: 'delivered',
    },
    {
      trackingId: 'SP2026120800105',
      customerId: userMap['customer@swiftparcel.test']._id,
      originHubId: hubMap.Surat._id,
      destinationCity: 'Bhavnagar',
      weightKg: 3,
      serviceType: 'standard',
      charge: computeCharge(3, 'standard'),
      status: 'cancelled',
    },
    {
      trackingId: 'SP2026120800106',
      customerId: userMap['priya@swiftparcel.test']._id,
      originHubId: hubMap.Rajkot._id,
      destinationCity: 'Ahmedabad',
      weightKg: 5,
      serviceType: 'express',
      charge: computeCharge(5, 'express'),
      status: 'booked',
    },
  ];

  for (const parcel of sampleParcels) {
    await Parcel.updateOne(
      { trackingId: parcel.trackingId },
      { $setOnInsert: parcel },
      { upsert: true, runValidators: true },
    );
  }

  console.log(`Seeded ${HUBS.length} hubs, ${users.length} accounts, and ${sampleParcels.length} sample parcels.`);
}

seedDemo()
  .catch((error) => {
    console.error('Unable to seed demo data:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
