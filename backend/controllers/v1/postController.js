const Post = require('../../models/Post');
const NGO = require('../../models/NGO');
const { calculateTrustScore } = require('../../utils/trustScore');
const { detectFraud } = require('../../utils/fraudDetection');
const { computeTrustBadges } = require('../../utils/trustBadge');
const { getPagination, paginatedResponse, successResponse, errorResponse } = require('../../utils/pagination');
const path = require('path');

// @desc    Create a post (NGO social update)
// @route   POST /api/v1/posts
// @access  Private (ngo, admin)
exports.createPost = async (req, res) => {
  try {
    const { ngoId, content, postType } = req.body;

    if (!content?.trim()) return errorResponse(res, 'Post content is required', 400);

    // Validate NGO ownership
    const ngo = await NGO.findById(ngoId);
    if (!ngo) return errorResponse(res, 'NGO not found', 404);

    if (req.user.role === 'ngo' && ngo.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized to post for this NGO', 403);
    }

    // Build media array from uploaded files
    const media = req.files
      ? req.files.map((file) => ({
          url: `/uploads/posts/${file.filename}`,
          type: file.mimetype.startsWith('video/') ? 'video' : 'image',
          filename: file.filename,
          size: file.size,
        }))
      : [];

    const post = await Post.create({
      ngoId,
      postedBy: req.user.id,
      content,
      media,
      postType: postType || 'update',
    });

    // Update NGO: lastActivity + postCount + proofPostCount + recalc trust score
    ngo.lastActivityAt = new Date();
    ngo.postCount = (ngo.postCount || 0) + 1;
    
    if (['fund_usage', 'impact_report', 'event_proof'].includes(post.postType)) {
      ngo.proofPostCount = (ngo.proofPostCount || 0) + 1;
    }

    const { trustScore, transparencyScore, profileCompleteness } = calculateTrustScore(ngo);
    const { fraudScore, isFlagged, flagReason, fraudIndicators } = detectFraud(ngo);
    ngo.trustScore = trustScore;
    ngo.transparencyScore = transparencyScore;
    ngo.profileCompleteness = profileCompleteness;
    ngo.fraudScore = fraudScore;
    ngo.isFlagged = isFlagged;
    ngo.fraudIndicators = fraudIndicators;
    if (isFlagged) { ngo.flagReason = flagReason; ngo.flaggedAt = new Date(); }
    
    ngo.trustBadges = computeTrustBadges(ngo);

    await ngo.save();

    const populated = await Post.findById(post._id).populate('postedBy', 'name').populate('ngoId', 'name verificationStatus');
    return successResponse(res, populated, 'Post created', 201);
  } catch (err) {
    console.error('createPost error:', err);
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get posts for a specific NGO (paginated)
// @route   GET /api/v1/posts/:ngoId
// @access  Public
exports.getNGOPosts = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { postType } = req.query;

    const filter = { ngoId: req.params.ngoId, isPublished: true };
    if (postType) filter.postType = postType;

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .populate('postedBy', 'name')
        .populate('ngoId', 'name verificationStatus trustScore category')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(filter),
    ]);

    return res.json(paginatedResponse(posts, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Get global feed — recent posts from all verified NGOs
// @route   GET /api/v1/posts
// @access  Public
exports.getGlobalFeed = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { category, postType } = req.query;

    // Optionally filter by NGO category
    let ngoFilter = {};
    if (category) ngoFilter.category = category;

    let ngoIds;
    if (category) {
      const ngos = await NGO.find({ ...ngoFilter, verificationStatus: 'verified' }).select('_id').lean();
      ngoIds = ngos.map((n) => n._id);
    }

    const postFilter = { isPublished: true };
    if (ngoIds) postFilter.ngoId = { $in: ngoIds };
    if (postType) postFilter.postType = postType;

    const [posts, total] = await Promise.all([
      Post.find(postFilter)
        .populate('postedBy', 'name role')
        .populate('ngoId', 'name verificationStatus trustScore category address')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(postFilter),
    ]);

    return res.json(paginatedResponse(posts, total, page, limit));
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Like / unlike a post
// @route   POST /api/v1/posts/:id/like
// @access  Private
exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return errorResponse(res, 'Post not found', 404);

    const userId = req.user.id;
    const alreadyLiked = post.likes.some((id) => id.toString() === userId);

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
      post.likes.push(userId);
    }
    post.likeCount = post.likes.length;
    await post.save();

    return successResponse(res, { likeCount: post.likeCount, liked: !alreadyLiked });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Add a comment
// @route   POST /api/v1/posts/:id/comments
// @access  Private
exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return errorResponse(res, 'Comment text is required', 400);

    const post = await Post.findById(req.params.id);
    if (!post) return errorResponse(res, 'Post not found', 404);

    post.comments.push({ userId: req.user.id, text });
    post.commentCount = post.comments.length;
    await post.save();

    const populated = await Post.findById(post._id)
      .populate('comments.userId', 'name')
      .select('comments commentCount');

    return successResponse(res, populated, 'Comment added', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// @desc    Delete a post
// @route   DELETE /api/v1/posts/:id
// @access  Private (ngo owner, admin)
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate('ngoId', 'owner');
    if (!post) return errorResponse(res, 'Post not found', 404);

    if (req.user.role === 'ngo' && post.ngoId?.owner?.toString() !== req.user.id) {
      return errorResponse(res, 'Not authorized', 403);
    }

    await post.deleteOne();

    // Decrement post count
    await NGO.findByIdAndUpdate(post.ngoId, { $inc: { postCount: -1 } });
    if (['fund_usage', 'impact_report', 'event_proof'].includes(post.postType)) {
      const parentNgo = await NGO.findById(post.ngoId);
      if (parentNgo) {
        parentNgo.proofPostCount = Math.max((parentNgo.proofPostCount || 0) - 1, 0);
        
        const { trustScore, transparencyScore } = calculateTrustScore(parentNgo);
        parentNgo.trustScore = trustScore;
        parentNgo.transparencyScore = transparencyScore;
        parentNgo.trustBadges = computeTrustBadges(parentNgo);
        await parentNgo.save();
      }
    }

    return successResponse(res, null, 'Post deleted');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};
