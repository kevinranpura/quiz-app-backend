const express = require('express');
const router = express.Router();
const {
  updateQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// All question mutation routes are admin-only
router.use(protect, authorizeRoles('admin'));

router.put('/:id', updateQuestion);
router.delete('/:id', deleteQuestion);

module.exports = router;
