const express = require('express');
const { protect } = require('../../middleware/auth');
const { validateReport } = require('../../middleware/validate');
const { submitReport, getMyReports } = require('../../controllers/v1/reportController');

const router = express.Router();

router.use(protect);

router.post('/', validateReport, submitReport);
router.get('/mine', getMyReports);

module.exports = router;
