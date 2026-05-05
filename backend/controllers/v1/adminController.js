const NGO = require('../../models/NGO');
const User = require('../../models/User');
const Donation = require('../../models/Donation');
const AuditLog = require('../../models/AuditLog');
const Report = require('../../models/Report');
const { calculateTrustScore } = require('../../utils/trustScore');
const { detectFraud } = require('../../utils/fraudDetection');
const { computeTrustBadges } = require('../../utils/trustBadge');
const sendEmail = require('../../utils/sendEmail');
const { getPagination, paginatedResponse, successResponse, errorResponse } = require('../../utils/pagination');

// Helper for consistent audit logging
const logAction = async (req, action, targetType, targetId, details = {}) => {
  try {
    await AuditLog.create({
      adminId: req.user.id,
      adminName: req.user.name,
      action,
      targetType,
      targetId,
      details,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
  } catch (err) {
    console.error('AuditLog Error:', err);
  }
};

// @desc    Admin: Get all NGOs with full data
// @route   GET /api/v1/admin/ngos
// @access  Private (admin)
exports.getAllNGOs = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { verificationStatus, isFlagged, category } = req.query;

    const filter = {};
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (isFlagged !== undefined) filter.isFlagged = isFlagged === 'true';
    if (category) filter.category = category;

    const [ngos, total] = await Promise.all([
      NGO.find(filter).populate('owner', 'name email').sort('-createdAt').skip(skip).limit(limit),
      NGO.countDocuments(filter),
    ]);

    return res.json(paginatedResponse(ngos, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Approve or reject verification
// @route   PATCH /api/v1/admin/ngos/:id/verify
// @access  Private (admin)
exports.updateVerification = async (req, res) => {
  try {
    const { status, note } = req.body;

    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return errorResponse(res, 'Status must be verified, rejected, or pending', 400);
    }

    const ngo = await NGO.findById(req.params.id).populate('owner', 'name email');
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    ngo.verificationStatus = status;
    ngo.verificationNote = note || '';
    if (status === 'verified') {
      ngo.verifiedAt = new Date();
      ngo.verifiedBy = req.user.id;
    } else {
      ngo.verifiedAt = undefined;
    }
    ngo.lastActivityAt = new Date();

    // Recalculate scores after verification change
    const { trustScore, transparencyScore, profileCompleteness } = calculateTrustScore(ngo);
    const { fraudScore, isFlagged: newIsFlagged, flagReason, fraudIndicators } = detectFraud(ngo);
    ngo.trustScore = trustScore;
    ngo.transparencyScore = transparencyScore;
    ngo.profileCompleteness = profileCompleteness;
    ngo.fraudScore = fraudScore;
    ngo.isFlagged = newIsFlagged;
    ngo.fraudIndicators = fraudIndicators;
    if (newIsFlagged) { ngo.flagReason = flagReason; ngo.flaggedAt = new Date(); }
    
    ngo.trustBadges = computeTrustBadges(ngo);

    await ngo.save();
    
    // Send email notification to NGO Owner
    if (ngo.owner && ngo.owner.email && status !== 'pending') {
      await sendEmail({
        to: ngo.owner.email,
        subject: `Your NGO Account is now ${status.toUpperCase()}`,
        html: `<h2>Hello ${ngo.owner.name},</h2>
               <p>The verification status of your NGO, <strong>${ngo.name}</strong>, has been updated to <strong>${status}</strong>.</p>
               ${note ? `<p><strong>Admin Note:</strong> ${note}</p>` : ''}
               <p>Please log in to the platform for more details.</p>`,
      });
    }

    await logAction(req, status === 'verified' ? 'VERIFY_NGO' : status === 'rejected' ? 'REJECT_NGO' : 'UPDATE_PLATFORM_SETTINGS', 'NGO', ngo._id, { status, note });

    return successResponse(res, ngo, `NGO verification ${status}`);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Delete NGO
// @route   DELETE /api/v1/admin/ngos/:id
// @access  Private (admin)
exports.deleteNGO = async (req, res) => {
  try {
    const ngo = await NGO.findByIdAndDelete(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);
    // Also delete associated donations
    await Donation.deleteMany({ ngo: req.params.id });
    
    await logAction(req, 'DELETE_NGO', 'NGO', ngo._id, { ngoName: ngo.name });
    
    return successResponse(res, null, 'NGO and associated data deleted');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Flag/unflag NGO manually
// @route   PATCH /api/v1/admin/ngos/:id/flag
// @access  Private (admin)
exports.toggleFlag = async (req, res) => {
  try {
    const { isFlagged, flagReason } = req.body;
    const ngo = await NGO.findById(req.params.id);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    ngo.isFlagged = isFlagged;
    ngo.flagReason = isFlagged ? (flagReason || 'Flagged by admin') : undefined;
    ngo.flaggedAt = isFlagged ? new Date() : undefined;
    ngo.trustBadges = computeTrustBadges(ngo);

    await ngo.save();
    
    await logAction(req, isFlagged ? 'FLAG_NGO' : 'UNFLAG_NGO', 'NGO', ngo._id, { reason: flagReason });
    
    return successResponse(res, ngo, isFlagged ? 'NGO flagged' : 'NGO unflagged');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Platform statistics
// @route   GET /api/v1/admin/stats
// @access  Private (admin)
exports.getStats = async (req, res) => {
  try {
    const [
      totalNGOs,
      verifiedNGOs,
      pendingNGOs,
      rejectedNGOs,
      flaggedNGOs,
      totalUsers,
      totalDonationResult,
      recentNGOs,
    ] = await Promise.all([
      NGO.countDocuments(),
      NGO.countDocuments({ verificationStatus: 'verified' }),
      NGO.countDocuments({ verificationStatus: 'pending' }),
      NGO.countDocuments({ verificationStatus: 'rejected' }),
      NGO.countDocuments({ isFlagged: true }),
      User.countDocuments(),
      Donation.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      NGO.find().sort('-createdAt').limit(5).select('name verificationStatus trustScore category createdAt'),
    ]);

    const totalDonationAmount = totalDonationResult[0]?.total || 0;

    return successResponse(res, {
      ngos: { total: totalNGOs, verified: verifiedNGOs, pending: pendingNGOs, rejected: rejectedNGOs, flagged: flaggedNGOs },
      users: { total: totalUsers },
      donations: { totalAmount: totalDonationAmount },
      recentNGOs,
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Get all users
// @route   GET /api/v1/admin/users
// @access  Private (admin)
exports.getUsers = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [users, total] = await Promise.all([
      User.find().select('-password').skip(skip).limit(limit).sort('-createdAt'),
      User.countDocuments(),
    ]);
    return res.json(paginatedResponse(users, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Verify/Reject a single document
// @route   PATCH /api/v1/admin/ngos/:id/documents/:docId/verify
// @access  Private (admin)
exports.verifyDocument = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return errorResponse(res, 'Status must be verified, rejected, or pending', 400);
    }

    const ngo = await NGO.findById(req.params.id).populate('owner', 'name email');
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    const doc = ngo.documents.id(req.params.docId);
    if (!doc) return errorResponse(res, 'Document not found', 404);

    doc.status = status;
    doc.adminNote = adminNote;
    if (status === 'verified') {
      doc.verifiedAt = new Date();
      doc.verifiedBy = req.user.id;
    }

    // Recalculate scores
    const { trustScore, transparencyScore } = calculateTrustScore(ngo);
    ngo.trustScore = trustScore;
    ngo.transparencyScore = transparencyScore;
    ngo.trustBadges = computeTrustBadges(ngo);

    await ngo.save();
    
    // Send email notification to NGO Owner
    if (ngo.owner && ngo.owner.email && status !== 'pending') {
      await sendEmail({
        to: ngo.owner.email,
        subject: `Document Verification Update: ${doc.name}`,
        html: `<h2>Hello ${ngo.owner.name},</h2>
               <p>The verification status of your document <strong>${doc.name}</strong> has been updated to <strong>${status}</strong>.</p>
               ${adminNote ? `<p><strong>Admin Note:</strong> ${adminNote}</p>` : ''}
               <p>Log in to view or re-upload documents if necessary.</p>`,
      });
    }

    await logAction(req, status === 'verified' ? 'VERIFY_DOCUMENT' : 'REJECT_DOCUMENT', 'Document', doc._id, { status, docName: doc.name, docType: doc.type });
    
    return successResponse(res, doc, `Document ${status}`);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Get all audit logs
// @route   GET /api/v1/admin/audit-logs
// @access  Private (admin)
exports.getAuditLogs = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [logs, total] = await Promise.all([
      AuditLog.find().skip(skip).limit(limit).sort('-createdAt'),
      AuditLog.countDocuments()
    ]);
    return res.json(paginatedResponse(logs, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Get all reports
// @route   GET /api/v1/admin/reports
// @access  Private (admin)
exports.getReports = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [reports, total] = await Promise.all([
      Report.find()
        .populate('ngoId', 'name isFlagged category')
        .populate('reporterId', 'name email')
        .skip(skip)
        .limit(limit)
        .sort('-createdAt'),
      Report.countDocuments()
    ]);
    return res.json(paginatedResponse(reports, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Resolve a report
// @route   PATCH /api/v1/admin/reports/:id
// @access  Private (admin)
exports.resolveReport = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['resolved', 'dismissed', 'under_review'].includes(status)) {
      return errorResponse(res, 'Invalid status', 400);
    }

    const report = await Report.findById(req.params.id).populate('reporterId', 'name email');
    if (!report) return errorResponse(res, 'Report not found', 404);

    report.status = status;
    report.adminNote = adminNote;
    if (status === 'resolved' || status === 'dismissed') {
      report.resolvedAt = new Date();
      report.resolvedBy = req.user.id;
    }

    await report.save();
    
    // Notify the user who reported
    if (report.reporterId && report.reporterId.email && (status === 'resolved' || status === 'dismissed')) {
      await sendEmail({
        to: report.reporterId.email,
        subject: `Update on your Report against an NGO`,
        html: `<h2>Hello ${report.reporterId.name},</h2>
               <p>Your report has been marked as <strong>${status}</strong> by our admin team.</p>
               ${adminNote ? `<p><strong>Admin Note:</strong> ${adminNote}</p>` : ''}
               <p>Thank you for helping us maintain a safe platform!</p>`,
      });
    }
    
    await logAction(req, status === 'dismissed' ? 'DISMISS_REPORT' : 'RESOLVE_REPORT', 'Report', report._id, { status, ngoId: report.ngoId });
    
    // Also recalculate NGO trust badges in case reportCount changes badge logic (via under_review state)
    // Actually the report count is already on NGO, but finding NGO to update it:
    if (status === 'resolved' || status === 'dismissed') {
      const ngo = await NGO.findById(report.ngoId);
      if (ngo) {
        ngo.reportCount = Math.max(0, ngo.reportCount - 1);
        ngo.trustBadges = computeTrustBadges(ngo);
        await ngo.save();
      }
    }

    return successResponse(res, report, `Report ${status}`);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Get all pending gallery images
// @route   GET /api/v1/admin/gallery/pending
// @access  Private (admin)
exports.getPendingGalleryImages = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);

    // Use aggregation to find NGOs that have pending images and unwind them
    const pendingImagesPipeline = [
      { $unwind: '$gallery' },
      { $match: { 'gallery.status': 'pending' } },
      { $sort: { 'gallery.uploadedAt': -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          ngoId: '$_id',
          ngoName: '$name',
          imageId: '$gallery._id',
          url: '$gallery.url',
          caption: '$gallery.caption',
          uploadedAt: '$gallery.uploadedAt',
        }
      }
    ];

    const pendingImagesCountPipeline = [
      { $unwind: '$gallery' },
      { $match: { 'gallery.status': 'pending' } },
      { $count: 'total' }
    ];

    const [images, countResult] = await Promise.all([
      NGO.aggregate(pendingImagesPipeline),
      NGO.aggregate(pendingImagesCountPipeline)
    ]);

    const total = countResult[0]?.total || 0;
    
    return res.json(paginatedResponse(images, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Admin: Verify/Reject a single gallery image
// @route   PATCH /api/v1/admin/ngos/:id/gallery/:imageId/verify
// @access  Private (admin)
exports.verifyGalleryImage = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return errorResponse(res, 'Status must be verified, rejected, or pending', 400);
    }

    const ngo = await NGO.findById(req.params.id).populate('owner', 'name email');
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    const image = ngo.gallery.id(req.params.imageId);
    if (!image) return errorResponse(res, 'Gallery image not found', 404);

    image.status = status;
    image.adminNote = adminNote;
    if (status === 'verified') {
      image.verifiedAt = new Date();
      image.verifiedBy = req.user.id;
    }

    // Trust calculation doesn't explicitly rely on gallery size, but we recalculate anyway as a best practice
    const { trustScore, transparencyScore } = calculateTrustScore(ngo);
    ngo.trustScore = trustScore;
    ngo.transparencyScore = transparencyScore;
    ngo.trustBadges = computeTrustBadges(ngo);

    await ngo.save();
    
    // Notify NGO owner if rejected and note provided
    if (ngo.owner && ngo.owner.email && status === 'rejected' && adminNote) {
      await sendEmail({
        to: ngo.owner.email,
        subject: `Gallery Image Update: Moderation Notice`,
        html: `<h2>Hello ${ngo.owner.name},</h2>
               <p>A recent image uploaded to your social work gallery was <strong>${status}</strong>.</p>
               <p><strong>Admin Note:</strong> ${adminNote}</p>
               <p>Please review our content policy to ensure your images meet platform standards.</p>`,
      });
    }

    await logAction(req, status === 'verified' ? 'VERIFY_GALLERY' : 'REJECT_GALLERY', 'Gallery', image._id, { status, url: image.url });
    
    return successResponse(res, image, `Gallery image ${status}`);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
