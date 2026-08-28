const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// ─── POST /api/auth/register ─────────────────────────────────────────────────
/**
 * Register a new user.
 * If `adminSecret` matches ADMIN_SECRET env var, the user is created as admin.
 * Password hash is never returned.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, adminSecret } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Please provide name, email, and password');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(400);
    throw new Error('An account with that email already exists');
  }

  // Determine role — only grant admin when the correct secret is supplied
  let role = 'user';
  if (adminSecret) {
    if (adminSecret === process.env.ADMIN_SECRET) {
      role = 'admin';
    } else {
      res.status(403);
      throw new Error('Invalid admin secret');
    }
  }

  const user = await User.create({ name, email, password, role });

  res.status(201).json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    },
  });
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
/**
 * Authenticate user and return JWT.
 * Uses .select('+password') to explicitly fetch the hashed password for comparison.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  res.json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    },
  });
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
/**
 * Return the currently authenticated user's profile (no password).
 */
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: req.user,
  });
});

module.exports = { register, login, getMe };
