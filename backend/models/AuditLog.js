const mongoose = require('mongoose');

/**
 * Audit Log — tracks every significant admin action
 */
const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    adminName: { type: String }, // denormalized for quick display
    action: {
      type: String,
      required: true,
      enum: [
        'VERIFY_NGO',
        'REJECT_NGO',
        'FLAG_NGO',
        'UNFLAG_NGO',
        'DELETE_NGO',
        'VERIFY_DOCUMENT',
        'REJECT_DOCUMENT',
        'RESOLVE_REPORT',
        'DISMISS_REPORT',
        'BAN_USER',
        'UPDATE_PLATFORM_SETTINGS',
      ],
    },
    targetType: {
      type: String,
      enum: ['NGO', 'User', 'Document', 'Report'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    targetName: { type: String }, // NGO name, user email, etc.
    details: { type: mongoose.Schema.Types.Mixed }, // extra context (note, old/new status, etc.)
    ip: { type: String },
    userAgent: { type: String },
  },
  { timestamps: true }
);

auditLogSchema.index({ adminId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
