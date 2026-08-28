const asyncHandler = require('express-async-handler');
const Question = require('../models/Question');
const Quiz = require('../models/Quiz');

// ─── POST /api/quizzes/:quizId/questions ──────────────────────────────────────
const addQuestion = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  const { text, options, correctOptionIndex } = req.body;

  if (!text || !options || correctOptionIndex === undefined) {
    res.status(400);
    throw new Error('text, options, and correctOptionIndex are required');
  }

  if (!Array.isArray(options) || options.length !== 4) {
    res.status(400);
    throw new Error('options must be an array of exactly 4 strings');
  }

  if (
    typeof correctOptionIndex !== 'number' ||
    correctOptionIndex < 0 ||
    correctOptionIndex > 3
  ) {
    res.status(400);
    throw new Error('correctOptionIndex must be a number between 0 and 3');
  }

  const question = await Question.create({
    quiz: quiz._id,
    text,
    options,
    correctOptionIndex,
  });

  res.status(201).json({ success: true, data: question });
});

// ─── GET /api/quizzes/:quizId/questions ───────────────────────────────────────
const getQuestions = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  // Non-admins may only view active quizzes
  if (req.user.role !== 'admin' && !quiz.isActive) {
    res.status(404);
    throw new Error('Quiz not found');
  }

  const questions = await Question.find({ quiz: quiz._id }).sort({
    createdAt: 1,
  });

  // Strip correctOptionIndex for regular users
  const data =
    req.user.role === 'admin'
      ? questions
      : questions.map(({ _id, quiz, text, options, createdAt, updatedAt }) => ({
          _id,
          quiz,
          text,
          options,
          createdAt,
          updatedAt,
        }));

  res.json({ success: true, count: questions.length, data });
});

// ─── PUT /api/questions/:id ───────────────────────────────────────────────────
const updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    res.status(404);
    throw new Error('Question not found');
  }

  const { text, options, correctOptionIndex } = req.body;

  if (options !== undefined) {
    if (!Array.isArray(options) || options.length !== 4) {
      res.status(400);
      throw new Error('options must be an array of exactly 4 strings');
    }
    question.options = options;
  }

  if (correctOptionIndex !== undefined) {
    if (
      typeof correctOptionIndex !== 'number' ||
      correctOptionIndex < 0 ||
      correctOptionIndex > 3
    ) {
      res.status(400);
      throw new Error('correctOptionIndex must be a number between 0 and 3');
    }
    question.correctOptionIndex = correctOptionIndex;
  }

  if (text !== undefined) question.text = text;

  const updated = await question.save();
  res.json({ success: true, data: updated });
});

// ─── DELETE /api/questions/:id ────────────────────────────────────────────────
const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    res.status(404);
    throw new Error('Question not found');
  }

  await question.deleteOne();
  res.json({ success: true, message: 'Question deleted successfully' });
});

module.exports = { addQuestion, getQuestions, updateQuestion, deleteQuestion };
