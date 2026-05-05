const Donation = require('../../models/Donation');
const NGO = require('../../models/NGO');
const { getPagination, paginatedResponse, successResponse, errorResponse } = require('../../utils/pagination');

// @desc    Make a donation to an NGO
// @route   POST /api/v1/donations
// @access  Private (user)
exports.makeDonation = async (req, res) => {
  try {
    const { ngoId, amount, message, isAnonymous, paymentMethod = 'demo' } = req.body;

    if (!ngoId || !amount || amount < 1) {
      return errorResponse(res, 'NGO ID and valid amount are required', 400);
    }

    const ngo = await NGO.findById(ngoId);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);
    if (ngo.verificationStatus !== 'verified') {
      return errorResponse(res, 'Donations only accepted for verified NGOs', 400);
    }

    const donation = await Donation.create({
      donor: req.user.id,
      ngo: ngoId,
      amount,
      message,
      isAnonymous,
      paymentMethod,
      taxBenefitEligible: !!ngo.pan, // 80G eligible if NGO has PAN
      status: 'completed',
    });

    // Update NGO donation summary
    await NGO.findByIdAndUpdate(ngoId, {
      $inc: {
        'donations.totalDonations': 1,
        'donations.totalAmount': amount,
        'donations.donorCount': 1,
      },
      $set: { 'donations.lastDonationAt': new Date(), lastActivityAt: new Date() },
    });

    return successResponse(res, {
      donation,
      message: 'Donation successful! Thank you for your contribution.',
      transactionId: donation.transactionId,
    }, 'Donation successful', 201);
  } catch (err) {
    console.error('makeDonation error:', err);
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get user's donation history
// @route   GET /api/v1/donations/my
// @access  Private (user)
exports.getMyDonations = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [donations, total] = await Promise.all([
      Donation.find({ donor: req.user.id })
        .populate('ngo', 'name category verificationStatus')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      Donation.countDocuments({ donor: req.user.id }),
    ]);
    return res.json(paginatedResponse(donations, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get NGO's received donations (NGO dashboard)
// @route   GET /api/v1/donations/ngo/:ngoId
// @access  Private (ngo owner or admin)
exports.getNGODonations = async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.ngoId);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    if (req.user.role === 'ngo' && ngo.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized', 403);
    }

    const { page, limit, skip } = getPagination(req.query);
    const [donations, total] = await Promise.all([
      Donation.find({ ngo: req.params.ngoId, status: 'completed' })
        .populate('donor', 'name email')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit),
      Donation.countDocuments({ ngo: req.params.ngoId, status: 'completed' }),
    ]);

    // Summary
    const summary = await Donation.aggregate([
      { $match: { ngo: ngo._id, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    return res.json({
      ...paginatedResponse(donations, total, page, limit),
      summary: summary[0] || { total: 0, count: 0 },
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
