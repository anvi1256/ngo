import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, Shield, LogOut, User, LayoutDashboard } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout, isAuthenticated, isAdmin, isNGO } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMenuOpen(false);
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/ngos', label: 'Explore NGOs' },
    { to: '/feed', label: 'Activity Feed' },
    { to: '/map', label: 'Map' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-md border-b border-blue-100 shadow-sm">
      <div className="flex justify-between items-center w-full px-4 sm:px-8 py-3.5 max-w-screen-2xl mx-auto">
        {/* Logo */}
        <Link to="/" className="text-xl font-black text-blue-600 tracking-tight flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center shadow-md shadow-blue-200">
            <Shield className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="gradient-text">VeriTrust NGO</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1 font-medium">
          {navLinks.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`px-4 py-2 rounded-lg text-sm transition-all duration-200 ${
                isActive(to)
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Auth Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link to="/admin" className="px-3 py-2 text-slate-600 flex items-center gap-2 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all text-sm">
                  <LayoutDashboard className="w-4 h-4" /> Admin
                </Link>
              )}
              {isNGO && (
                <Link
                  to={user?.ngoProfile?.ngoId ? `/ngo-dashboard/${user.ngoProfile.ngoId}` : '/ngo-dashboard'}
                  className="px-3 py-2 text-slate-600 flex items-center gap-2 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all text-sm font-medium"
                >
                  <LayoutDashboard className="w-4 h-4" /> My Dashboard
                </Link>
              )}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center">
                  <User className="w-3 h-3 text-white" />
                </div>
                <span className="text-sm font-semibold text-slate-800">{user.name.split(' ')[0]}</span>
                <span className="px-2 py-0.5 bg-blue-100 rounded-full text-blue-700 text-[9px] font-bold uppercase tracking-wide">{user.role}</span>
              </div>
              <button onClick={handleLogout} className="px-3 py-2 text-slate-500 flex items-center gap-2 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all text-sm">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="px-4 py-2 text-slate-600 font-semibold text-sm hover:text-blue-700 transition-all rounded-lg hover:bg-blue-50">Login</Link>
              <Link to="/register" className="btn-primary text-sm">Get Started</Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-all"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-blue-100 px-4 py-4 space-y-1 shadow-lg">
          {navLinks.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={`block px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive(to) ? 'text-blue-700 bg-blue-50 font-semibold' : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {label}
            </Link>
          ))}
          <div className="pt-3 border-t border-blue-50 flex flex-col gap-1">
            {isAuthenticated ? (
              <>
                {isAdmin && <Link to="/admin" onClick={() => setMenuOpen(false)} className="text-slate-600 py-2 px-4 rounded-xl hover:bg-blue-50 flex items-center gap-2"><LayoutDashboard className="w-4 h-4"/>Admin Portal</Link>}
                {isNGO && (
                  <Link
                    to={user?.ngoProfile?.ngoId ? `/ngo-dashboard/${user.ngoProfile.ngoId}` : '/ngo-dashboard'}
                    onClick={() => setMenuOpen(false)}
                    className="text-slate-600 py-2 px-4 rounded-xl hover:bg-blue-50 flex items-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4"/>My Dashboard
                  </Link>
                )}
                <button onClick={handleLogout} className="text-red-500 text-left py-2 px-4 rounded-xl hover:bg-red-50">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="text-slate-600 py-2 px-4 rounded-xl hover:bg-blue-50">Login</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary text-center mt-1">Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
