import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { VerificationBadge, Spinner, FraudScoreIndicator } from '../components/UI';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Users, Shield, AlertTriangle, TrendingUp, CheckCircle, XCircle, Trash2, Flag, FileWarning, ClipboardList, ExternalLink, LogOut, Image as ImageIcon } from 'lucide-react';

const TABS = ['overview', 'ngos', 'pending', 'flagged', 'reports', 'gallery-approvals', 'audit-logs', 'users'];

export default function AdminDashboard() {
  const { isAdmin, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [ngos, setNgos] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [pendingImages, setPendingImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyNote, setVerifyNote] = useState({});
  const [resolvingNote, setResolvingNote] = useState({});

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) { navigate('/login'); return; }
    loadData();
  }, [tab]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const { data } = await adminAPI.getStats();
        setStats(data.data);
      } else if (tab === 'ngos') {
        const { data } = await adminAPI.getNGOs({ limit: 50 });
        setNgos(data.data || []);
      } else if (tab === 'pending') {
        const { data } = await adminAPI.getNGOs({ verificationStatus: 'pending', limit: 50 });
        setNgos(data.data || []);
      } else if (tab === 'flagged') {
        const { data } = await adminAPI.getNGOs({ isFlagged: 'true', limit: 50 });
        setNgos(data.data || []);
      } else if (tab === 'users') {
        const { data } = await adminAPI.getUsers({ limit: 50 });
        setUsers(data.data || []);
      } else if (tab === 'reports') {
        const { data } = await adminAPI.getReports({ limit: 50 });
        setReports(data.data || []);
      } else if (tab === 'audit-logs') {
        const { data } = await adminAPI.getAuditLogs({ limit: 50 });
        setAuditLogs(data.data || []);
      } else if (tab === 'gallery-approvals') {
        const { data } = await adminAPI.getPendingGalleryImages({ limit: 50 });
        setPendingImages(data.data || []);
      }
    } catch (e) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id, status) => {
    try {
      await adminAPI.updateVerification(id, { status, note: verifyNote[id] || '' });
      toast.success(`NGO marked as ${status}`);
      loadData();
    } catch (e) {
      toast.error('Failed to update verification');
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await adminAPI.deleteNGO(id);
      toast.success('NGO deleted');
      loadData();
    } catch (e) {
      toast.error('Delete failed');
    }
  };

  const handleToggleFlag = async (id, isFlagged) => {
    try {
      await adminAPI.toggleFlag(id, { isFlagged: !isFlagged });
      toast.success(isFlagged ? 'Unflagged' : 'Flagged');
      loadData();
    } catch (e) {
      toast.error('Failed');
    }
  };

  const handleResolveReport = async (id, status) => {
    try {
      await adminAPI.resolveReport(id, { status, adminNote: resolvingNote[id] || '' });
      toast.success(`Report ${status}`);
      loadData();
    } catch (e) {
      toast.error('Failed to resolve report');
    }
  };

  const verifyDoc = async (ngoId, docId, status) => {
    try {
      await adminAPI.verifyDocument(ngoId, docId, { status, adminNote: verifyNote[docId] || '' });
      toast.success(`Document ${status}`);
      loadData();
    } catch (e) {
      toast.error('Failed');
    }
  };

  const handleVerifyGalleryImage = async (ngoId, imageId, status) => {
    try {
      if (!ngoId || !imageId) return;
      await adminAPI.verifyGalleryImage(ngoId, imageId, { status, adminNote: verifyNote[imageId] || '' });
      toast.success(`Image ${status}`);
      loadData();
    } catch (e) {
      toast.error('Failed to moderate image');
    }
  };

  const StatCard = ({ icon: Icon, label, value, color = 'blue' }) => (
    <div className="glass-card p-5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-${color}-50 border border-${color}-100`}>
        <Icon className={`w-5 h-5 text-${color}-600`} />
      </div>
      <div className="text-2xl font-black text-slate-900">{value ?? '—'}</div>
      <div className="text-sm text-slate-500 mt-0.5">{label}</div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 pt-0">
      {/* Admin Portal Top Bar */}
      <div className="fixed inset-0 z-10 pointer-events-none">
        <div className="w-64 h-full bg-white border-r border-blue-100 shadow-sm pointer-events-auto flex flex-col p-5 hidden md:flex">
          {/* Brand */}
          <div className="flex items-center gap-3 pb-5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center shadow-md shadow-blue-200">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900">VeriTrust NGO</p>
              <p className="text-xs text-blue-600 font-semibold">Admin Portal</p>
            </div>
          </div>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-1">Management</div>
          <nav className="space-y-0.5 flex-1">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'ngos', label: 'All NGOs', icon: Shield },
            { id: 'pending', label: 'Pending', icon: TrendingUp },
            { id: 'flagged', label: 'Flagged', icon: AlertTriangle },
            { id: 'reports', label: 'Reports', icon: FileWarning },
            { id: 'gallery-approvals', label: 'Gallery Approval', icon: ImageIcon },
            { id: 'audit-logs', label: 'Audit Logs', icon: ClipboardList },
            { id: 'users', label: 'Users', icon: Users },
          ].map(({ id, label, icon: Icon }) => (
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
        
        <div className="mt-8 border-t border-blue-50 pt-4 space-y-1">
          <Link to="/" className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-all">
            <ExternalLink className="w-4 h-4" />
            View Public Site
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all">
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
        </div>
      </div>

      {/* Main content offset for fixed sidebar */}
      <div className="hidden md:block w-64 flex-shrink-0" />

      {/* Main */}
      <main className="flex-1 p-6 overflow-auto">
        {/* Mobile tab bar */}
        <div className="flex gap-2 flex-wrap mb-6 md:hidden">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`pill capitalize ${tab === t ? 'active' : ''}`}>{t}</button>
          ))}
        </div>

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-black text-slate-900 capitalize">{tab.replace('-', ' ')}</h1>
          <span className="text-sm text-slate-500 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">Admin Panel</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size="lg" /></div>
        ) : (
          <>
            {/* ===== OVERVIEW ===== */}
            {tab === 'overview' && stats && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard icon={Shield} label="Total NGOs" value={stats.ngos.total} color="blue" />
                  <StatCard icon={CheckCircle} label="Verified" value={stats.ngos.verified} color="green" />
                  <StatCard icon={TrendingUp} label="Pending" value={stats.ngos.pending} color="yellow" />
                  <StatCard icon={AlertTriangle} label="Flagged" value={stats.ngos.flagged} color="red" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard icon={XCircle} label="Rejected" value={stats.ngos.rejected} color="red" />
                  <StatCard icon={Users} label="Total Users" value={stats.users.total} color="indigo" />
                  <StatCard icon={TrendingUp} label="Total Donations" value={stats.donations?.totalAmount ? `₹${stats.donations.totalAmount.toLocaleString('en-IN')}` : '₹0'} color="blue" />
                </div>

                {/* Recent NGOs */}
                <div className="glass-card p-5">
                  <h2 className="font-bold text-slate-900 mb-4">Recent NGOs</h2>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Status</th>
                        <th>Trust</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentNGOs?.map((n) => (
                        <tr key={n._id}>
                          <td className="text-slate-900 font-medium">{n.name}</td>
                          <td className="text-slate-500">{n.category}</td>
                          <td><VerificationBadge status={n.verificationStatus} /></td>
                          <td className="text-teal-400 font-bold">{n.trustScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===== NGO TABLE (all / pending / flagged) ===== */}
            {['ngos', 'pending', 'flagged'].includes(tab) && (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Status</th>
                        <th>Trust</th>
                        <th>Fraud</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ngos.length === 0 ? (
                        <tr><td colSpan={6} className="text-center text-gray-500 py-8">No NGOs found</td></tr>
                      ) : (
                        ngos.map((ngo) => (
                          <tr key={ngo._id}>
                            <td>
                              <div className="font-medium text-slate-900 text-sm">{ngo.name}</div>
                              <div className="text-gray-500 text-xs">{ngo.address?.city}</div>
                            </td>
                            <td className="text-slate-500 text-sm">{ngo.category}</td>
                            <td><VerificationBadge status={ngo.verificationStatus} /></td>
                            <td>
                              <span className="font-bold text-teal-400">{ngo.trustScore}</span>
                            </td>
                            <td className="w-32">
                              <FraudScoreIndicator score={ngo.fraudScore || 0} />
                            </td>
                            <td>
                              <div className="flex flex-wrap gap-1.5">
                                {ngo.verificationStatus !== 'verified' && (
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      placeholder="Note…"
                                      className="input-field py-1 text-xs w-24"
                                      value={verifyNote[ngo._id] || ''}
                                      onChange={(e) => setVerifyNote((p) => ({ ...p, [ngo._id]: e.target.value }))}
                                    />
                                    <button
                                      onClick={() => handleVerify(ngo._id, 'verified')}
                                      className="text-xs btn-primary py-1 px-2"
                                      title="Approve"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                                {ngo.verificationStatus !== 'rejected' && (
                                  <button
                                    onClick={() => handleVerify(ngo._id, 'rejected')}
                                    className="btn-danger py-1 px-2 text-xs"
                                    title="Reject"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleToggleFlag(ngo._id, ngo.isFlagged)}
                                  className={`py-1 px-2 text-xs rounded-lg border transition-colors ${
                                    ngo.isFlagged
                                      ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
                                      : 'bg-slate-900/5 text-slate-500 border-white/10'
                                  }`}
                                  title={ngo.isFlagged ? 'Unflag' : 'Flag'}
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(ngo._id, ngo.name)}
                                  className="btn-danger py-1 px-2 text-xs"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===== USERS ===== */}
            {tab === 'users' && (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u._id}>
                          <td className="text-slate-900 font-medium">{u.name}</td>
                          <td className="text-slate-500 text-sm">{u.email}</td>
                          <td><span className="badge badge-category">{u.role}</span></td>
                          <td className="text-gray-500 text-sm">{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===== REPORTS ===== */}
            {tab === 'reports' && (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="data-table min-w-full">
                    <thead>
                      <tr>
                        <th>NGO</th>
                        <th>Reason & Details</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.length === 0 ? (
                        <tr><td colSpan={4} className="text-center text-gray-500 py-8">No reports found</td></tr>
                      ) : (
                        reports.map((r) => (
                          <tr key={r._id}>
                            <td>
                              <div className="font-medium text-slate-900 text-sm">{r.ngoId?.name || 'Unknown'}</div>
                              {r.ngoId?.isFlagged && <span className="text-xs text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded ml-1">Flagged</span>}
                            </td>
                            <td>
                              <div className="text-rose-400 text-xs font-bold uppercase tracking-wider">{r.reason.replace('_', ' ')}</div>
                              <div className="text-slate-500 text-sm mt-1 max-w-sm whitespace-pre-wrap">{r.description || 'No description provided'}</div>
                              <div className="text-xs text-gray-500 mt-2">By {r.reporterId?.name || 'Unknown User'}</div>
                            </td>
                            <td>
                              <span className={`badge ${r.status === 'pending' ? 'badge-pending' : (r.status === 'resolved' ? 'badge-verified' : 'bg-gray-500/20 text-slate-500')}`}>
                                {r.status}
                              </span>
                            </td>
                            <td>
                              {r.status === 'pending' && (
                                <div className="flex flex-col gap-2 w-32">
                                  <input
                                    type="text"
                                    placeholder="Admin Note…"
                                    className="input-field py-1 text-xs"
                                    value={resolvingNote[r._id] || ''}
                                    onChange={(e) => setResolvingNote((p) => ({ ...p, [r._id]: e.target.value }))}
                                  />
                                  <div className="flex gap-2">
                                    <button onClick={() => handleResolveReport(r._id, 'resolved')} className="btn-primary py-1 px-2 text-xs flex-1">Resolve</button>
                                    <button onClick={() => handleResolveReport(r._id, 'dismissed')} className="btn-secondary py-1 px-2 text-xs flex-1">Dismiss</button>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===== AUDIT LOGS ===== */}
            {tab === 'audit-logs' && (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="data-table w-full text-sm">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Admin</th>
                        <th>Action</th>
                        <th>Target</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.length === 0 ? (
                        <tr><td colSpan={5} className="text-center text-gray-500 py-8">No audit logs found</td></tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log._id}>
                            <td className="text-gray-500 text-xs whitespace-nowrap">{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                            <td className="text-teal-400 font-medium">{log.adminName || 'Admin'}</td>
                            <td>
                              <span className="font-mono text-[10px] bg-slate-900/10 px-2 py-1 rounded text-slate-600 border border-white/20">
                                {log.action}
                              </span>
                            </td>
                            <td className="text-slate-500 bg-slate-100/20 px-2 py-1 rounded">
                              <span className="text-xs text-slate-900 opacity-50 uppercase tracking-widest">{log.targetType}</span> <br/>
                              <span className="font-mono text-xs">{log.targetName || log.targetId?.slice(-6) || 'Unknown'}</span>
                            </td>
                            <td className="text-slate-500 text-xs font-mono max-w-xs truncate" title={JSON.stringify(log.details)}>
                              {JSON.stringify(log.details)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===== GALLERY APPROVALS ===== */}
            {tab === 'gallery-approvals' && (
              <div className="space-y-4">
                {pendingImages.length === 0 ? (
                  <div className="glass-card p-12 text-center text-slate-500">
                    <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-30 text-slate-400" />
                    <p>No gallery images pending moderation.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {pendingImages.map((img) => (
                      <div key={img.imageId} className="glass-card overflow-hidden flex flex-col">
                        <div className="relative aspect-video bg-slate-900 border-b border-white/10">
                          <img src={img.url} alt="Pending Mod" className="w-full h-full object-contain" />
                          <div className="absolute top-2 right-2 badge badge-pending shadow-sm drop-shadow backdrop-blur-md bg-amber-500/80 text-white border-0">Pending Review</div>
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                          <p className="text-xs text-slate-400 font-mono mb-1">{new Date(img.uploadedAt).toLocaleString('en-IN')}</p>
                          <p className="text-sm font-bold text-slate-900 mb-1">{img.ngoName}</p>
                          {img.caption && <p className="text-sm text-slate-600 mb-3 italic">"{img.caption}"</p>}
                          
                          <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-2">
                            <input
                              type="text"
                              placeholder="Reason if rejecting..."
                              className="input-field py-1.5 text-xs bg-slate-50"
                              value={verifyNote[img.imageId] || ''}
                              onChange={(e) => setVerifyNote((p) => ({ ...p, [img.imageId]: e.target.value }))}
                            />
                            <div className="flex gap-2">
                              <button onClick={() => handleVerifyGalleryImage(img.ngoId, img.imageId, 'verified')} className="btn-primary flex-1 py-1.5 text-xs bg-green-600 hover:bg-green-500 border-green-500">
                                <CheckCircle className="w-3.5 h-3.5 mx-auto" /> Approve
                              </button>
                              <button onClick={() => handleVerifyGalleryImage(img.ngoId, img.imageId, 'rejected')} className="btn-danger flex-1 py-1.5 text-xs">
                                <XCircle className="w-3.5 h-3.5 mx-auto" /> Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
