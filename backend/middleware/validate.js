const { body, validationResult } = require('express-validator');

/**
 * Middleware to return 422 with formatted validation errors
 */
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// =====================
// AUTH VALIDATORS
// =====================
const validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }),
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  body('role').optional().isIn(['user', 'ngo', 'admin']).withMessage('Invalid role'),
  handleValidation,
];

const validateLogin = [
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password required'),
  handleValidation,
];

// =====================
// NGO VALIDATORS
// =====================
const validateNGOCreate = [
  body('name').trim().notEmpty().withMessage('NGO name is required').isLength({ max: 200 }),
  body('description').trim().notEmpty().withMessage('Description required').isLength({ max: 3000 }),
  body('category').notEmpty().withMessage('Category required').isIn([
    'Education', 'Healthcare', 'Environment', 'Women Empowerment',
    'Child Welfare', 'Animal Welfare', 'Disaster Relief', 'Food & Hunger',
    'Rural Development', 'Arts & Culture', 'Other',
  ]).withMessage('Invalid category'),
  body('address.city').trim().notEmpty().withMessage('City is required'),
  body('address.state').trim().notEmpty().withMessage('State is required'),
  body('contactEmail').optional().isEmail().withMessage('Valid contact email required'),
  handleValidation,
];

// =====================
// REVIEW VALIDATORS
// =====================
const validateReview = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment too long'),
  handleValidation,
];

// =====================
// REPORT VALIDATORS
// =====================
const validateReport = [
  body('reason').notEmpty().withMessage('Reason is required').isIn([
    'fraud', 'fake_ngo', 'misleading_info', 'inactive',
    'suspicious_documents', 'misuse_of_funds', 'other',
  ]).withMessage('Invalid report reason'),
  body('description').optional().trim().isLength({ max: 1000 }),
  handleValidation,
];

// =====================
// POST VALIDATORS
// =====================
const validatePost = [
  body('content').trim().notEmpty().withMessage('Post content required').isLength({ max: 2000 }),
  body('postType').optional().isIn([
    'update', 'event', 'milestone', 'appeal', 'report', 'fund_usage', 'impact_report', 'event_proof',
  ]).withMessage('Invalid post type'),
  handleValidation,
];

module.exports = {
  validateRegister,
  validateLogin,
  validateNGOCreate,
  validateReview,
  validateReport,
  validatePost,
  handleValidation,
};
