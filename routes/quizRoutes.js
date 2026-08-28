const express = require('express');
const router = express.Router();
const {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  deactivateQuiz,
  getQuizSubmissions,
} = require('../controllers/quizController');
const { startAttempt } = require('../controllers/attemptController');
const {
  addQuestion,
  getQuestions,
} = require('../controllers/questionController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// All quiz routes require authentication
router.use(protect);

// ── Available to all authenticated users ──────────────────────────────────────
router.get('/', getQuizzes);
router.get('/:id', getQuizById);

// Questions nested under quiz (admin: full; user: no correctOptionIndex)
router.get('/:quizId/questions', getQuestions);

// Start an attempt (user-only action, but admin excluded is a UX choice — both allowed)
router.post('/:id/attempts/start', startAttempt);

// ── Admin-only ────────────────────────────────────────────────────────────────
router.post('/', authorizeRoles('admin'), createQuiz);
router.put('/:id', authorizeRoles('admin'), updateQuiz);
router.delete('/:id', authorizeRoles('admin'), deleteQuiz);
router.patch('/:id/deactivate', authorizeRoles('admin'), deactivateQuiz);

// Nested question creation under quiz (admin-only)
router.post('/:quizId/questions', authorizeRoles('admin'), addQuestion);

// Submissions (admin-only)
router.get('/:id/submissions', authorizeRoles('admin'), getQuizSubmissions);

module.exports = router;
