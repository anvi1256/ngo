import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import NGOListings from './pages/NGOListings';
import NGODetail from './pages/NGODetail';
import MapPage from './pages/MapPage';
import AuthPage from './pages/AuthPage';
import AdminDashboard from './pages/AdminDashboard';
import SocialFeed from './pages/SocialFeed';
import NGODashboard from './pages/NGODashboard';
import ProtectedRoute, { RedirectAuthenticated } from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Auto-redirects NGO user to their dashboard using ngoProfile.ngoId
function NGODashboardRedirect() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user?.ngoProfile?.ngoId) {
      navigate(`/ngo-dashboard/${user.ngoProfile.ngoId}`, { replace: true });
    }
  }, [user, navigate]);
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-slate-500 text-sm">Loading your dashboard…</div>
    </div>
  );
}

function PublicLayout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

function AdminLayout() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

function NGOLayout() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-32 text-center">
      <div className="text-7xl mb-4">404</div>
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Page Not Found</h2>
      <a href="/" className="btn-primary mt-4">Go Home</a>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid rgba(148,163,184,0.2)',
              borderRadius: '0.75rem',
              fontSize: '0.875rem',
            },
            success: { iconTheme: { primary: '#10B981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#F43F5E', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Auth pages redirect if already logged in */}
          <Route element={<RedirectAuthenticated />}>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />
          </Route>

          {/* Admin Portal - Locked strictly to Admins, No Public Navbar */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
            </Route>
          </Route>

          {/* NGO Portal - Locked strictly to NGOs, No Public Navbar */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'ngo']} />}>
            <Route element={<NGOLayout />}>
              <Route path="/ngo-dashboard/:id" element={<NGODashboard />} />
              <Route path="/ngo-dashboard" element={<NGODashboardRedirect />} />
            </Route>
          </Route>

          {/* Public / Donor App with standard Navbar */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/ngos" element={<NGOListings />} />
            <Route path="/ngos/:id" element={<NGODetail />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/feed" element={<SocialFeed />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
