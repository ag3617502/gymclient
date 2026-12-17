import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import AuthPage from './pages/AuthPage';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Members = lazy(() => import('./pages/Members'));
const MemberDetail = lazy(() => import('./pages/MemberDetail'));
const FeeAlerts = lazy(() => import('./pages/FeeAlerts'));
const Payments = lazy(() => import('./pages/Payments'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Attendance = lazy(() => import('./pages/Attendance'));
const Plans = lazy(() => import('./pages/Plans'));
const Settings = lazy(() => import('./pages/Settings'));

function Protected({ children, roles }) {
  const { user, loading, can } = useAuth();
  if (loading) return <Spinner className="h-screen" />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !can(...roles)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  return (
    <Suspense fallback={<Spinner className="h-screen" />}>
      <Routes>
        <Route path="/login" element={!loading && user ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
        <Route path="/register" element={!loading && user ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="members" element={<Members />} />
          <Route path="members/:id" element={<MemberDetail />} />
          <Route path="fee-alerts" element={<FeeAlerts />} />
          <Route path="payments" element={<Protected roles={['owner', 'manager']}><Payments /></Protected>} />
          <Route path="analytics" element={<Protected roles={['owner', 'manager']}><Analytics /></Protected>} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="plans" element={<Plans />} />
          <Route path="settings" element={<Protected roles={['owner']}><Settings /></Protected>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
