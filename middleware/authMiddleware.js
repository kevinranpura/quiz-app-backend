const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');

/**
 * protect — verifies Bearer JWT and attaches req.user.
 * Rejects with 401 if token is missing or invalid.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorised — no token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error('Not authorised — token invalid or expired');
  }

  // Fetch fresh user (excludes password by default because of select:false)
  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error('Not authorised — user no longer exists');
  }

  req.user = user;
  next();
});

/**
 * authorizeRoles(...roles) — must be used AFTER protect.
 * Rejects with 403 if the authenticated user's role is not in the list.
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      res.status(403);
      throw new Error(
        `Forbidden — role '${req.user.role}' is not allowed to access this resource`
      );
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };
