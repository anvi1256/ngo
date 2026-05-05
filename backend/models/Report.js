const mongoose = require('mongoose');

/**
 * User-submitted report against an NGO
 */
const reportSchema = new mongoose.Schema(
  {
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      enum: [
        'fraud',
        'fake_ngo',
        'misleading_info',
        'inactive',
        'suspicious_documents',
        'misuse_of_funds',
        'other',
      ],
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      trim: true,
    },
    evidence: [{ type: String }], // URLs or file paths
    status: {
      type: String,
      enum: ['pending', 'under_review', 'resolved', 'dismissed'],
      default: 'pending',
    },
    adminNote: { type: String },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

reportSchema.index({ ngoId: 1, status: 1 });
reportSchema.index({ reporterId: 1 });
reportSchema.index({ status: 1, createdAt: -1 });
// Prevent duplicate reports from same user for same NGO
reportSchema.index({ reporterId: 1, ngoId: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);
