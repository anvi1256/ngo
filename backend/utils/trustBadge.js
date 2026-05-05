/**
 * Trust Badge System
 *
 * Each NGO earns badges based on their current state.
 * Badges are purely computed — never manually assigned (except admin-flag).
 *
 * Available badges:
 *  - verified       → Admin-verified NGO
 *  - trusted        → trustScore ≥ 80
 *  - transparent    → transparencyScore ≥ 70
 *  - govt_verified  → Government ID (DARPAN) verified by admin
 *  - new            → Registered < 30 days ago
 *  - under_review   → Has ≥ 2 pending reports
 *  - flagged        → isFlagged === true
 */

const BADGES = {
  verified: {
    slug: 'verified',
    label: 'Verified NGO',
    icon: '✅',
    color: 'teal',
    description: 'This NGO has been officially verified by our admin team.',
    priority: 1,
  },
  trusted: {
    slug: 'trusted',
    label: 'Highly Trusted',
    icon: '🏆',
    color: 'amber',
    description: 'Trust score of 80 or above — backed by documents, ratings, and activity.',
    priority: 2,
  },
  transparent: {
    slug: 'transparent',
    label: 'Transparent',
    icon: '💎',
    color: 'blue',
    description: 'Regularly posts fund usage updates and impact reports.',
    priority: 3,
  },
  govt_verified: {
    slug: 'govt_verified',
    label: 'Govt. Registered',
    icon: '🏛️',
    color: 'indigo',
    description: 'Government registration (DARPAN ID) verified.',
    priority: 4,
  },
  new: {
    slug: 'new',
    label: 'New NGO',
    icon: '🌱',
    color: 'green',
    description: 'Recently joined the platform. Encourage them to complete their profile.',
    priority: 6,
  },
  under_review: {
    slug: 'under_review',
    label: 'Under Review',
    icon: '⚠️',
    color: 'orange',
    description: 'This NGO has received user reports and is under admin review.',
    priority: 5,
  },
  flagged: {
    slug: 'flagged',
    label: 'Flagged',
    icon: '🚨',
    color: 'red',
    description: 'This NGO has been flagged due to suspicious activity or fraud indicators.',
    priority: 0, // highest priority — show first
  },
};

/**
 * Compute trust badges for an NGO document
 * @param {Object} ngo - NGO mongoose document or plain object
 * @returns {Array} Array of badge objects sorted by priority
 */
function computeTrustBadges(ngo) {
  const earned = [];
  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  // Flagged (always show first if applicable)
  if (ngo.isFlagged) {
    earned.push(BADGES.flagged);
  }

  // Verified
  if (ngo.verificationStatus === 'verified') {
    earned.push(BADGES.verified);
  }

  // Highly trusted
  if ((ngo.trustScore || 0) >= 80) {
    earned.push(BADGES.trusted);
  }

  // Transparent
  if ((ngo.transparencyScore || 0) >= 70) {
    earned.push(BADGES.transparent);
  }

  // Government verified
  if (ngo.govtId?.verified === true) {
    earned.push(BADGES.govt_verified);
  }

  // Under review (≥2 pending reports)
  if ((ngo.reportCount || 0) >= 2 && !ngo.isFlagged) {
    earned.push(BADGES.under_review);
  }

  // New (registered within 30 days)
  if (ngo.createdAt && now - new Date(ngo.createdAt).getTime() < thirtyDaysMs) {
    earned.push(BADGES.new);
  }

  // Sort by priority (lower number = more important)
  return earned.sort((a, b) => a.priority - b.priority);
}

module.exports = { computeTrustBadges, BADGES };
