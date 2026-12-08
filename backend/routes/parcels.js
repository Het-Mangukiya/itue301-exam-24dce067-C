const crypto = require('node:crypto');
const express = require('express');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();
const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;
    if (typeof originHubId !== 'string' || !/^[a-f\d]{24}$/i.test(originHubId)) {
      return res.status(400).json({ success: false, message: 'A valid origin hub is required.' });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational.' });
    }
    const customer = await Customer.findById(req.user.id).select('email');
    if (!customer) {
      return res.status(401).json({ success: false, message: 'Customer account no longer exists.' });
    }

    const charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
    let parcel;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const trackingId = `SP${Date.now()}${crypto.randomInt(100000, 1000000)}`;
      try {
        parcel = await Parcel.create({
          trackingId,
          customerId: req.user.id,
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg,
          serviceType,
          charge,
        });
        break;
      } catch (error) {
        if (error.code !== 11000 || !error.keyPattern?.trackingId || attempt === 4) {
          throw error;
        }
      }
    }

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer.email,
    });

    await parcel.populate('originHubId', 'name city');
    return res.status(201).json({ success: true, parcel });
  } catch (error) {
    return next(error);
  }
});

router.get('/', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (typeof req.query.status === 'string' && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    const parcels = await Parcel.find(filter)
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email phone')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, parcels });
  } catch (error) {
    return next(error);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate('originHubId', 'name city')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, parcels });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/cancel', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found.' });
    }
    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own parcels.' });
    }
    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
    }

    const updatedParcel = await Parcel.findOneAndUpdate(
      { _id: parcel._id, customerId: req.user.id, status: 'booked' },
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    ).populate('originHubId', 'name city');
    if (!updatedParcel) {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
    }

    return res.status(200).json({ success: true, parcel: updatedParcel });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found.' });
    }
    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextStatus = STATUS_FLOW[currentIndex + 1];
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    if (currentIndex < 0 || !nextStatus || body.status !== nextStatus) {
      return res.status(400).json({ success: false, message: 'Parcel status must advance by exactly one step.' });
    }

    const updatedParcel = await Parcel.findOneAndUpdate(
      { _id: parcel._id, status: parcel.status },
      { $set: { status: nextStatus } },
      { new: true, runValidators: true },
    )
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email phone');
    if (!updatedParcel) {
      return res.status(400).json({ success: false, message: 'Parcel status changed; reload before updating it again.' });
    }

    return res.status(200).json({ success: true, parcel: updatedParcel });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
