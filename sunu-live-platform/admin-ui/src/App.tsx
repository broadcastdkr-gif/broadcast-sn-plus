import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import StreamManager from './pages/StreamManager';
import Logs from './pages/Logs';
import Monitoring from './pages/Monitoring';
import Recordings from './pages/Recordings';
import VPSMonitor from './pages/VPSMonitor';
import Layout from './components/Layout';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="streams" element={<StreamManager />} />
            <Route path="recordings" element={<Recordings />} />
            <Route path="logs" element={<Logs />} />
            <Route path="monitoring" element={<Monitoring />} />
            <Route path="vps" element={<VPSMonitor />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

