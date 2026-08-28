const asyncHandler = require('express-async-handler');
const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');

// ─── POST /api/quizzes/:id/attempts/start ─────────────────────────────────────
/**
 * Start a new quiz attempt for the authenticated user.
 * Edge case: 409 if the user already has a completed attempt for this quiz.
 */
const startAttempt = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    res.status(404);
    throw new Error('Quiz not found');
  }
  if (!quiz.isActive) {
    res.status(400);
    throw new Error('This quiz is not currently active');
  }

  // Block re-attempt of a completed quiz
  const existingCompleted = await Attempt.findOne({
    user: req.user._id,
    quiz: quiz._id,
    status: 'completed',
  });
  if (existingCompleted) {
    res.status(409);
    throw new Error(
      'You have already completed this quiz. Re-attempts are not allowed.'
    );
  }

  // If there is an in-progress attempt, resume it
  const existingInProgress = await Attempt.findOne({
    user: req.user._id,
    quiz: quiz._id,
    status: 'in-progress',
  });
  if (existingInProgress) {
    return res.json({
      success: true,
      message: 'Resuming existing in-progress attempt',
      data: existingInProgress,
    });
  }

  // Create a fresh attempt — pre-populate with all question IDs so the timer
  // can still auto-submit even if the user answers nothing.
  const questions = await Question.find({ quiz: quiz._id }, '_id').sort({
    createdAt: 1,
  });

  if (questions.length === 0) {
    res.status(400);
    throw new Error('This quiz has no questions yet');
  }

  const answers = questions.map((q) => ({
    questionId: q._id,
    selectedOptionIndex: null,
  }));

  const attempt = await Attempt.create({
    user: req.user._id,
    quiz: quiz._id,
    answers,
    totalQuestions: questions.length,
    status: 'in-progress',
    startedAt: new Date(),
  });

  res.status(201).json({ success: true, data: attempt });
});

// ─── POST /api/attempts/:id/submit ────────────────────────────────────────────
/**
 * Submit (or auto-submit) an attempt.
 * Accepts partial or empty answers — unanswered questions are left as null.
 * Calculates score, marks attempt completed.
 */
const submitAttempt = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) {
    res.status(404);
    throw new Error('Attempt not found');
  }

  // Only the owner may submit
  if (attempt.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Forbidden — this attempt does not belong to you');
  }

  if (attempt.status === 'completed') {
    res.status(409);
    throw new Error('This attempt has already been submitted');
  }

  // Merge incoming answers into existing attempt answers
  // `answers` in body: [{ questionId, selectedOptionIndex }] — may be partial or empty
  const incomingAnswers = Array.isArray(req.body.answers) ? req.body.answers : [];

  const answerMap = new Map(
    incomingAnswers.map((a) => [a.questionId.toString(), a.selectedOptionIndex])
  );

  // Update attempt.answers with incoming values; keep null for unanswered
  attempt.answers = attempt.answers.map((a) => {
    const key = a.questionId.toString();
    if (answerMap.has(key)) {
      const incoming = answerMap.get(key);
      return {
        questionId: a.questionId,
        selectedOptionIndex:
          incoming !== null && incoming !== undefined ? Number(incoming) : null,
      };
    }
    return a;
  });

  // Fetch all questions to calculate score
  const questionIds = attempt.answers.map((a) => a.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } }).select(
    'correctOptionIndex'
  );

  const correctMap = new Map(
    questions.map((q) => [q._id.toString(), q.correctOptionIndex])
  );

  let score = 0;
  for (const ans of attempt.answers) {
    const correct = correctMap.get(ans.questionId.toString());
    if (
      ans.selectedOptionIndex !== null &&
      ans.selectedOptionIndex !== undefined &&
      ans.selectedOptionIndex === correct
    ) {
      score++;
    }
  }

  attempt.score = score;
  attempt.status = 'completed';
  attempt.submittedAt = new Date();

  await attempt.save();

  res.json({
    success: true,
    data: {
      _id: attempt._id,
      quiz: attempt.quiz,
      score: attempt.score,
      totalQuestions: attempt.totalQuestions,
      percentage:
        attempt.totalQuestions > 0
          ? Math.round((score / attempt.totalQuestions) * 100)
          : 0,
      status: attempt.status,
      submittedAt: attempt.submittedAt,
    },
  });
});

// ─── GET /api/attempts/history ────────────────────────────────────────────────
/**
 * Get the authenticated user's attempt history (completed only).
 */
const getAttemptHistory = asyncHandler(async (req, res) => {
  const attempts = await Attempt.find({
    user: req.user._id,
    status: 'completed',
  })
    .populate('quiz', 'title description timeLimit')
    .sort({ submittedAt: -1 });

  const data = attempts.map((a) => ({
    _id: a._id,
    quiz: a.quiz,
    score: a.score,
    totalQuestions: a.totalQuestions,
    percentage:
      a.totalQuestions > 0 ? Math.round((a.score / a.totalQuestions) * 100) : 0,
    submittedAt: a.submittedAt,
  }));

  res.json({ success: true, count: data.length, data });
});

module.exports = { startAttempt, submitAttempt, getAttemptHistory };
