const express = require('express');
const authRoutes = require('./auth');
const hubRoutes = require('./hubs');
const parcelRoutes = require('./parcels');

const router = express.Router();
router.use('/auth', authRoutes);
router.use('/hubs', hubRoutes);
router.use('/parcels', parcelRoutes);

module.exports = router;
