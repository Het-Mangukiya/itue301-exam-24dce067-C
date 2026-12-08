const SERVICE_TYPES = ['standard', 'express'];

module.exports = function validateParcel(req, res, next) {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { destinationCity, weightKg, serviceType } = body;

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Destination city is required.' });
  }
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    return res.status(400).json({ success: false, message: 'Weight must be a number.' });
  }
  if (weightKg < 0.1 || weightKg > 30) {
    return res.status(400).json({ success: false, message: 'Weight must be between 0.1 kg and 30 kg.' });
  }
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'Service type must be standard or express.' });
  }

  return next();
};
