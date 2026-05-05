import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './UI';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // If not allowed, send to their respective home pages
    if (user?.role === 'admin') return <Navigate to="/admin" replace />;
    if (user?.role === 'ngo' && user?.ngoProfile?.ngoId) return <Navigate to={`/ngo-dashboard/${user.ngoProfile.ngoId}`} replace />;
    return <Navigate to="/feed" replace />;
  }

  return <Outlet />;
}

export function RedirectAuthenticated() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (isAuthenticated) {
    if (user?.role === 'admin') return <Navigate to="/admin" replace />;
    if (user?.role === 'ngo' && user?.ngoProfile?.ngoId) return <Navigate to={`/ngo-dashboard/${user.ngoProfile.ngoId}`} replace />;
    return <Navigate to="/feed" replace />;
  }

  return <Outlet />;
}
