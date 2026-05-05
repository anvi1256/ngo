const Report = require('../../models/Report');
const NGO = require('../../models/NGO');
const { successResponse, errorResponse } = require('../../utils/pagination');

// @desc    User: Submit a report against an NGO
// @route   POST /api/v1/reports
// @access  Private (User)
exports.submitReport = async (req, res) => {
  try {
    const { ngoId, reason, description, evidence } = req.body;

    const ngo = await NGO.findById(ngoId);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    // Check if user already reported this NGO
    const existingReport = await Report.findOne({ reporterId: req.user.id, ngoId });
    if (existingReport) {
      return errorResponse(res, 'You have already submitted a report for this NGO. It is under review.', 400);
    }

    const report = await Report.create({
      reporterId: req.user.id,
      ngoId,
      reason,
      description,
      evidence: evidence || [],
    });

    // Increment NGO report count and recalculate badges/fraud score
    ngo.reportCount += 1;
    // We don't recalculate full scores here to save perf, but we can update badges.
    // The pre-save hook will recalculate trust badges in NGO model if we let it, but NGO model has no pre-save hook for badges yet.
    // Let's just update the count and save.
    await ngo.save();

    return successResponse(res, report, 'Report submitted successfully. Our team will review it.', 201);
  } catch (err) {
    if (err.code === 11000) {
      return errorResponse(res, 'You have already reported this NGO.', 400);
    }
    return errorResponse(res, err.message, 500);
  }
};

// @desc    User: Get my submitted reports
// @route   GET /api/v1/reports/mine
// @access  Private (User)
exports.getMyReports = async (req, res) => {
  try {
    const reports = await Report.find({ reporterId: req.user.id })
      .populate('ngoId', 'name category isFlagged verificationStatus')
      .sort('-createdAt');
    return successResponse(res, reports);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
