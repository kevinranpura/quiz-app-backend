const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: [1000, 'Question text cannot exceed 1000 characters'],
    },
    options: {
      type: [String],
      validate: {
        validator: function (arr) {
          return arr.length === 4 && arr.every((opt) => opt.trim().length > 0);
        },
        message: 'Exactly 4 non-empty options are required',
      },
      required: [true, 'Options are required'],
    },
    correctOptionIndex: {
      type: Number,
      required: [true, 'correctOptionIndex is required'],
      min: [0, 'correctOptionIndex must be between 0 and 3'],
      max: [3, 'correctOptionIndex must be between 0 and 3'],
    },
  },
  { timestamps: true }
);

const Question = mongoose.model('Question', questionSchema);
module.exports = Question;
