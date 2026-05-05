const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'NGO', required: true },
    amount: { type: Number, required: true, min: 1 }, // in INR
    currency: { type: String, default: 'INR' },
    message: { type: String, maxlength: 500 },
    isAnonymous: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'completed',
    },
    paymentMethod: {
      type: String,
      enum: ['upi', 'card', 'netbanking', 'wallet', 'demo'],
      default: 'demo',
    },
    transactionId: { type: String, unique: true, sparse: true },
    receiptUrl: String,
    taxBenefitEligible: { type: Boolean, default: false }, // 80G
  },
  { timestamps: true }
);

donationSchema.index({ ngo: 1 });
donationSchema.index({ donor: 1 });
donationSchema.index({ createdAt: -1 });
donationSchema.index({ status: 1 });

// Auto-generate transaction ID
donationSchema.pre('save', function (next) {
  if (!this.transactionId) {
    this.transactionId = 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Donation', donationSchema);
