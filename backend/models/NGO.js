const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, maxlength: 1000, trim: true },
    isVerifiedDonor: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const documentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    type: {
      type: String,
      enum: ['registration', 'tax_exemption', '80g_certificate', 'fcra', 'annual_report', 'other'],
      default: 'other',
    },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Per-document verification status (replaces isVerified bool)
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    adminNote: { type: String },  // reason for rejection, etc.
    verifiedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    size: Number,
  },
  { timestamps: true }
);

const donationSummarySchema = new mongoose.Schema({
  totalDonations: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 }, // in INR paisa/cents
  donorCount: { type: Number, default: 0 },
  lastDonationAt: Date,
  monthlyBreakdown: [
    {
      month: String, // e.g. "2024-01"
      amount: Number,
      count: Number,
    },
  ],
});

const ngoSchema = new mongoose.Schema(
  {
    // Core Info
    name: {
      type: String,
      required: [true, 'NGO name is required'],
      trim: true,
      maxlength: [200, 'Name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Education',
        'Healthcare',
        'Environment',
        'Women Empowerment',
        'Child Welfare',
        'Animal Welfare',
        'Disaster Relief',
        'Food & Hunger',
        'Rural Development',
        'Arts & Culture',
        'Social Work',
        'Community Development',
        'Women Rights',
        'Child Care',
        'Disability Support',
        'Health',
        'Youth Development',
        'Food Relief',
        'Other',
      ],
    },

    // Registration Details
    registrationNumber: { type: String, trim: true },
    pan: { type: String, trim: true, uppercase: true },
    fcraNumber: { type: String, trim: true },
    foundedYear: { type: Number, min: 1800, max: new Date().getFullYear() },

    // Contact
    contactEmail: {
      type: String,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'],
    },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },

    // Address & Location
    address: {
      street: String,
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: String,
      country: { type: String, default: 'India' },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },

    // Verification System
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    verificationNote: String, // Admin note on approval/rejection
    verifiedAt: Date,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Documents (uploaded by NGO role)
    documents: [documentSchema],

    // Image Gallery (Images of social work done by NGO)
    gallery: [
      {
        url: { type: String, required: true },
        caption: { type: String },
        uploadedAt: { type: Date, default: Date.now },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
        adminNote: { type: String },
        verifiedAt: { type: Date },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      }
    ],

    // Government ID (DARPAN — India's official NGO registry)
    govtId: {
      darpanId: { type: String, trim: true },
      verified: { type: Boolean, default: false },
      verifiedAt: { type: Date },
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },

    // Ratings
    ratings: [ratingSchema],
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },

    // Trust & Fraud System
    trustScore: { type: Number, default: 0, min: 0, max: 100 },
    transparencyScore: { type: Number, default: 0, min: 0, max: 100 },
    trustBadges: [{ type: mongoose.Schema.Types.Mixed }], // computed badge objects
    fraudScore: { type: Number, default: 0, min: 0, max: 100 }, // higher = more suspicious
    isFlagged: { type: Boolean, default: false },
    flagReason: { type: String },
    flaggedAt: Date,

    // Fraud Detection Sub-scores
    fraudIndicators: {
      noDocuments: { type: Boolean, default: true },
      lowRatings: { type: Boolean, default: false },
      inactiveProfile: { type: Boolean, default: false },
      duplicateSuspected: { type: Boolean, default: false },
      rapidNegativeReviews: { type: Boolean, default: false },
      userReported: { type: Boolean, default: false },
      noGovtId: { type: Boolean, default: false },
    },

    // Profile Completeness
    profileCompleteness: { type: Number, default: 0, min: 0, max: 100 },

    // Activity
    lastActivityAt: { type: Date, default: Date.now },

    // Donation Tracking
    donations: donationSummarySchema,

    // Owner (NGO registered user)
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Social Links
    socialLinks: {
      facebook: String,
      twitter: String,
      instagram: String,
      linkedin: String,
      youtube: String,
    },

    // Causes / Tags
    tags: [{ type: String, trim: true, lowercase: true }],

    // Team size
    teamSize: { type: Number, min: 0 },

    // Beneficiaries served
    beneficiariesServed: { type: Number, default: 0 },

    // User reports filed against this NGO
    reportCount: { type: Number, default: 0 },

    // Social Feed post count (for activity scoring)
    postCount: { type: Number, default: 0 },
    proofPostCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// =====================
// INDEXES (Performance)
// =====================
ngoSchema.index({ location: '2dsphere' }); // Geospatial
ngoSchema.index({ name: 'text', description: 'text', tags: 'text' }); // Full-text search
ngoSchema.index({ category: 1 });
ngoSchema.index({ verificationStatus: 1 });
ngoSchema.index({ trustScore: -1 });
ngoSchema.index({ isFlagged: 1 });
ngoSchema.index({ slug: 1 }, { unique: true });
ngoSchema.index({ owner: 1 });
ngoSchema.index({ createdAt: -1 });
// Compound index for nearby + filtered queries
ngoSchema.index({ location: '2dsphere', category: 1, verificationStatus: 1 });

// =====================
// PRE-SAVE HOOKS
// =====================
ngoSchema.pre('save', function (next) {
  // Auto-generate slug
  if (this.isModified('name') || !this.slug) {
    this.slug =
      this.name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-') +
      '-' +
      Date.now().toString(36);
  }

  // Recalculate avgRating
  if (this.ratings && this.ratings.length > 0) {
    const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
    this.avgRating = Math.round((sum / this.ratings.length) * 10) / 10;
    this.ratingCount = this.ratings.length;
  }

  next();
});

// =====================
// VIRTUALS
// =====================
ngoSchema.virtual('verificationBadge').get(function () {
  if (this.verificationStatus === 'verified') return '✅ Verified';
  if (this.verificationStatus === 'rejected') return '❌ Rejected';
  return '⏳ Pending';
});

module.exports = mongoose.model('NGO', ngoSchema);
