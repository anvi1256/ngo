const express = require('express');
const router = express.Router();
const {
  getAllNGOs, updateVerification, deleteNGO,
  toggleFlag, getStats, getUsers,
  verifyDocument, getAuditLogs, getReports, resolveReport,
  getPendingGalleryImages, verifyGalleryImage
} = require('../../controllers/v1/adminController');
const { protect, authorize } = require('../../middleware/auth');

// All admin routes require admin role
router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/ngos', getAllNGOs);
router.get('/users', getUsers);
router.patch('/ngos/:id/verify', updateVerification);
router.patch('/ngos/:id/flag', toggleFlag);
router.delete('/ngos/:id', deleteNGO);
router.patch('/ngos/:id/documents/:docId/verify', verifyDocument);
router.get('/audit-logs', getAuditLogs);
router.get('/reports', getReports);
router.patch('/reports/:id', resolveReport);
router.get('/gallery/pending', getPendingGalleryImages);
router.patch('/ngos/:id/gallery/:imageId/verify', verifyGalleryImage);

module.exports = router;
