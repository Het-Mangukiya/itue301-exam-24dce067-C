const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

for (const envPath of [path.resolve(__dirname, '../../.env'), path.resolve(__dirname, '../.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const hubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Distribution Hub', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'Rajkot Express Hub', city: 'Rajkot', pincode: '360001', isOperational: true },
  { name: 'Vadodara Regional Hub', city: 'Vadodara', pincode: '390001', isOperational: false },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to seed hubs.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  for (const hub of hubs) {
    await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${hubs.length} hubs.`);
}

seed()
  .catch((error) => {
    console.error('Unable to seed hubs:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
