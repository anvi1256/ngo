const express = require('express');
const router = express.Router();
const {
  createPost, getNGOPosts, getGlobalFeed,
  toggleLike, addComment, deletePost,
} = require('../../controllers/v1/postController');
const { protect, authorize } = require('../../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Posts upload dir
const postsDir = path.join(__dirname, '../../uploads/posts');
if (!fs.existsSync(postsDir)) fs.mkdirSync(postsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, postsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `post-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const mediaFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only images and videos are allowed'), false);
};

const uploadMedia = multer({ storage, fileFilter: mediaFilter, limits: { fileSize: 50 * 1024 * 1024, files: 4 } });

// Public routes
router.get('/', getGlobalFeed);
router.get('/:ngoId', getNGOPosts);

// Protected routes
router.post('/', protect, authorize('ngo', 'admin'), uploadMedia.array('media', 4), createPost);
router.post('/:id/like', protect, toggleLike);
router.post('/:id/comments', protect, addComment);
router.delete('/:id', protect, authorize('ngo', 'admin'), deletePost);

module.exports = router;
