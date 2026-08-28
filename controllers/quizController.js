const asyncHandler = require('express-async-handler');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

// ─── POST /api/quizzes ────────────────────────────────────────────────────────
const createQuiz = asyncHandler(async (req, res) => {
  const { title, description, timeLimit } = req.body;

  if (!title || !timeLimit) {
    res.status(400);
    throw new Error('Title and timeLimit are required');
  }

  const quiz = await Quiz.create({
    title,
    description: description || '',
    timeLimit,
    createdBy: req.user._id,
    isActive: false,
  });

  res.status(201).json({ success: true, data: quiz });
});

// ─── GET /api/quizzes ─────────────────────────────────────────────────────────
const getQuizzes = asyncHandler(async (req, res) => {
  // Admins see all quizzes; regular users see only active ones
  const filter = req.user.role === 'admin' ? {} : { isActive: true };
  const quizzes = await Quiz.find(filter)
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });

  // Attach submission count for each quiz (useful for admin dashboard)
  const quizzesWithCounts = await Promise.all(
    quizzes.map(async (quiz) => {
      const submissionCount = await Attempt.countDocuments({
        quiz: quiz._id,
        status: 'completed',
      });
      return { ...quiz.toObject(), submissionCount };
    })
  );

  res.json({ success: true, count: quizzes.length, data: quizzesWithCounts });
});

// ─── GET /api/quizzes/:id ─────────────────────────────────────────────────────
const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate(
    'createdBy',
    'name email'
  );

  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  // Non-admins may only view active quizzes
  if (req.user.role !== 'admin' && !quiz.isActive) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  const submissionCount = await Attempt.countDocuments({
    quiz: quiz._id,
    status: 'completed',
  });

  res.json({ success: true, data: { ...quiz.toObject(), submissionCount } });
});

// ─── PUT /api/quizzes/:id ─────────────────────────────────────────────────────
const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  const { title, description, timeLimit, isActive } = req.body;

  // Edge case: cannot activate a quiz with 0 questions
  if (isActive === true || isActive === 'true') {
    const questionCount = await Question.countDocuments({ quiz: quiz._id });
    if (questionCount === 0) {
      res.status(400);
      throw new Error(
        'Cannot activate a quiz that has no questions. Add at least one question first.'
      );
    }
  }

  if (title !== undefined) quiz.title = title;
  if (description !== undefined) quiz.description = description;
  if (timeLimit !== undefined) quiz.timeLimit = timeLimit;
  if (isActive !== undefined) quiz.isActive = isActive;

  const updated = await quiz.save();
  res.json({ success: true, data: updated });
});

// ─── DELETE /api/quizzes/:id ──────────────────────────────────────────────────
const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  // Edge case: block deletion if there are any submissions
  const submissionCount = await Attempt.countDocuments({
    quiz: quiz._id,
    status: 'completed',
  });
  if (submissionCount > 0) {
    res.status(409);
    throw new Error(
      `Cannot delete this quiz — it has ${submissionCount} submission(s). ` +
        'Deactivate it instead to prevent new attempts.'
    );
  }

  // Also remove all questions and any in-progress attempts
  await Question.deleteMany({ quiz: quiz._id });
  await Attempt.deleteMany({ quiz: quiz._id });
  await quiz.deleteOne();

  res.json({
    success: true,
    message: 'Quiz and all associated questions deleted successfully',
  });
});

// ─── PATCH /api/quizzes/:id/deactivate ───────────────────────────────────────
const deactivateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  quiz.isActive = false;
  const updated = await quiz.save();

  res.json({
    success: true,
    message: 'Quiz deactivated — users can no longer start new attempts.',
    data: updated,
  });
});

// ─── GET /api/quizzes/:id/submissions ─────────────────────────────────────────
const getQuizSubmissions = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  const submissions = await Attempt.find({
    quiz: quiz._id,
    status: 'completed',
  })
    .populate('user', 'name email')
    .sort({ submittedAt: -1 });

  res.json({ success: true, count: submissions.length, data: submissions });
});

module.exports = {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  deactivateQuiz,
  getQuizSubmissions,
};
