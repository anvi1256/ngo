import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ngoAPI, reviewAPI, donationAPI, postAPI, reportAPI } from '../services/api';
import { TrustScoreRing, VerificationBadge, StarRating, FlagBadge, Spinner, FraudScoreIndicator, TrustBadgeGroup, GovtBadge, TransparencyScoreBar } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Globe, Phone, Mail, MapPin, FileText, ExternalLink, Heart, Rss, MessageCircle, AlertTriangle, Image as ImageIcon } from 'lucide-react';

// Fix Leaflet default marker
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

export default function NGODetail() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [ngo, setNgo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [donating, setDonating] = useState(false);
  const [donationAmount, setDonationAmount] = useState('');
  const [donationMsg, setDonationMsg] = useState('');
  const [showDonateModal, setShowDonateModal] = useState(false);
  
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: 'fraud', description: '' });
  const [reporting, setReporting] = useState(false);
  const [activeTab, setActiveTab] = useState('about');
  const [ngoPosts, setNgoPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await ngoAPI.getById(id);
        setNgo(data.data);
      } catch (e) {
        toast.error('NGO not found');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (activeTab === 'posts') {
      setPostsLoading(true);
      postAPI.getNGOPosts(id, { limit: 5 })
        .then(({ data }) => setNgoPosts(data.data || []))
        .catch(console.error)
        .finally(() => setPostsLoading(false));
    }
  }, [activeTab, id]);

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.rating) return toast.error('Please select a rating');
    setSubmittingReview(true);
    try {
      await reviewAPI.add(id, reviewForm);
      toast.success('Review submitted!');
      // Refresh NGO data
      const { data } = await ngoAPI.getById(id);
      setNgo(data.data);
      setReviewForm({ rating: 0, comment: '' });
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDonate = async (e) => {
    e.preventDefault();
    if (!donationAmount || donationAmount < 1) return toast.error('Enter a valid amount');
    setDonating(true);
    try {
      const { data } = await donationAPI.donate({
        ngoId: id,
        amount: parseInt(donationAmount),
        message: donationMsg,
      });
      toast.success(`Donation successful! TXN: ${data.data.transactionId}`);
      setShowDonateModal(false);
      setDonationAmount('');
      const res = await ngoAPI.getById(id);
      setNgo(res.data.data);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Donation failed');
    } finally {
      setDonating(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!reportForm.reason) return toast.error('Please select a reason');
    setReporting(true);
    try {
      await reportAPI.submit({ ngoId: id, ...reportForm });
      toast.success('Report submitted. We will review it shortly.');
      setShowReportModal(false);
      setReportForm({ reason: 'fraud', description: '' });
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to submit report');
    } finally {
      setReporting(false);
    }
  };

  if (loading) return <div className="flex justify-center py-32"><Spinner size="lg" /></div>;
  if (!ngo) return <div className="text-center py-32 text-slate-500">NGO not found</div>;

  const coords = ngo.location?.coordinates;
  const hasValidCoords = coords && coords[0] !== 0 && coords[1] !== 0;

  const TABS = ['about', 'gallery', 'posts', 'documents', 'reviews', 'map'];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      {/* ===== HEADER CARD ===== */}
      <div className="glass-card p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Main Info */}
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="badge badge-category">{ngo.category}</span>
              <VerificationBadge status={ngo.verificationStatus} />
              <GovtBadge verified={ngo.govtId?.verified} />
              <FlagBadge isFlagged={ngo.isFlagged} reason={ngo.flagReason} />
            </div>
            {ngo.trustBadges?.length > 0 && (
              <div className="mb-3">
                <TrustBadgeGroup badges={ngo.trustBadges} />
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">{ngo.name}</h1>
            <div className="flex items-center gap-1.5 text-slate-500 text-sm mb-3">
              <MapPin className="w-3.5 h-3.5" />
              {ngo.address?.city}, {ngo.address?.state}, {ngo.address?.country}
            </div>
            <StarRating rating={ngo.avgRating} count={ngo.ratingCount} size="md" />
          </div>

          {/* Trust Score */}
          <div className="flex flex-col gap-4 w-full sm:w-48 xl:w-56 mt-4 sm:mt-0 items-center">
            <div className="flex flex-col items-center gap-2">
              <TrustScoreRing score={ngo.trustScore} size={90} strokeWidth={7} />
              <span className="text-xs text-slate-500">Overall Trust Score</span>
            </div>
            <div className="w-full px-2 hidden sm:block">
               <TransparencyScoreBar score={ngo.transparencyScore || 0} />
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-white/5">
          {[
            { label: 'Founded', value: ngo.foundedYear || '—' },
            { label: 'Team Size', value: ngo.teamSize ? ngo.teamSize.toLocaleString() : '—' },
            { label: 'Beneficiaries', value: ngo.beneficiariesServed ? ngo.beneficiariesServed.toLocaleString() : '—' },
            { label: 'Donations', value: ngo.donations?.totalAmount ? `₹${ngo.donations.totalAmount.toLocaleString('en-IN')}` : '₹0' },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-bold text-slate-900 text-lg">{s.value}</div>
              <div className="text-slate-500 text-xs">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Fraud indicator */}
        {ngo.fraudScore > 0 && (
          <div className="mt-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Fraud Risk Assessment</span>
              <span>{ngo.fraudScore}/100</span>
            </div>
            <FraudScoreIndicator score={ngo.fraudScore} />
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3 mt-5">
          {ngo.verificationStatus === 'verified' && isAuthenticated && (
            <button
              onClick={() => setShowDonateModal(true)}
              className="btn-primary"
            >
              <Heart className="w-4 h-4" />
              Donate Now
            </button>
          )}
          {ngo.website && (
            <a href={ngo.website} target="_blank" rel="noreferrer" className="btn-secondary">
              <Globe className="w-4 h-4" />
              Website
            </a>
          )}
          {ngo.contactEmail && (
            <a href={`mailto:${ngo.contactEmail}`} className="btn-secondary">
              <Mail className="w-4 h-4" />
              Contact
            </a>
          )}
          {isAuthenticated && user?.role === 'user' && !ngo.isFlagged && (
            <button
              onClick={() => setShowReportModal(true)}
              className="px-4 py-2 border border-red-500/20 text-red-500 rounded font-medium hover:bg-red-500/10 flex items-center gap-2 transition-colors ml-auto text-sm"
            >
              <AlertTriangle className="w-4 h-4" />
              Report Issue
            </button>
          )}
        </div>
      </div>

      {/* ===== TABS ===== */}
      <div className="flex gap-1 mb-6 border-b border-white/5">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 ${
              activeTab === tab
                ? 'border-teal-500 text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ===== TAB CONTENT ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">

          {/* ABOUT TAB */}
          {activeTab === 'about' && (
            <div className="glass-card p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">About</h2>
              <p className="text-slate-500 leading-relaxed">{ngo.description}</p>
              {ngo.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {ngo.tags.map((tag) => (
                    <span key={tag} className="pill text-xs"># {tag}</span>
                  ))}
                </div>
              )}
              {ngo.verificationNote && (
                <div className={`p-3 rounded-lg text-sm ${ngo.verificationStatus === 'rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-teal-500/10 text-teal-400 border border-teal-500/20'}`}>
                  <strong>Admin Note:</strong> {ngo.verificationNote}
                </div>
              )}
            </div>
          )}

          {/* DOCUMENTS TAB */}
          {activeTab === 'documents' && (
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Documents</h2>
              {ngo.documents?.length === 0 ? (
                <p className="text-slate-500 text-sm">No documents uploaded yet.</p>
              ) : (
                <div className="space-y-3">
                  {ngo.documents.map((doc, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/5 border border-white/10">
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-teal-400" />
                        <div>
                          <div className="text-sm font-medium text-slate-900">{doc.name}</div>
                          <div className="text-xs text-slate-500 capitalize">{doc.type.replace('_', ' ')}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.isVerified && <span className="badge badge-verified text-[9px]">✓ Verified</span>}
                        <a href={doc.url} target="_blank" rel="noreferrer" className="text-teal-400 hover:text-teal-300">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="space-y-4">
              {/* Review Form */}
              {isAuthenticated && (
                <div className="glass-card p-5">
                  <h3 className="font-bold text-slate-900 mb-3">Write a Review</h3>
                  <form onSubmit={handleReview} className="space-y-3">
                    {/* Star picker */}
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setReviewForm((p) => ({ ...p, rating: star }))}
                          className="text-2xl transition-transform hover:scale-125"
                        >
                          <span style={{ color: star <= reviewForm.rating ? '#F59E0B' : 'rgba(245,158,11,0.2)' }}>★</span>
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
                      className="input-field resize-none"
                      rows={3}
                      placeholder="Share your experience..."
                    />
                    <button type="submit" className="btn-primary" disabled={submittingReview}>
                      {submittingReview ? 'Submitting…' : 'Submit Review'}
                    </button>
                  </form>
                </div>
              )}

              {/* Reviews List */}
              {ngo.ratings?.length === 0 ? (
                <div className="glass-card p-6">
                  <p className="text-slate-500 text-sm">No reviews yet. Be the first!</p>
                </div>
              ) : (
                ngo.ratings.slice(0, 10).map((review, i) => (
                  <div key={i} className="glass-card p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm text-slate-900">{review.userId?.name || 'Anonymous'}</span>
                      <StarRating rating={review.rating} count={0} />
                    </div>
                    {review.comment && <p className="text-slate-500 text-sm">{review.comment}</p>}
                    <p className="text-gray-600 text-xs mt-2">{new Date(review.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* MAP TAB */}
          {activeTab === 'map' && (
            <div className="glass-card overflow-hidden">
              {hasValidCoords ? (
                <MapContainer
                  center={[coords[1], coords[0]]}
                  zoom={14}
                  style={{ height: '400px' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='© <a href="https://openstreetmap.org">OpenStreetMap</a>'
                  />
                  <Marker position={[coords[1], coords[0]]}>
                    <Popup>
                      <div style={{ color: '#dae2fd' }}>
                        <strong>{ngo.name}</strong><br />
                        {ngo.address?.city}, {ngo.address?.state}
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              ) : (
                <div className="p-8 text-center text-slate-500">
                  <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>Location not available</p>
                </div>
              )}
            </div>
          )}

          {/* POSTS TAB */}
          {activeTab === 'posts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Recent Updates</h2>
                <Link to="/feed" className="text-teal-400 text-xs hover:text-teal-300 flex items-center gap-1">
                  <Rss className="w-3.5 h-3.5" /> Full Feed
                </Link>
              </div>
              {postsLoading ? (
                <div className="flex justify-center py-8"><Spinner /></div>
              ) : ngoPosts.length === 0 ? (
                <div className="glass-card p-6 text-center text-slate-500 text-sm">
                  This NGO hasn't posted any updates yet.
                </div>
              ) : (
                ngoPosts.map((post) => (
                  <div key={post._id} className="glass-card p-4">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="badge badge-category text-[10px]">{post.postType}</span>
                      <span className="text-xs text-gray-500">{new Date(post.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{post.content}</p>
                    {post.media?.length > 0 && (
                      <div className="flex gap-2 mt-3">
                        {post.media.slice(0, 3).map((m, i) => (
                          m.type === 'video'
                            ? <video key={i} src={m.url} className="rounded-lg h-20 w-20 object-cover bg-slate-100" />
                            : <img key={i} src={m.url} alt="" className="rounded-lg h-20 w-20 object-cover" loading="lazy" />
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> {post.likeCount || 0}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {post.commentCount || 0}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* GALLERY TAB */}
          {activeTab === 'gallery' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Social Work Gallery</h2>
              {(!ngo.gallery || ngo.gallery.length === 0) ? (
                <div className="glass-card p-8 text-center text-slate-500">
                  <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400" />
                  <p>No gallery images have been uploaded yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {ngo.gallery.map((img, i) => (
                    <div key={i} className="glass-card overflow-hidden group">
                      <div className="relative aspect-video">
                        <img 
                          src={img.url} 
                          alt={img.caption || `NGO Gallery image ${i + 1}`}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                          loading="lazy" 
                        />
                      </div>
                      {img.caption && (
                        <div className="p-3 bg-white/80 backdrop-blur-sm border-t border-slate-100">
                          <p className="text-xs text-slate-700 font-medium truncate">{img.caption}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ===== SIDEBAR ===== */}
        <div className="space-y-4">
          {/* Quick Info */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-slate-900 text-sm mb-3">Contact</h3>
            <div className="space-y-2.5">
              {ngo.contactEmail && (
                <a href={`mailto:${ngo.contactEmail}`} className="flex items-center gap-2 text-sm text-slate-500 hover:text-teal-400">
                  <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{ngo.contactEmail}</span>
                </a>
              )}
              {ngo.phone && (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                  {ngo.phone}
                </div>
              )}
              {ngo.website && (
                <a href={ngo.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-slate-500 hover:text-teal-400">
                  <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">Visit Website</span>
                </a>
              )}
            </div>
          </div>

          {/* Registration Info */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-slate-900 text-sm mb-3">Registration</h3>
            <div className="space-y-2 text-sm">
              {ngo.registrationNumber && (
                <div className="flex justify-between"><span className="text-slate-500">Reg No.</span><span className="text-slate-900 font-mono text-xs">{ngo.registrationNumber}</span></div>
              )}
              {ngo.pan && (
                <div className="flex justify-between"><span className="text-slate-500">PAN</span><span className="text-slate-900 font-mono text-xs">{ngo.pan}</span></div>
              )}
              {ngo.fcraNumber && (
                <div className="flex justify-between"><span className="text-slate-500">FCRA</span><span className="text-slate-900 font-mono text-xs">{ngo.fcraNumber}</span></div>
              )}
            </div>
          </div>

          {/* Trust Breakdown */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-slate-900 text-sm mb-3">Trust Breakdown</h3>
            <div className="space-y-3">
              {[
                { label: 'Verification', max: 40, value: ngo.verificationStatus === 'verified' ? 40 : ngo.verificationStatus === 'pending' ? 10 : 0 },
                { label: 'Documents', max: 20, value: Math.min((ngo.documents?.length || 0) * 4, 20) },
                { label: 'Ratings', max: 20, value: Math.round(((ngo.avgRating - 1) / 4) * 20) },
                { label: 'Completeness', max: 10, value: Math.round((ngo.profileCompleteness || 0) / 10) },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>{item.label}</span>
                    <span>{item.value}/{item.max}</span>
                  </div>
                  <div className="h-1 rounded-full bg-slate-900/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-teal-400 transition-all duration-500"
                      style={{ width: `${(item.value / item.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ===== DONATE MODAL ===== */}
      {showDonateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="glass-card w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-1">Donate to {ngo.name}</h2>
            <p className="text-slate-500 text-sm mb-5">100% of your donation reaches the NGO.</p>
            <form onSubmit={handleDonate} className="space-y-4">
              <div>
                <label className="text-sm text-slate-500 mb-1 block">Amount (₹)</label>
                <div className="flex gap-2 mb-2">
                  {[500, 1000, 2000, 5000].map((a) => (
                    <button
                      type="button"
                      key={a}
                      onClick={() => setDonationAmount(a)}
                      className={`pill text-xs ${donationAmount == a ? 'active' : ''}`}
                    >
                      ₹{a}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  value={donationAmount}
                  onChange={(e) => setDonationAmount(e.target.value)}
                  className="input-field"
                  placeholder="Enter amount"
                  min="1"
                />
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1 block">Message (optional)</label>
                <input
                  type="text"
                  value={donationMsg}
                  onChange={(e) => setDonationMsg(e.target.value)}
                  className="input-field"
                  placeholder="Add a message..."
                />
              </div>
              {ngo.pan && (
                <div className="text-xs text-teal-400 bg-teal-500/10 border border-teal-500/20 rounded-lg px-3 py-2">
                  ✓ This NGO has PAN. Your donation may be eligible for 80G tax benefits.
                </div>
              )}
              <div className="flex gap-3">
                <button type="submit" className="btn-primary flex-1" disabled={donating}>
                  {donating ? 'Processing…' : `Donate ₹${donationAmount || 0}`}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowDonateModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== REPORT MODAL ===== */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-red-500/20 shadow-2xl rounded-xl p-6 w-full max-w-md animate-fade-up">
            <h3 className="text-xl font-bold mb-2 flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5" />
              Report NGO
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              If this organization is suspicious, inactive, or engaging in fraud, let us know. Our team reviews all reports to keep the platform safe.
            </p>
            <form onSubmit={handleReport} className="flex flex-col gap-4">
              <div>
                <label className="text-sm text-slate-500 mb-1 block">Reason for Report</label>
                <select
                  value={reportForm.reason}
                  onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
                  className="input-field"
                  required
                >
                  <option value="fraud">Financial Fraud</option>
                  <option value="fake_ngo">Fake Organization</option>
                  <option value="suspicious_documents">Suspicious Documents</option>
                  <option value="misuse_of_funds">Misuse of Funds</option>
                  <option value="misleading_info">Misleading Information</option>
                  <option value="inactive">Inactive / Unresponsive</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1 block">Additional Details (Max 1000 chars)</label>
                <textarea
                  value={reportForm.description}
                  onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                  className="input-field"
                  placeholder="Please provide specific details to help our investigation..."
                  rows="4"
                  maxLength="1000"
                ></textarea>
              </div>
              <div className="flex gap-3 mt-2">
                <button type="submit" className="flex-1 py-2 px-4 rounded bg-red-600 hover:bg-red-500 text-slate-900 font-medium transition-colors disabled:opacity-50" disabled={reporting}>
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowReportModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
