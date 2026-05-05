const express = require('express');
const router = express.Router();
const {
  getNGOs, getNearbyNGOs, getNGOById,
  createNGO, updateNGO, deleteNGO,
  uploadDocuments, uploadGalleryImages, getNGODashboard,
} = require('../../controllers/v1/ngoController');
const { protect, authorize } = require('../../middleware/auth');
const upload = require('../../middleware/upload');

// Public routes
router.get('/', getNGOs);
router.get('/nearby', getNearbyNGOs);
router.get('/:id', getNGOById);

// Protected routes
router.post('/', protect, authorize('ngo', 'admin'), createNGO);
router.put('/:id', protect, authorize('ngo', 'admin'), updateNGO);
router.delete('/:id', protect, authorize('admin'), deleteNGO);

// Document upload — NGO role uploads their own docs
router.post('/:id/documents', protect, authorize('ngo', 'admin'), upload.array('documents', 5), uploadDocuments);

// Gallery upload — NGO role uploads social work images
router.post('/:id/gallery', protect, authorize('ngo', 'admin'), upload.array('images', 10), uploadGalleryImages);

// NGO dashboard
router.get('/:id/dashboard', protect, authorize('ngo', 'admin'), getNGODashboard);

module.exports = router;
