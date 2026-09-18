import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import LandingPage from '@/pages/LandingPage';
import SignInPage from '@/pages/SignInPage';
import SignUpPage from '@/pages/SignUpPage';
import TenantAdminPage from '@/pages/TenantAdminPage';
import TenantPublicPage from '@/pages/TenantPublicPage';
import SiteAdminPage from '@/pages/SiteAdminPage';
import { useEffect, type ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/signin" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { isAdmin, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-deep">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-gold/30 border-t-gold rounded-full animate-spin" />
        <p className="text-white/60 text-sm font-medium">Loading...</p>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user, tenant, isAdmin, loading } = useAuth();

  useEffect(() => {
    // Scroll to top on route change
  }, []);

  if (loading) return <LoadingScreen />;

  function getRedirectPath() {
    if (isAdmin) return '/admin';
    if (tenant?.slug) return `/${tenant.slug}/admin`;
    return '/admin';
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/signin" element={user ? <Navigate to={getRedirectPath()} replace /> : <SignInPage />} />
      <Route path="/signup" element={user ? <Navigate to={getRedirectPath()} replace /> : <SignUpPage />} />
      <Route path="/admin" element={<AdminRoute><SiteAdminPage /></AdminRoute>} />
      <Route path="/:slug/admin" element={<ProtectedRoute><TenantAdminPage /></ProtectedRoute>} />
      <Route path="/:slug" element={<TenantPublicPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
