const NGO = require('../../models/NGO');
const { calculateTrustScore } = require('../../utils/trustScore');
const { detectFraud } = require('../../utils/fraudDetection');
const { successResponse, errorResponse } = require('../../utils/pagination');

// @desc    Add a review/rating to an NGO
// @route   POST /api/v1/reviews/:ngoId
// @access  Private (user)
exports.addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return errorResponse(res, 'Rating must be between 1 and 5', 400);
    }

    const ngo = await NGO.findById(req.params.ngoId);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    // Check if user already rated
    const existing = ngo.ratings.find((r) => r.userId?.toString() === req.user.id);
    if (existing) {
      // Update existing rating
      existing.rating = rating;
      existing.comment = comment;
    } else {
      ngo.ratings.push({ userId: req.user.id, rating, comment });
    }

    // Recalculate avgRating
    const sum = ngo.ratings.reduce((acc, r) => acc + r.rating, 0);
    ngo.avgRating = Math.round((sum / ngo.ratings.length) * 10) / 10;
    ngo.ratingCount = ngo.ratings.length;
    ngo.lastActivityAt = new Date();

    // Recalculate trust + fraud scores
    const { trustScore, profileCompleteness } = calculateTrustScore(ngo);
    const { fraudScore, isFlagged, flagReason, fraudIndicators } = detectFraud(ngo);

    ngo.trustScore = trustScore;
    ngo.profileCompleteness = profileCompleteness;
    ngo.fraudScore = fraudScore;
    ngo.isFlagged = isFlagged;
    ngo.fraudIndicators = fraudIndicators;
    if (isFlagged) {
      ngo.flagReason = flagReason;
      ngo.flaggedAt = new Date();
    }

    await ngo.save();

    return successResponse(
      res,
      { avgRating: ngo.avgRating, ratingCount: ngo.ratingCount, trustScore: ngo.trustScore },
      existing ? 'Review updated' : 'Review submitted',
      201
    );
  } catch (err) {
    console.error('addReview error:', err);
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Delete a review (admin or review owner)
// @route   DELETE /api/v1/reviews/:ngoId/:reviewId
// @access  Private (admin or user who wrote the review)
exports.deleteReview = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.ngoId);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    const review = ngo.ratings.id(req.params.reviewId);
    if (!review) return errorResponse(res, 'Review not found', 404);

    if (req.user.role !== 'admin' && review.userId?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized to delete this review', 403);
    }

    review.deleteOne();

    // Recalculate
    if (ngo.ratings.length > 0) {
      const sum = ngo.ratings.reduce((acc, r) => acc + r.rating, 0);
      ngo.avgRating = Math.round((sum / ngo.ratings.length) * 10) / 10;
    } else {
      ngo.avgRating = 0;
    }
    ngo.ratingCount = ngo.ratings.length;

    const { trustScore } = calculateTrustScore(ngo);
    const { fraudScore, isFlagged, flagReason, fraudIndicators } = detectFraud(ngo);
    ngo.trustScore = trustScore;
    ngo.fraudScore = fraudScore;
    ngo.isFlagged = isFlagged;
    ngo.fraudIndicators = fraudIndicators;
    if (isFlagged) { ngo.flagReason = flagReason; ngo.flaggedAt = new Date(); }

    await ngo.save();
    return successResponse(res, null, 'Review deleted');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
