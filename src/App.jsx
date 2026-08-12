import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import AlertToast from './components/AlertToast';
import Dashboard from './pages/Dashboard';
import LiveTracking from './pages/LiveTracking';
import EntryLog from './pages/EntryLog';
import BusManagement from './pages/BusManagement';
import DriverManagement from './pages/DriverManagement';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';
import ws from './services/websocket';
import { getAlerts } from './services/api';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
      <div className="loading-state"><div className="spinner" /><span>Loading...</span></div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function AppContent() {
  const { user } = useAuth();
  const [wsStatus, setWsStatus] = useState('disconnected');
  const [toasts, setToasts] = useState([]);
  const [alertCount, setAlertCount] = useState(0);
  const [busPositions, setBusPositions] = useState({});
  const toastId = useRef(0);

  const addToast = useCallback((type, title, message) => {
    const id = ++toastId.current;
    setToasts(prev => [...prev.slice(-4), { id, type, title, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 7000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useEffect(() => {
    if (!user) return;

    getAlerts({ resolved: false, limit: 200 })
      .then(data => setAlertCount(data.filter(a => !a.is_resolved).length))
      .catch(() => {});

    ws.connect(setWsStatus);

    ws.on('connected', () => {
      addToast('success', 'System Online', 'Real-time dashboard connected');
    });

    ws.on('bus_location', (msg) => {
      setBusPositions(prev => ({ ...prev, [msg.bus_id]: msg }));
    });

    ws.on('entry', (msg) => {
      addToast('info', `Bus Entered — ${msg.bus_number}`,
        `${msg.students} students | Speed: ${msg.speed?.toFixed(1)} km/h | Driver: ${msg.driver_verified ? '✓ Verified' : '⚠ Mismatch'}`
      );
    });

    ws.on('exit', (msg) => {
      addToast('info', `Bus Exited — ${msg.bus_number}`, `Departed at ${new Date(msg.exit_time).toLocaleTimeString()}`);
    });

    ws.on('alert', (msg) => {
      const type = msg.severity === 'critical' || msg.alert_type === 'driver_mismatch' ? 'danger'
        : msg.severity === 'high' ? 'warning' : 'info';
      addToast(type, `⚠ Alert: ${msg.bus_number || 'System'}`, msg.message);
      setAlertCount(c => c + 1);
    });

    const pingInterval = setInterval(() => ws.ping(), 30000);

    return () => {
      clearInterval(pingInterval);
      ws.disconnect();
    };
  }, [user, addToast]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={
          <ProtectedRoute>
            <div className="app-layout">
              <Sidebar wsStatus={wsStatus} alertCount={alertCount} />
              <main className="main-content">
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard busPositions={busPositions} />} />
                  <Route path="/tracking"  element={<LiveTracking busPositions={busPositions} />} />
                  <Route path="/entries"   element={<EntryLog addToast={addToast} />} />
                  <Route path="/buses"     element={<BusManagement addToast={addToast} />} />
                  <Route path="/drivers"   element={<DriverManagement addToast={addToast} />} />
                  <Route path="/alerts"    element={<Alerts onResolve={() => setAlertCount(c => Math.max(0, c - 1))} />} />
                  <Route path="/reports"   element={<Reports />} />
                </Routes>
              </main>
              <AlertToast toasts={toasts} onDismiss={dismissToast} />
            </div>
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
