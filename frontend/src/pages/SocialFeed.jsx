import { useState, useEffect, useRef, useCallback } from 'react';
import { postAPI } from '../services/api';
import { VerificationBadge, Spinner, EmptyState } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Heart, MessageCircle, Send, Image, Video,
  X, Plus, Globe, ChevronDown, Filter,
} from 'lucide-react';

const CATEGORIES = ['All', 'Education', 'Healthcare', 'Environment', 'Women Empowerment', 'Child Welfare', 'Animal Welfare', 'Disaster Relief', 'Food & Hunger'];

const POST_TYPES = [
  { value: '', label: 'All' },
  { value: 'update', label: '📢 Updates' },
  { value: 'milestone', label: '🏆 Milestones' },
  { value: 'event', label: '📅 Events' },
  { value: 'appeal', label: '🙏 Appeals' },
  { value: 'report', label: '📊 Reports' },
  { value: 'fund_usage', label: '💸 Fund Usage' },
  { value: 'impact_report', label: '📈 Impact Proof' },
  { value: 'event_proof', label: '📸 Event Proof' },
];

const POST_TYPE_COLORS = {
  update: 'bg-teal-500/15 text-teal-400 border-teal-500/25',
  milestone: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  event: 'bg-purple-500/15 text-purple-400 border-purple-500/25',
  appeal: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
  report: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
  fund_usage: 'bg-green-500/15 text-emerald-400 border-green-500/25',
  impact_report: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
  event_proof: 'bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/25',
};

function TimeAgo({ date }) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return <span>{Math.floor(diff)}s ago</span>;
  if (diff < 3600) return <span>{Math.floor(diff / 60)}m ago</span>;
  if (diff < 86400) return <span>{Math.floor(diff / 3600)}h ago</span>;
  return <span>{Math.floor(diff / 86400)}d ago</span>;
}

function MediaGrid({ media }) {
  if (!media?.length) return null;
  const count = media.length;

  if (count === 1) {
    const m = media[0];
    return (
      <div className="rounded-xl overflow-hidden mt-3 max-h-[400px]">
        {m.type === 'video' ? (
          <video src={m.url} controls className="w-full max-h-[400px] object-contain bg-slate-100" />
        ) : (
          <img src={m.url} alt="post media" className="w-full max-h-[400px] object-cover" loading="lazy" />
        )}
      </div>
    );
  }

  if (count === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 rounded-xl overflow-hidden mt-3">
        {media.map((m, i) => (
          m.type === 'video'
            ? <video key={i} src={m.url} controls className="w-full h-48 object-cover bg-slate-100" />
            : <img key={i} src={m.url} alt="" className="w-full h-48 object-cover" loading="lazy" />
        ))}
      </div>
    );
  }

  // 3+ photos — Pinterest-style
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl overflow-hidden mt-3">
      <img src={media[0].url} alt="" className="w-full h-56 object-cover" loading="lazy" />
      <div className="flex flex-col gap-1">
        <img src={media[1].url} alt="" className="w-full h-[calc(50%-2px)] object-cover" loading="lazy" />
        {count === 3 ? (
          <img src={media[2].url} alt="" className="w-full h-[calc(50%-2px)] object-cover" loading="lazy" />
        ) : (
          <div className="relative">
            <img src={media[2].url} alt="" className="w-full h-[calc(50%-2px)] object-cover opacity-40" loading="lazy" />
            <div className="absolute inset-0 flex items-center justify-center text-slate-900 font-bold text-xl">
              +{count - 2}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PostCard({ post, onLike, onComment, onDelete, currentUserId }) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localLiked, setLocalLiked] = useState(
    post.likes?.some((id) => id === currentUserId || id?._id === currentUserId)
  );
  const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);

  const handleLike = async () => {
    const wasLiked = localLiked;
    setLocalLiked(!wasLiked);
    setLocalLikeCount((c) => c + (wasLiked ? -1 : 1));
    await onLike(post._id);
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    await onComment(post._id, commentText);
    setCommentText('');
    setSubmitting(false);
  };

  const ngo = post.ngoId;
  const typeClass = POST_TYPE_COLORS[post.postType] || POST_TYPE_COLORS.update;

  return (
    <article className="glass-card p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Avatar */}
          <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center flex-shrink-0 text-slate-900 font-bold text-sm">
            {ngo?.name?.[0] || 'N'}
          </div>
          <div className="min-w-0">
            <Link
              to={`/ngos/${ngo?._id}`}
              className="font-bold text-sm text-slate-900 hover:text-teal-400 transition-colors leading-tight block truncate"
            >
              {ngo?.name}
            </Link>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <VerificationBadge status={ngo?.verificationStatus} />
              <span className={`badge text-[10px] border ${typeClass}`}>
                {post.postType}
              </span>
              <span className="text-gray-500 text-xs"><TimeAgo date={post.createdAt} /></span>
            </div>
          </div>
        </div>

        {/* Delete (own posts) */}
        {currentUserId && post.postedBy?._id === currentUserId && (
          <button
            onClick={() => onDelete(post._id)}
            className="text-gray-500 hover:text-red-400 transition-colors p-1 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Content */}
      <p className="mt-3 text-slate-600 text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>

      {/* Media */}
      <MediaGrid media={post.media} />

      {/* Actions */}
      <div className="flex items-center gap-4 mt-4 pt-3 border-t border-white/5">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm transition-colors ${localLiked ? 'text-rose-400' : 'text-slate-500 hover:text-rose-400'}`}
        >
          <Heart className={`w-4 h-4 ${localLiked ? 'fill-current' : ''}`} />
          <span>{localLikeCount > 0 ? localLikeCount : ''}</span>
        </button>
        <button
          onClick={() => setShowComments((s) => !s)}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-teal-400 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{post.commentCount > 0 ? post.commentCount : ''}</span>
        </button>
        <Link
          to={`/ngos/${ngo?._id}`}
          className="ml-auto flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300 font-medium"
        >
          <Globe className="w-3 h-3" /> View NGO
        </Link>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="mt-3 space-y-2 border-t border-white/5 pt-3">
          {post.comments?.slice(-5).map((c, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="w-6 h-6 rounded-full bg-teal-500/20 flex items-center justify-center text-teal-400 text-xs flex-shrink-0 font-bold">
                {c.userId?.name?.[0] || '?'}
              </div>
              <div className="flex-1 bg-slate-900/5 rounded-lg px-3 py-2">
                <span className="text-xs font-semibold text-slate-900">{c.userId?.name || 'User'} </span>
                <span className="text-xs text-slate-500">{c.text}</span>
              </div>
            </div>
          ))}

          {currentUserId && (
            <form onSubmit={handleComment} className="flex gap-2 mt-2">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="input-field py-1.5 text-sm flex-1"
                placeholder="Write a comment…"
              />
              <button type="submit" className="btn-primary py-1.5 px-3 text-xs" disabled={submitting}>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

function CreatePostModal({ onClose, onCreated, ngoId: defaultNgoId }) {
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState('update');
  const [mediaFiles, setMediaFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef();

  const handleFiles = (files) => {
    const arr = Array.from(files).slice(0, 4);
    setMediaFiles(arr);
    setPreviews(arr.map((f) => ({ url: URL.createObjectURL(f), type: f.type.startsWith('video') ? 'video' : 'image' })));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return toast.error('Write something first');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('ngoId', defaultNgoId);
      fd.append('content', content);
      fd.append('postType', postType);
      mediaFiles.forEach((f) => fd.append('media', f));

      await postAPI.createPost(fd);
      toast.success('Post published!');
      onCreated();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="glass-card w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Create Post</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-900"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Post type */}
          <div className="flex gap-2 flex-wrap">
            {POST_TYPES.filter((t) => t.value).map((t) => (
              <button
                type="button"
                key={t.value}
                onClick={() => setPostType(t.value)}
                className={`pill text-xs ${postType === t.value ? 'active' : ''}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="input-field resize-none"
            rows={4}
            placeholder="Share an update, milestone, or story…"
            required
          />

          {/* Media preview */}
          {previews.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {previews.map((p, i) => (
                <div key={i} className="relative rounded-lg overflow-hidden h-20 bg-slate-100">
                  {p.type === 'video' ? (
                    <video src={p.url} className="w-full h-full object-cover" />
                  ) : (
                    <img src={p.url} className="w-full h-full object-cover" alt="" />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fileRef.current.click()}
              className="btn-secondary text-xs py-1.5"
            >
              <Image className="w-4 h-4" />
              Add Media
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/mp4,video/webm"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <p className="text-xs text-gray-500">Up to 4 files (images/video)</p>
            <button type="submit" className="btn-primary ml-auto" disabled={submitting}>
              {submitting ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SocialFeed() {
  const { user, isAuthenticated, isNGO } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [category, setCategory] = useState('All');
  const [postType, setPostType] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const loaderRef = useRef(null);

  const fetchPosts = useCallback(async (pg = 1, reset = false) => {
    if (pg === 1) setLoading(true); else setLoadingMore(true);
    try {
      const params = { page: pg, limit: 10 };
      if (category !== 'All') params.category = category;
      if (postType) params.postType = postType;

      const { data } = await postAPI.getGlobalFeed(params);
      const newPosts = data.data || [];

      setPosts((prev) => (reset || pg === 1 ? newPosts : [...prev, ...newPosts]));
      setHasMore(data.pagination?.hasNextPage || false);
      setPage(pg);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [category, postType]);

  // Initial load
  useEffect(() => {
    setPosts([]);
    setPage(1);
    fetchPosts(1, true);
  }, [category, postType]);

  // Infinite scroll observer
  useEffect(() => {
    if (!loaderRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          fetchPosts(page + 1);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, page, fetchPosts]);

  const handleLike = async (postId) => {
    if (!isAuthenticated) return toast.error('Login to like');
    try {
      await postAPI.toggleLike(postId);
    } catch (e) {
      toast.error('Failed to like');
    }
  };

  const handleComment = async (postId, text) => {
    if (!isAuthenticated) return toast.error('Login to comment');
    try {
      await postAPI.addComment(postId, { text });
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p
        )
      );
    } catch (e) {
      toast.error('Failed to comment');
    }
  };

  const handleDelete = async (postId) => {
    if (!confirm('Delete this post?')) return;
    try {
      await postAPI.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      toast.success('Post deleted');
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const ngoId = user?.ngoProfile?.ngoId;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Social Feed</h1>
          <p className="text-slate-500 text-sm mt-1">Real updates from verified NGOs across India</p>
        </div>
        {isNGO && ngoId && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-6 space-y-3">
        {/* Category pills */}
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`pill text-xs ${category === cat ? 'active' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
        {/* Post type chips */}
        <div className="flex gap-2 flex-wrap pt-1 border-t border-white/5">
          {POST_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setPostType(t.value)}
              className={`pill text-xs ${postType === t.value ? 'active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon="📢"
          title="No posts yet"
          subtitle="NGOs haven't shared any updates yet. Check back soon!"
        />
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onLike={handleLike}
              onComment={handleComment}
              onDelete={handleDelete}
              currentUserId={user?.id || user?._id}
            />
          ))}

          {/* Infinite scroll loader */}
          <div ref={loaderRef} className="flex justify-center py-4">
            {loadingMore && <Spinner size="sm" />}
            {!hasMore && posts.length > 0 && (
              <p className="text-gray-500 text-sm">You've caught up! 🎉</p>
            )}
          </div>
        </div>
      )}

      {/* Create post modal */}
      {showCreateModal && ngoId && (
        <CreatePostModal
          ngoId={ngoId}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => fetchPosts(1, true)}
        />
      )}
    </div>
  );
}
