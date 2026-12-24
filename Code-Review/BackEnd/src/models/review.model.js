const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Code Snippet',
    },
    language: {
      type: String,
      trim: true,
      default: 'javascript',
    },
    code: {
      type: String,
      required: [true, 'Source code is required'],
      maxlength: [60000, 'Code snippet exceeds maximum size (60,000 chars)'],
    },
    review: {
      type: String,
      required: [true, 'Review output is required'],
    },
    durationMs: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
