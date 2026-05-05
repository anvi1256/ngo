import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ngoAPI, postAPI } from '../services/api';
import { TrustScoreRing, VerificationBadge, Spinner, FraudScoreIndicator, EmptyState } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { LayoutDashboard, FileText, Rss, Settings, Plus, Heart, MessageCircle, X, Trash2, Upload, LogOut, Image as ImageIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const POST_TYPE_COLORS = {
  update: 'bg-blue-500/12 text-blue-600',
  milestone: 'bg-amber-500/12 text-amber-600',
  event: 'bg-purple-500/12 text-purple-600',
  appeal: 'bg-rose-500/12 text-rose-600',
  report: 'bg-slate-500/12 text-slate-600',
};

function TimeAgo({ date }) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return <span>{Math.floor(diff)}s ago</span>;
  if (diff < 3600) return <span>{Math.floor(diff / 60)}m ago</span>;
  if (diff < 86400) return <span>{Math.floor(diff / 3600)}h ago</span>;
  return <span>{new Date(date).toLocaleDateString('en-IN')}</span>;
}

export default function NGODashboard() {
  const { id: ngoId } = useParams();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [ngo, setNgo] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [postForm, setPostForm] = useState({ content: '', postType: 'update' });
  const [mediaFiles, setMediaFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [posting, setPosting] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [docFile, setDocFile] = useState(null);
  const [docType, setDocType] = useState('registration');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryCaption, setGalleryCaption] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  useEffect(() => { loadAll(); }, [ngoId]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ngoRes, postsRes] = await Promise.all([
        ngoAPI.getById(ngoId),
        postAPI.getNGOPosts(ngoId, { limit: 20 }),
      ]);
      setNgo(ngoRes.data.data);
      setPosts(postsRes.data.data || []);
      setDocuments(ngoRes.data.data?.documents || []);
      setGalleryImages(ngoRes.data.data?.gallery || []);
    } catch (e) {
      toast.error('Failed to load NGO data');
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!postForm.content.trim()) return toast.error('Post content required');
    setPosting(true);
    try {
      const fd = new FormData();
      fd.append('ngoId', ngoId);
      fd.append('content', postForm.content);
      fd.append('postType', postForm.postType);
      mediaFiles.forEach((f) => fd.append('media', f));

      await postAPI.createPost(fd);
      toast.success('Post published!');
      setPostForm({ content: '', postType: 'update' });
      setMediaFiles([]);
      setPreviews([]);
      await loadAll();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to post');
    } finally {
      setPosting(false);
    }
  };

  const handleMediaPick = (files) => {
    const arr = Array.from(files).slice(0, 4);
    setMediaFiles(arr);
    setPreviews(arr.map((f) => ({
      url: URL.createObjectURL(f),
      type: f.type.startsWith('video') ? 'video' : 'image',
    })));
  };

  const handleDeletePost = async (postId) => {
    if (!confirm('Delete this post?')) return;
    try {
      await postAPI.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      toast.success('Post deleted');
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile) return toast.error('Select a file first');
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('document', docFile);
      fd.append('type', docType);
      fd.append('name', docFile.name);
      await ngoAPI.uploadDocuments(ngoId, fd);
      toast.success('Document uploaded!');
      setDocFile(null);
      const res = await ngoAPI.getById(ngoId);
      setDocuments(res.data.data?.documents || []);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleUploadGallery = async (e) => {
    e.preventDefault();
    if (galleryFiles.length === 0) return toast.error('Select images first');
    setUploadingGallery(true);
    try {
      const fd = new FormData();
      Array.from(galleryFiles).forEach((file) => fd.append('images', file));
      fd.append('caption', galleryCaption);
      
      const res = await ngoAPI.uploadGalleryImages(ngoId, fd);
      toast.success('Gallery images uploaded!');
      setGalleryFiles([]);
      setGalleryCaption('');
      setGalleryImages(res.data.data || []);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Gallery upload failed');
    } finally {
      setUploadingGallery(false);
    }
  };

  if (loading) return <div className="flex justify-center py-32"><Spinner size="lg" /></div>;
  if (!ngo) return <div className="text-center py-32 text-slate-500">NGO not found</div>;

  const TABS = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'posts', label: 'Posts', icon: Rss },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 pt-0">
      {/* Fixed NGO Sidebar */}
      <div className="fixed inset-0 z-10 pointer-events-none">
        <aside className="w-64 h-full bg-white border-r border-blue-100 shadow-sm pointer-events-auto flex flex-col p-5 hidden md:flex">
          {/* NGO Identity */}
          <div className="flex items-center gap-3 pb-5 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md shadow-blue-200">
              {ngo.name[0]}
            </div>
            <div className="min-w-0">
              <p className="font-black text-sm text-slate-900 truncate">{ngo.name}</p>
              <VerificationBadge status={ngo.verificationStatus} />
            </div>
          </div>

          {/* Trust Score mini */}
          <div className="flex items-center gap-3 py-3 px-2 rounded-xl bg-blue-50 border border-blue-100 mb-3">
            <TrustScoreRing score={ngo.trustScore} size={52} strokeWidth={4} />
            <div>
              <p className="text-xs text-slate-500">Trust Score</p>
              <p className="text-lg font-black text-slate-900">{ngo.trustScore}<span className="text-xs text-slate-400">/100</span></p>
            </div>
          </div>

          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-1">Navigation</div>
          <nav className="space-y-0.5 flex-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  tab === id
                    ? 'bg-blue-50 text-blue-700 border border-blue-100'
                    : 'text-slate-500 hover:text-blue-700 hover:bg-blue-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </nav>

          <div className="mt-auto border-t border-blue-50 pt-4 space-y-1">
            <Link to={`/ngos/${ngoId}`} className="btn-secondary w-full text-xs text-center justify-center">
              View Public Profile
            </Link>
            <button onClick={handleLogout} className="w-full flex justify-center items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all">
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </aside>
      </div>

      {/* Main content offset for fixed sidebar */}
      <div className="hidden md:block w-64 flex-shrink-0" />

      {/* Main */}
      <main className="flex-1 p-6 overflow-auto">
        {/* Mobile tab bar */}
        <div className="flex gap-2 mb-6 md:hidden">
          {TABS.map(({ id, label }) => (
            <button key={id} onClick={() => setTab(id)} className={`pill text-xs ${tab === id ? 'active' : ''}`}>{label}</button>
          ))}
        </div>

        {/* ===== OVERVIEW ===== */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-black text-slate-900">Dashboard</h1>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Trust Score', value: `${ngo.trustScore}/100`, color: 'teal' },
                { label: 'Total Donations', value: ngo.donations?.totalDonations || 0, color: 'amber' },
                { label: 'Donors', value: ngo.donations?.donorCount || 0, color: 'purple' },
                { label: 'Posts', value: ngo.postCount || posts.length, color: 'blue' },
              ].map((s) => (
                <div key={s.label} className="glass-card p-4">
                  <div className="text-2xl font-black text-slate-900">{s.value}</div>
                  <div className="text-sm text-slate-500">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Fraud + completeness */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-card p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-3">Fraud Risk</h3>
                <FraudScoreIndicator score={ngo.fraudScore || 0} />
                <p className="text-xs text-gray-500 mt-2">Score: {ngo.fraudScore}/100 — lower is better</p>
              </div>
              <div className="glass-card p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-2">Profile Completeness</h3>
                <div className="h-2 rounded-full bg-slate-900/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-teal-400 transition-all"
                    style={{ width: `${ngo.profileCompleteness || 0}%` }}
                  />
                </div>
                <p className="text-sm font-bold text-teal-400 mt-1">{ngo.profileCompleteness || 0}%</p>
              </div>
            </div>

            {/* Quick post composer */}
            <div className="glass-card p-5">
              <h3 className="font-bold text-slate-900 mb-3">Quick Post</h3>
              <form onSubmit={handlePost} className="space-y-3">
                <div className="flex gap-2 flex-wrap">
                  {['update', 'event', 'milestone', 'appeal', 'report'].map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setPostForm((p) => ({ ...p, postType: t }))}
                      className={`pill text-xs capitalize ${postForm.postType === t ? 'active' : ''}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <textarea
                  value={postForm.content}
                  onChange={(e) => setPostForm((p) => ({ ...p, content: e.target.value }))}
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Share a project update, milestone, or appeal…"
                />
                {previews.length > 0 && (
                  <div className="flex gap-2">
                    {previews.map((p, i) => (
                      <div key={i} className="relative rounded-lg overflow-hidden h-16 w-16 bg-slate-100 flex-shrink-0">
                        {p.type === 'video'
                          ? <video src={p.url} className="w-full h-full object-cover" />
                          : <img src={p.url} className="w-full h-full object-cover" alt="" />}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-3">
                  <label className="btn-secondary text-xs py-1.5 cursor-pointer">
                    <input type="file" accept="image/*,video/mp4,video/webm" multiple className="hidden"
                      onChange={(e) => handleMediaPick(e.target.files)} />
                    <Upload className="w-4 h-4" />
                    Media
                  </label>
                  <button type="submit" className="btn-primary text-sm" disabled={posting}>
                    {posting ? 'Publishing…' : 'Publish Post'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ===== POSTS TAB ===== */}
        {tab === 'posts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-black text-slate-900">Your Posts</h1>
              <span className="text-slate-500 text-sm">{posts.length} post{posts.length !== 1 ? 's' : ''}</span>
            </div>

            {posts.length === 0 ? (
              <EmptyState icon="📝" title="No posts yet" subtitle="Share your first update with donors!" />
            ) : (
              posts.map((post) => (
                <div key={post._id} className="glass-card p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`badge text-[10px] ${POST_TYPE_COLORS[post.postType]} border border-current`}>
                        {post.postType}
                      </span>
                      <span className="text-xs text-gray-500"><TimeAgo date={post.createdAt} /></span>
                    </div>
                    <button onClick={() => handleDeletePost(post._id)} className="text-gray-500 hover:text-red-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap mb-3">{post.content}</p>
                  {post.media?.length > 0 && (
                    <div className="flex gap-2">
                      {post.media.map((m, i) => (
                        <div key={i} className="rounded-lg overflow-hidden h-16 w-16 bg-slate-100 flex-shrink-0">
                          {m.type === 'video'
                            ? <video src={m.url} className="w-full h-full object-cover" />
                            : <img src={m.url} alt="" className="w-full h-full object-cover" loading="lazy" />}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-4 mt-3 pt-2 border-t border-white/5 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {post.likeCount || 0}</span>
                    <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {post.commentCount || 0}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ===== DOCUMENTS TAB ===== */}
        {tab === 'documents' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-black text-slate-900">Documents</h1>

            {/* Upload form */}
            <div className="glass-card p-5">
              <h3 className="font-bold text-slate-900 text-sm mb-3">Upload Document</h3>
              <form onSubmit={handleUploadDoc} className="flex flex-col sm:flex-row gap-3">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="input-field flex-shrink-0 sm:w-48"
                >
                  {['registration', 'tax_exemption', '80g_certificate', 'fcra', 'annual_report', 'other'].map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
                <label className="btn-secondary cursor-pointer">
                  <input type="file" accept=".pdf,.jpg,.png" className="hidden" onChange={(e) => setDocFile(e.target.files[0])} />
                  <Upload className="w-4 h-4" />
                  {docFile ? docFile.name : 'Choose File'}
                </label>
                <button type="submit" className="btn-primary" disabled={uploadingDoc}>
                  {uploadingDoc ? 'Uploading…' : 'Upload'}
                </button>
              </form>
            </div>

            {/* Document list */}
            <div className="glass-card overflow-hidden">
              {documents.length === 0 ? (
                <div className="p-8 text-center text-gray-500">No documents uploaded yet</div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Type</th>
                      <th>Verified</th>
                      <th>Uploaded</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((doc, i) => (
                      <tr key={i}>
                        <td>
                          <a href={doc.url} target="_blank" rel="noreferrer" className="text-teal-400 hover:underline text-sm">
                            {doc.name}
                          </a>
                        </td>
                        <td className="text-slate-500 text-sm capitalize">{doc.type?.replace('_', ' ')}</td>
                        <td>
                          {doc.isVerified
                            ? <span className="badge badge-verified">✓ Yes</span>
                            : <span className="badge badge-pending">Pending</span>}
                        </td>
                        <td className="text-gray-500 text-sm">
                          {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* ===== GALLERY TAB ===== */}
        {tab === 'gallery' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-black text-slate-900">Social Work Gallery</h1>

            {/* Upload form */}
            <div className="glass-card p-5">
              <h3 className="font-bold text-slate-900 text-sm mb-3">Add Images of Social Work</h3>
              <form onSubmit={handleUploadGallery} className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Caption for these images"
                  value={galleryCaption}
                  onChange={(e) => setGalleryCaption(e.target.value)}
                  className="input-field"
                />
                <div className="flex gap-3">
                  <label className="btn-secondary cursor-pointer">
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setGalleryFiles(e.target.files)} />
                    <ImageIcon className="w-4 h-4" />
                    {galleryFiles.length > 0 ? `${galleryFiles.length} files selected` : 'Choose Images'}
                  </label>
                  <button type="submit" className="btn-primary" disabled={uploadingGallery}>
                    {uploadingGallery ? 'Uploading…' : 'Upload Images'}
                  </button>
                </div>
              </form>
            </div>

            {/* Media list */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              {galleryImages.length === 0 ? (
                <div className="col-span-full p-8 text-center text-gray-500 glass-card">No images uploaded yet</div>
              ) : (
                galleryImages.map((img, i) => (
                  <div key={i} className="glass-card overflow-hidden group border border-slate-200">
                    <div className="relative aspect-video">
                      <img src={img.url} className={`w-full h-full object-cover transition-transform group-hover:scale-105 ${img.status === 'rejected' ? 'blur-sm grayscale opacity-60' : ''}`} alt={img.caption} />
                      
                      {/* Status Badges Overlay */}
                      {img.status === 'pending' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-amber-500/20 backdrop-blur-[2px]">
                          <span className="badge shadow-sm drop-shadow bg-amber-500/90 text-white border-0 px-3 py-1 font-bold text-xs uppercase tracking-wider">Pending Review</span>
                        </div>
                      )}
                      {img.status === 'rejected' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/60 p-2 text-center">
                          <span className="badge shadow-sm drop-shadow bg-red-600/90 text-white border-0 px-3 py-1 mb-2 font-bold text-xs uppercase tracking-wider">Rejected</span>
                          {img.adminNote && <p className="text-xs text-white bg-black/50 px-2 py-1 rounded w-full line-clamp-2">{img.adminNote}</p>}
                        </div>
                      )}
                      {img.status === 'verified' && (
                        <div className="absolute top-2 right-2 badge shadow-sm drop-shadow backdrop-blur-md bg-green-500/90 text-white border-0">Live</div>
                      )}
                    </div>
                    {img.caption && (
                      <div className="p-3 bg-white/80 backdrop-blur-sm shadow-sm border-t border-slate-100 flex-1 flex items-center">
                        <p className="text-xs text-slate-700 font-medium truncate">{img.caption}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
