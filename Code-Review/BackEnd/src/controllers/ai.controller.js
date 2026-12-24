const aiService = require('../services/ai.service');
const Review = require('../models/review.model');
const User = require('../models/user.model');

function deriveSnippetTitle(code, language) {
  const firstLine = String(code)
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0 && !line.startsWith('//') && !line.startsWith('#'));

  if (!firstLine) {
    return `Untitled ${language} snippet`;
  }
  return firstLine.slice(0, 80);
}

exports.getReview = async (req, res, next) => {
  try {
    const { code, language = 'javascript' } = req.body || {};

    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ error: 'Source code is required for review.' });
    }

    const startedAt = Date.now();
    const responseText = await aiService(code);
    const durationMs = Date.now() - startedAt;

    const cleanLang = String(language).trim().toLowerCase() || 'javascript';

    const savedReview = await Review.create({
      user: req.user._id,
      title: deriveSnippetTitle(code, cleanLang),
      language: cleanLang,
      code,
      review: responseText,
      durationMs,
    });

    await User.findByIdAndUpdate(req.user._id, {
      lastWorkspace: {
        language: cleanLang,
        code,
      },
    });

    return res.status(201).json({
      response: responseText,
      review: savedReview,
    });
  } catch (err) {
    return next(err);
  }
};

exports.listReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({ reviews });
  } catch (err) {
    return next(err);
  }
};

exports.getReviewById = async (req, res, next) => {
  try {
    const review = await Review.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).lean();

    if (!review) {
      return res.status(404).json({ error: 'Review record not found.' });
    }

    return res.status(200).json({ review });
  } catch (err) {
    return next(err);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const deleted = await Review.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Review record not found.' });
    }

    return res.status(200).json({
      message: 'Review deleted from MongoDB.',
      id: req.params.id,
    });
  } catch (err) {
    return next(err);
  }
};

exports.clearReviews = async (req, res, next) => {
  try {
    const result = await Review.deleteMany({ user: req.user._id });
    return res.status(200).json({
      message: 'All saved reviews cleared from MongoDB.',
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    return next(err);
  }
};
