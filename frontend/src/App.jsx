import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoadingSpinner, Navbar } from './components/common/UI';
import HomePage from './pages/HomePage';
import { LoginPage, SignupPage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import EventCreatePage from './pages/EventCreatePage';
import EventWorkspacePage from './pages/EventWorkspacePage';
import PublicEventPage from './pages/PublicEventPage';
import { AdminDashboardPage, AdminLoginPage } from './pages/AdminPage';

function ProtectedRoute({ children }) {
  const { organization, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!organization) return <Navigate to="/login" replace />;
  return children;
}

function AppShell() {
  const location = useLocation();
  const isPublicEventRoute = location.pathname.startsWith('/event/');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {!isPublicEventRoute && <Navbar />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/event/:slug" element={<PublicEventPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/new"
            element={
              <ProtectedRoute>
                <EventCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <ProtectedRoute>
                <EventWorkspacePage />
              </ProtectedRoute>
            }
          />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
