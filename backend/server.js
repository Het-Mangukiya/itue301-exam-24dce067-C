require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });

const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const { errorHandler } = require('./middleware/errorHandler');
const { notFound } = require('./middleware/notFound');
const requestLogger = require('./middleware/requestLogger');
require('./listeners/notificationListener');
const apiRouter = require('./routes');

const requiredEnvironment = ['MONGO_URI', 'JWT_SECRET', 'PORT'];
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key]);

if (missingEnvironment.length > 0) {
  throw new Error(`Missing required environment variables: ${missingEnvironment.join(', ')}`);
}

const app = express();
app.use(requestLogger);
app.use(cors());
app.use(express.json());
app.use('/api/v1', apiRouter);
app.use(notFound);
app.use(errorHandler);

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  app.listen(Number(process.env.PORT), () => {
    console.log(`SwiftParcel API listening on port ${process.env.PORT}`);
  });
}

start().catch((error) => {
  console.error('Unable to start SwiftParcel API:', error.message);
  process.exitCode = 1;
});

module.exports = app;
