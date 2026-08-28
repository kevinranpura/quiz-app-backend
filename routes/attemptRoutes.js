const express = require('express');
const router = express.Router();
const {
  submitAttempt,
  getAttemptHistory,
} = require('../controllers/attemptController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Submit an attempt (auto-submit on timer expiry also hits this)
router.post('/:id/submit', submitAttempt);

// Authenticated user's own attempt history
router.get('/history', getAttemptHistory);

module.exports = router;
