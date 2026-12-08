const bcrypt = require('bcrypt');
const express = require('express');
const jwt = require('jsonwebtoken');
const authGuard = require('../middleware/authGuard');
const Customer = require('../models/Customer');

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d][\d\s-]{7,15}$/;

function formatCustomer(customer) {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone || '',
    role: customer.role,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { name, email, password, phone } = body;
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';

    if (
      trimmedName.length < 2 ||
      !EMAIL_PATTERN.test(normalizedEmail) ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name (at least 2 characters), valid email, and password (at least 8 characters) are required.',
      });
    }

    if (phone !== undefined && trimmedPhone.length > 0 && !PHONE_PATTERN.test(trimmedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number (8-16 digits).',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const customer = await Customer.create({
      name: trimmedName,
      email: normalizedEmail,
      password: passwordHash,
      phone: trimmedPhone || undefined,
    });

    return res.status(201).json({
      success: true,
      customer: formatCustomer(customer),
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { email, password } = body;
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
    if (!EMAIL_PATTERN.test(normalizedEmail) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ success: false, message: 'Valid email and password are required.' });
    }

    const customer = await Customer.findOne({ email: normalizedEmail }).select('+password');
    if (!customer || !(await bcrypt.compare(password, customer.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: customer.id, role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );

    return res.status(200).json({
      success: true,
      token,
      customer: formatCustomer(customer),
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', authGuard, async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(401).json({ success: false, message: 'Account not found.' });
    }
    return res.status(200).json({ success: true, customer: formatCustomer(customer) });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
