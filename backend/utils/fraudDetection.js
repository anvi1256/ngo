/**
 * Fraud Detection Engine
 *
 * FraudScore (0–100): higher = more suspicious
 *
 * Indicators and their weights:
 *  - No documents uploaded               → +35
 *  - Average rating < 2.0 (min 3 reviews) → +25
 *  - Rapid negative reviews (>3 in 7 days) → +20
 *  - Profile inactive > 6 months          → +15
 *  - Duplicate name suspected             → +10 (passed externally)
 *  - Rejected verification                → +10
 *
 * Auto-flag if fraudScore >= 50
 */

const FRAUD_WEIGHTS = {
  NO_DOCUMENTS: 35,
  LOW_RATINGS: 25,
  RAPID_NEGATIVE_REVIEWS: 20,
  USER_REPORTS: 20,
  INACTIVE_PROFILE: 15,
  NO_GOVT_ID: 15,
  REJECTED_VERIFICATION: 10,
};

/**
 * Detect rapid negative reviews in a time window
 */
function hasRapidNegativeReviews(ratings = [], windowDays = 7, threshold = 3) {
  const now = Date.now();
  const windowMs = windowDays * 24 * 60 * 60 * 1000;

  const recentNegative = ratings.filter(
    (r) => r.rating <= 2 && now - new Date(r.createdAt).getTime() <= windowMs
  );

  return recentNegative.length >= threshold;
}

/**
 * Check if profile has been inactive
 */
function isProfileInactive(lastActivityAt, thresholdDays = 120) {
  if (!lastActivityAt) return true;
  const daysSince = (Date.now() - new Date(lastActivityAt).getTime()) / (1000 * 60 * 60 * 24);
  return daysSince > thresholdDays;
}

/**
 * Main fraud detection function
 * @param {Object} ngo - NGO document
 * @returns {Object} { fraudScore, isFlagged, flagReason, indicators }
 */
function detectFraud(ngo) {
  let fraudScore = 0;
  const indicators = {
    noDocuments: false,
    lowRatings: false,
    inactiveProfile: false,
    duplicateSuspected: false,
    rapidNegativeReviews: false,
    userReported: false,
    noGovtId: false,
  };
  const reasons = [];

  // 1. No documents
  if (!ngo.documents || ngo.documents.length === 0) {
    fraudScore += FRAUD_WEIGHTS.NO_DOCUMENTS;
    indicators.noDocuments = true;
    reasons.push('No documents uploaded');
  }

  // 2. Low ratings (need minimum 3 reviews)
  if (ngo.ratingCount >= 3 && ngo.avgRating < 2.0) {
    fraudScore += FRAUD_WEIGHTS.LOW_RATINGS;
    indicators.lowRatings = true;
    reasons.push(`Low average rating: ${ngo.avgRating.toFixed(1)}/5`);
  }

  // 3. Rapid negative reviews
  if (hasRapidNegativeReviews(ngo.ratings)) {
    fraudScore += FRAUD_WEIGHTS.RAPID_NEGATIVE_REVIEWS;
    indicators.rapidNegativeReviews = true;
    reasons.push('Spike in negative reviews detected');
  }

  // 4. Inactive profile
  if (isProfileInactive(ngo.lastActivityAt)) {
    fraudScore += FRAUD_WEIGHTS.INACTIVE_PROFILE;
    indicators.inactiveProfile = true;
    reasons.push('Profile inactive for 6+ months');
  }

  // 5. Rejected verification
  if (ngo.verificationStatus === 'rejected') {
    fraudScore += FRAUD_WEIGHTS.REJECTED_VERIFICATION;
    reasons.push('Verification was rejected by admin');
  }

  // 6. User Reports
  if (ngo.reportCount >= 3) {
    fraudScore += FRAUD_WEIGHTS.USER_REPORTS;
    indicators.userReported = true;
    reasons.push(`High number of user reports (${ngo.reportCount})`);
  }

  // 7. No Government ID
  if (!ngo.govtId?.verified) {
    fraudScore += FRAUD_WEIGHTS.NO_GOVT_ID;
    indicators.noGovtId = true;
    reasons.push('Government ID not verified');
  }

  fraudScore = Math.min(fraudScore, 100);
  const isFlagged = fraudScore >= 50;
  const flagReason = isFlagged ? reasons.join('; ') : null;

  return {
    fraudScore: Math.round(fraudScore),
    isFlagged,
    flagReason,
    fraudIndicators: indicators,
  };
}

module.exports = { detectFraud };
