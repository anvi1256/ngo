/**
 * Trust Score Algorithm (weighted, 0–100)
 *
 * Component breakdown:
 *  - Verification Status  → 40 pts  (verified=40, pending=10, rejected=0)
 *  - Document Quality     → 20 pts  (based on count & types of docs)
 *  - User Ratings         → 20 pts  (avg rating scaled to 20)
 *  - Profile Completeness → 10 pts  (% of fields filled × 0.10)
 *  - Activity Score       → 10 pts  (recent activity bonus)
 *
 * Total max = 100
 */

const WEIGHTS = {
  VERIFICATION: 40,
  DOCUMENTS: 20,
  RATINGS: 20,
  COMPLETENESS: 10,
  ACTIVITY: 10,
};

/**
 * Calculate document score (0–20)
 * Premium docs (80G, FCRA, registration) worth more
 */
function calcDocumentScore(documents = []) {
  if (!documents || documents.length === 0) return 0;

  const premiumTypes = new Set(['registration', 'tax_exemption', '80g_certificate', 'fcra']);
  let score = 0;

  // Base score for having any documents
  score += Math.min(documents.length * 2, 8); // max 8 from quantity

  // Bonus for premium doc types
  const premiumCount = documents.filter((d) => premiumTypes.has(d.type)).length;
  score += Math.min(premiumCount * 3, 12); // max 12 from quality

  return Math.min(score, WEIGHTS.DOCUMENTS);
}

/**
 * Calculate rating score (0–20)
 */
function calcRatingScore(avgRating = 0, ratingCount = 0) {
  if (ratingCount === 0) return 0;

  // Credibility weight — need at least 5 ratings for full weight
  const credibilityFactor = Math.min(ratingCount / 5, 1);
  const ratingNormalized = ((avgRating - 1) / 4) * WEIGHTS.RATINGS; // scale 1–5 to 0–20

  return Math.round(ratingNormalized * credibilityFactor);
}

/**
 * Calculate profile completeness score (0–100 internally, normalized to 0–10)
 */
function calcCompletenessScore(ngo) {
  const fields = [
    ngo.description,
    ngo.category,
    ngo.contactEmail,
    ngo.phone,
    ngo.website,
    ngo.address?.city,
    ngo.address?.state,
    ngo.registrationNumber,
    ngo.foundedYear,
    ngo.pan,
    ngo.socialLinks?.facebook || ngo.socialLinks?.twitter || ngo.socialLinks?.instagram,
    ngo.teamSize,
    ngo.beneficiariesServed,
    ngo.tags?.length > 0,
  ];

  const filled = fields.filter(Boolean).length;
  const completeness = Math.round((filled / fields.length) * 100);

  return {
    completenessPercent: completeness,
    score: Math.round((completeness / 100) * WEIGHTS.COMPLETENESS),
  };
}

/**
 * Calculate activity score (0–10)
 * Considers both last activity date and post count
 */
function calcActivityScore(lastActivityAt, postCount = 0) {
  let score = 0;

  if (lastActivityAt) {
    const daysSinceActivity =
      (Date.now() - new Date(lastActivityAt).getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceActivity <= 30) score += Math.round(WEIGHTS.ACTIVITY * 0.7);      // 7 pts
    else if (daysSinceActivity <= 90) score += Math.round(WEIGHTS.ACTIVITY * 0.5); // 5 pts
    else if (daysSinceActivity <= 180) score += Math.round(WEIGHTS.ACTIVITY * 0.3); // 3 pts
  }

  // Bonus for posting regularly (social feed)
  if (postCount >= 10) score += 3;
  else if (postCount >= 5) score += 2;
  else if (postCount >= 1) score += 1;

  return Math.min(score, WEIGHTS.ACTIVITY);
}

/**
 * Verification score (0–40)
 */
function calcVerificationScore(verificationStatus) {
  if (verificationStatus === 'verified') return WEIGHTS.VERIFICATION;
  if (verificationStatus === 'pending') return 10;
  return 0; // rejected
}

/**
 * Calculate transparency score (0–100)
 */
function calcTransparencyScore(ngo) {
  let score = 0;

  // 1. Proof-based posts (40%) — 8 pts per proof post, up to 40
  score += Math.min((ngo.proofPostCount || 0) * 8, 40);

  // 2. Verified documents (30%) — 10 pts per verified doc, up to 30
  const verifiedDocs = (ngo.documents || []).filter(d => d.status === 'verified').length;
  score += Math.min(verifiedDocs * 10, 30);

  // 3. Regular updates (20%) — 4 pts per regular post, up to 20
  score += Math.min((ngo.postCount || 0) * 4, 20);

  // 4. Social links provided (10%)
  if (ngo.socialLinks?.facebook || ngo.socialLinks?.twitter || ngo.socialLinks?.instagram) {
    score += 10;
  }

  return Math.min(score, 100);
}

/**
 * Main trust score calculator
 * @param {Object} ngo - NGO document
 * @returns {Object} { trustScore, transparencyScore, profileCompleteness, breakdown }
 */
function calculateTrustScore(ngo) {
  const verificationScore = calcVerificationScore(ngo.verificationStatus);
  const documentScore = calcDocumentScore(ngo.documents);
  const ratingScore = calcRatingScore(ngo.avgRating, ngo.ratingCount);
  const { completenessPercent, score: completenessScore } = calcCompletenessScore(ngo);
  const activityScore = calcActivityScore(ngo.lastActivityAt, ngo.postCount || 0);

  const trustScore = Math.min(
    verificationScore + documentScore + ratingScore + completenessScore + activityScore,
    100
  );
  
  const transparencyScore = calcTransparencyScore(ngo);

  return {
    trustScore: Math.round(trustScore),
    transparencyScore: Math.round(transparencyScore),
    profileCompleteness: completenessPercent,
    breakdown: {
      verification: verificationScore,
      documents: documentScore,
      ratings: ratingScore,
      completeness: completenessScore,
      activity: activityScore,
    },
  };
}

module.exports = { calculateTrustScore };
