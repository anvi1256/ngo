const express = require('express');
const router = express.Router();
const { addReview, deleteReview } = require('../../controllers/v1/reviewController');
const { protect, authorize } = require('../../middleware/auth');

router.post('/:ngoId', protect, addReview);
router.delete('/:ngoId/:reviewId', protect, authorize('user', 'admin'), deleteReview);

module.exports = router;
