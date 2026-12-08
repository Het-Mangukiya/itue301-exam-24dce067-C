require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const hubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Distribution Hub', city: 'Surat', pincode: '395003', isOperational: true },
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
