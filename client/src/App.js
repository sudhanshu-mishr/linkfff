import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AppLayout from './components/layout/AppLayout';
import AuthPage from './components/auth/AuthPage';
import DiscoverPage from './components/discover/DiscoverPage';
import ProfilePage from './components/profile/ProfilePage';
import ChatListPage from './components/chat/ChatListPage';
import ChatThreadPage from './components/chat/ChatThreadPage';
import LinkInBioPage from './components/profile/LinkInBioPage';
import LinkUPage from './components/linku/LinkUPage';
import ConnectionsPage from './components/profile/ConnectionsPage';
import './components/ui/styles.css';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/discover" replace />;
  return children;
}

function LoadingScreen() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 16,
      background: 'var(--bg)',
    }}>
      <div style={{
        width: 56,
        height: 56,
        background: 'linear-gradient(135deg, var(--primary), var(--accent))',
        borderRadius: 16,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 24,
        animation: 'pulse 1.5s ease infinite',
      }}>✦</div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/auth" element={<PublicRoute><div className="animate-fade-in"><AuthPage /></div></PublicRoute>} />
      <Route path="/link/:username" element={<LinkInBioPage />} />

      {/* Protected routes with app layout */}
      <Route path="/discover" element={<ProtectedRoute><AppLayout><div className="animate-fade-in"><DiscoverPage /></div></AppLayout></ProtectedRoute>} />
      <Route path="/linku" element={<ProtectedRoute><AppLayout><LinkUPage /></AppLayout></ProtectedRoute>} />
      <Route path="/profile/me" element={<ProtectedRoute><AppLayout><div className="animate-fade-in"><ProfilePage /></div></AppLayout></ProtectedRoute>} />
      <Route path="/u/:username" element={<ProtectedRoute><AppLayout><div className="animate-fade-in"><ProfilePage /></div></AppLayout></ProtectedRoute>} />
      <Route path="/messages" element={<ProtectedRoute><AppLayout><div className="animate-fade-in"><ChatListPage /></div></AppLayout></ProtectedRoute>} />
      <Route path="/messages/:userId" element={<ProtectedRoute><ChatThreadPage /></ProtectedRoute>} />
      <Route path="/connections/:tab?" element={<ProtectedRoute><AppLayout><div className="animate-fade-in"><ConnectionsPage /></div></AppLayout></ProtectedRoute>} />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/discover" replace />} />
      <Route path="*" element={<Navigate to="/discover" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
                borderRadius: '14px',
                fontSize: '14px',
                fontFamily: 'var(--font-body)',
                fontWeight: '500',
                boxShadow: 'var(--shadow-lg)',
                maxWidth: '360px',
                padding: '12px 16px',
              },
              success: { iconTheme: { primary: 'var(--success)', secondary: '#fff' } },
              error:   { iconTheme: { primary: 'var(--error)',   secondary: '#fff' } },
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
