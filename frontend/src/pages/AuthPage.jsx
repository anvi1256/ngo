import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['Education', 'Health', 'Environment', 'Women Empowerment', 'Child Welfare', 'Animal Welfare', 'Disaster Relief', 'Rural Development', 'Arts & Culture', 'Other'];

export default function AuthPage() {
  const [tab, setTab] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const { login, register, loading } = useAuth();
  const navigate = useNavigate();

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '', email: '', password: '', role: 'user',
    organizationName: '', registrationNumber: '', category: '',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    const result = await login(loginForm.email, loginForm.password);
    if (result.success) {
      toast.success('Welcome back!');
      if (result.user?.role === 'admin') {
        navigate('/admin');
      } else if (result.user?.role === 'ngo' && result.user?.ngoProfile?.ngoId) {
        navigate(`/ngo-dashboard/${result.user.ngoProfile.ngoId}`);
      } else {
        navigate('/feed');
      }
    } else {
      toast.error(result.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const result = await register(registerForm);
    if (result.success) {
      toast.success('Account created!');
      if (result.user?.role === 'admin') {
        navigate('/admin');
      } else if (result.user?.role === 'ngo' && result.user?.ngoProfile?.ngoId) {
        navigate(`/ngo-dashboard/${result.user.ngoProfile.ngoId}`);
      } else {
        navigate('/feed');
      }
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-500 items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/2 translate-y-1/2" />
        <div className="max-w-md relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black text-white">VeriTrust NGO</span>
          </div>
          <h2 className="text-4xl font-black text-white leading-tight mb-4">
            Join 2,400+ Verified NGOs
          </h2>
          <p className="text-blue-100 text-lg leading-relaxed mb-8">
            Build trust, reach donors, and make a verified impact. VeriTrust powers transparency in India's social sector.
          </p>
          <div className="space-y-4">
            {[
              { icon: '✅', text: 'Verified badge increases donor trust' },
              { icon: '📊', text: 'Dynamic trust score algorithm' },
              { icon: '🛡️', text: 'Fraud detection protects donors' },
              { icon: '💰', text: 'Integrated donation tracking' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 text-blue-100 text-sm">
                <span>{item.icon}</span>
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-[#F0F7FF]">
        <div className="w-full max-w-md">
          {/* Logo for mobile */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-black text-blue-700">VeriTrust NGO</span>
          </div>

          {/* Tab Switcher */}
          <div className="flex rounded-xl overflow-hidden border border-blue-100 mb-8 bg-white">
            {['login', 'register'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-3 text-sm font-semibold capitalize transition-all ${
                  tab === t
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-blue-700 hover:bg-blue-50'
                }`}
              >
                {t === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* LOGIN FORM */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm text-slate-500 mb-1.5 block">Email</label>
                <input
                  id="login-email"
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  className="input-field"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1.5 block">Password</label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                    className="input-field pr-10"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
              <p className="text-center text-sm text-gray-500">
                Try: admin@ngoplatform.in / Admin@1234
              </p>
            </form>
          )}

          {/* REGISTER FORM */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-sm text-slate-500 mb-1.5 block">Full Name</label>
                <input
                  id="reg-name"
                  type="text"
                  value={registerForm.name}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, name: e.target.value }))}
                  className="input-field"
                  placeholder="Your name"
                  required
                />
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1.5 block">Email</label>
                <input
                  id="reg-email"
                  type="email"
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, email: e.target.value }))}
                  className="input-field"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div>
                <label className="text-sm text-slate-500 mb-1.5 block">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm((p) => ({ ...p, password: e.target.value }))}
                  className="input-field"
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                />
              </div>
              {/* Role selector */}
              <div>
                <label className="text-sm text-slate-500 mb-1.5 block">I am a…</label>
                <div className="grid grid-cols-3 gap-2">
                  {['user', 'ngo'].map((role) => (
                    <button
                      type="button"
                      key={role}
                      onClick={() => setRegisterForm((p) => ({ ...p, role }))}
                      className={`py-2.5 rounded-lg border text-sm font-medium capitalize transition-all ${
                        registerForm.role === role
                          ? 'border-teal-500 bg-teal-500/15 text-teal-400'
                          : 'border-white/10 text-slate-500 hover:border-white/30'
                      }`}
                    >
                      {role === 'user' ? '👤 Donor' : '🏛️ NGO'}
                    </button>
                  ))}
                </div>
              </div>

              {/* NGO-specific fields */}
              {registerForm.role === 'ngo' && (
                <div className="space-y-3 p-4 rounded-xl bg-slate-900/5 border border-teal-500/20">
                  <p className="text-teal-400 text-xs font-semibold uppercase tracking-wide">NGO Details</p>
                  <input
                    id="reg-org-name"
                    type="text"
                    value={registerForm.organizationName}
                    onChange={(e) => setRegisterForm((p) => ({ ...p, organizationName: e.target.value }))}
                    className="input-field"
                    placeholder="Organization Name *"
                    required
                  />
                  <input
                    type="text"
                    value={registerForm.registrationNumber}
                    onChange={(e) => setRegisterForm((p) => ({ ...p, registrationNumber: e.target.value }))}
                    className="input-field"
                    placeholder="Registration Number"
                  />
                  <select
                    value={registerForm.category}
                    onChange={(e) => setRegisterForm((p) => ({ ...p, category: e.target.value }))}
                    className="input-field"
                  >
                    <option value="">Select Category</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}

              <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                {loading ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
