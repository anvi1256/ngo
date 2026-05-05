const express = require('express');
const router = express.Router();
const { makeDonation, getMyDonations, getNGODonations } = require('../../controllers/v1/donationController');
const { protect, authorize } = require('../../middleware/auth');

router.post('/', protect, makeDonation);
router.get('/my', protect, getMyDonations);
router.get('/ngo/:ngoId', protect, authorize('ngo', 'admin'), getNGODonations);

module.exports = router;
