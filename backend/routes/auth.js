const bcrypt = require('bcrypt');
const express = require('express');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { name, email, password, phone } = body;
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, and password (at least 8 characters) are required.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const customer = await Customer.create({ name: name.trim(), email, password: passwordHash, phone });

    return res.status(201).json({
      success: true,
      customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, role: customer.role },
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { email, password } = body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const customer = await Customer.findOne({ email: email.toLowerCase().trim() }).select('+password');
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
      customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, role: customer.role },
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
