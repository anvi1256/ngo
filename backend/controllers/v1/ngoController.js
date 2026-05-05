const NGO = require('../../models/NGO');
const { calculateTrustScore } = require('../../utils/trustScore');
const { detectFraud } = require('../../utils/fraudDetection');
const { computeTrustBadges } = require('../../utils/trustBadge');
const { getPagination, paginatedResponse, successResponse, errorResponse } = require('../../utils/pagination');
const path = require('path');

// Helper: recalculate and save trust/fraud scores
async function recalcScores(ngo) {
  const { trustScore, transparencyScore, profileCompleteness, breakdown } = calculateTrustScore(ngo);
  const { fraudScore, isFlagged, flagReason, fraudIndicators } = detectFraud(ngo);

  ngo.trustScore = trustScore;
  ngo.transparencyScore = transparencyScore;
  ngo.profileCompleteness = profileCompleteness;
  ngo.fraudScore = fraudScore;
  ngo.isFlagged = isFlagged;
  ngo.fraudIndicators = fraudIndicators;
  if (isFlagged) {
    ngo.flagReason = flagReason;
    ngo.flaggedAt = new Date();
  } else {
    ngo.flagReason = undefined;
    ngo.flaggedAt = undefined;
  }
  
  ngo.trustBadges = computeTrustBadges(ngo);
  return ngo;
}

// @desc    Get all NGOs (paginated, filtered)
// @route   GET /api/v1/ngos
// @access  Public
exports.getNGOs = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { category, verificationStatus, isFlagged, search, minTrustScore, sortBy = '-trustScore' } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (isFlagged !== undefined) filter.isFlagged = isFlagged === 'true';
    if (minTrustScore) filter.trustScore = { $gte: Number(minTrustScore) };

    // Full-text search
    if (search) {
      filter.$text = { $search: search };
    }

    const [ngos, total] = await Promise.all([
      NGO.find(filter)
        .select('-ratings -documents -gallery')
        .sort(sortBy)
        .skip(skip)
        .limit(limit)
        .lean(),
      NGO.countDocuments(filter),
    ]);

    return res.json(paginatedResponse(ngos, total, page, limit));
  } catch (err) {
    console.error('getNGOs error:', err);
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get nearby NGOs (geospatial)
// @route   GET /api/v1/ngos/nearby
// @access  Public
// Query: lat, lng, radius (km, default 10), category, verificationStatus, page, limit
exports.getNearbyNGOs = async (req, res) => {
  try {
    const { lat, lng, radius = 10, category, verificationStatus, page, limit, skip } = {
      ...req.query,
      ...getPagination(req.query),
    };

    if (!lat || !lng) {
      return errorResponse(res, 'lat and lng query params are required', 400);
    }

    const radiusInMeters = parseFloat(radius) * 1000;

    const geoFilter = {
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: radiusInMeters,
        },
      },
    };

    if (category) geoFilter.category = category;
    if (verificationStatus) geoFilter.verificationStatus = verificationStatus;

    const { page: p, limit: l, skip: s } = getPagination(req.query);

    const [ngos, total] = await Promise.all([
      NGO.find(geoFilter).select('-ratings -documents').skip(s).limit(l).lean(),
      NGO.countDocuments(geoFilter),
    ]);

    return res.json(paginatedResponse(ngos, total, p, l));
  } catch (err) {
    console.error('getNearbyNGOs error:', err);
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get single NGO
// @route   GET /api/v1/ngos/:id
// @access  Public
exports.getNGOById = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.id)
      .populate('ratings.userId', 'name')
      .populate('verifiedBy', 'name email')
      .populate('owner', 'name email');

    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    // Public endpoint: only return verified gallery images
    if (ngo.gallery) {
      ngo.gallery = ngo.gallery.filter(img => img.status === 'verified');
    }

    return successResponse(res, ngo);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Create NGO (NGO role self-registers their NGO)
// @route   POST /api/v1/ngos
// @access  Private (ngo, admin)
exports.createNGO = async (req, res) => {
  try {
    const body = { ...req.body, owner: req.user.id };

    // Default coordinates if not provided
    if (!body.location) {
      body.location = { type: 'Point', coordinates: [0, 0] };
    }

    const ngo = new NGO(body);
    await recalcScores(ngo);
    await ngo.save();

    // Attach ngoId to user profile if role is ngo
    if (req.user.role === 'ngo') {
      const User = require('../../models/User');
      await User.findByIdAndUpdate(req.user.id, {
        'ngoProfile.ngoId': ngo._id,
      });
    }

    return successResponse(res, ngo, 'NGO created successfully', 201);
  } catch (err) {
    console.error('createNGO error:', err);
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Update NGO
// @route   PUT /api/v1/ngos/:id
// @access  Private (ngo owner or admin)
exports.updateNGO = async (req, res) => {
  try {
    let ngo = await NGO.findById(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    // Ownership check
    if (req.user.role === 'ngo' && ngo.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized to update this NGO', 403);
    }

    // Don't allow NGO to change verificationStatus directly
    const allowedFields = { ...req.body };
    if (req.user.role === 'ngo') {
      delete allowedFields.verificationStatus;
      delete allowedFields.trustScore;
      delete allowedFields.fraudScore;
      delete allowedFields.isFlagged;
    }

    Object.assign(ngo, allowedFields);
    ngo.lastActivityAt = new Date();
    await recalcScores(ngo);
    await ngo.save();

    return successResponse(res, ngo, 'NGO updated');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Delete NGO
// @route   DELETE /api/v1/ngos/:id
// @access  Private (admin only)
exports.deleteNGO = async (req, res) => {
  try {
    const ngo = await NGO.findByIdAndDelete(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);
    return successResponse(res, null, 'NGO deleted');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Upload documents (NGO role)
// @route   POST /api/v1/ngos/:id/documents
// @access  Private (ngo owner or admin)
exports.uploadDocuments = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    // NGO ownership check
    if (req.user.role === 'ngo' && ngo.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized', 403);
    }

    if (!req.files || req.files.length === 0) {
      return errorResponse(res, 'No files uploaded', 400);
    }

    const { docType = 'other' } = req.body;

    const newDocs = req.files.map((file) => ({
      name: file.originalname,
      url: `/uploads/${req.params.id}/${file.filename}`,
      type: docType,
      uploadedBy: req.user.id,
      size: file.size,
    }));

    ngo.documents.push(...newDocs);
    ngo.lastActivityAt = new Date();
    await recalcScores(ngo);
    await ngo.save();

    return successResponse(res, ngo.documents, 'Documents uploaded successfully');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Upload social work gallery images (NGO role)
// @route   POST /api/v1/ngos/:id/gallery
// @access  Private (ngo owner)
exports.uploadGalleryImages = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    if (req.user.role === 'ngo' && ngo.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized', 403);
    }

    if (!req.files || req.files.length === 0) {
      return errorResponse(res, 'No images uploaded', 400);
    }

    const { caption = '' } = req.body;

    const newImages = req.files.map((file) => ({
      url: `/uploads/${req.params.id}/${file.filename}`,
      caption: caption,
      uploadedBy: req.user.id,
    }));

    ngo.gallery.push(...newImages);
    ngo.lastActivityAt = new Date();
    await ngo.save();

    return successResponse(res, ngo.gallery, 'Gallery images uploaded successfully');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get NGO's own dashboard data
// @route   GET /api/v1/ngos/:id/dashboard
// @access  Private (ngo owner)
exports.getNGODashboard = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    if (req.user.role === 'ngo' && ngo.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized', 403);
    }

    const { trustScore, transparencyScore, profileCompleteness, breakdown } = calculateTrustScore(ngo);
    const { fraudScore, isFlagged, fraudIndicators } = detectFraud(ngo);

    return successResponse(res, {
      ngo,
      analytics: {
        trustScore,
        transparencyScore,
        profileCompleteness,
        breakdown,
        fraudScore,
        isFlagged,
        fraudIndicators,
        totalDonations: ngo.donations?.totalDonations || 0,
        totalAmount: ngo.donations?.totalAmount || 0,
        donorCount: ngo.donations?.donorCount || 0,
        ratingCount: ngo.ratingCount,
        avgRating: ngo.avgRating,
      },
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
