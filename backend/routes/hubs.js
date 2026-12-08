const express = require('express');
const NodeCache = require('node-cache');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const hubCache = new NodeCache({ stdTTL: 60, checkperiod: 10 });
const HUB_CACHE_KEY = 'hubs:all';

router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = hubCache.get(HUB_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, hubs: cachedHubs });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUB_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({ success: true, hubs });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({ success: false, message: 'Hub not found.' });
    }
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    if (body.isOperational === undefined) {
      hub.isOperational = !hub.isOperational;
    } else if (typeof body.isOperational === 'boolean') {
      hub.isOperational = body.isOperational;
    } else {
      return res.status(400).json({ success: false, message: 'isOperational must be a boolean.' });
    }

    await hub.save();
    hubCache.del(HUB_CACHE_KEY);
    return res.status(200).json({ success: true, hub });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
