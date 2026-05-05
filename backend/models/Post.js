const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO',
      required: [true, 'NGO ID is required'],
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      maxlength: [2000, 'Content cannot exceed 2000 characters'],
      trim: true,
    },
    media: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ['image', 'video'], default: 'image' },
        filename: String,
        size: Number,
      },
    ],
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    likeCount: { type: Number, default: 0 },
    comments: [commentSchema],
    commentCount: { type: Number, default: 0 },
    // Post type for filtering
    postType: {
      type: String,
      enum: ['update', 'event', 'milestone', 'appeal', 'report', 'fund_usage', 'impact_report', 'event_proof'],
      default: 'update',
    },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Indexes
postSchema.index({ ngoId: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ ngoId: 1, isPublished: 1 });

// Keep counts in sync
postSchema.pre('save', function (next) {
  this.likeCount = this.likes?.length || 0;
  this.commentCount = this.comments?.length || 0;
  next();
});

module.exports = mongoose.model('Post', postSchema);
