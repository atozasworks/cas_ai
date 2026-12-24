import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import AuthPage from './components/Common/AuthPage';
import LandingPage from './components/Common/LandingPage';
import SplashScreen from './components/Mobile/SplashScreen';
import Navbar from './components/Common/Navbar';
import BottomNav from './components/Mobile/BottomNav';
import DashboardPage from './components/Dashboard/DashboardPage';
import AnalyticsPage from './components/Analytics/AnalyticsPage';
import SettingsPage from './components/Dashboard/SettingsPage';
import EmergencyOverlay from './components/Emergency/EmergencyOverlay';
import VehicleNearbyPopup from './components/Dashboard/VehicleNearbyPopup';
import BlackSpotAlert from './components/Dashboard/BlackSpotAlert';
import ZoneAlert from './components/Dashboard/ZoneAlert';
import SpeedLimitSign from './components/Dashboard/SpeedLimitSign';
import HazardAlert from './components/Dashboard/HazardAlert';
import ReportDanger from './components/Dashboard/ReportDanger';
import { TripProvider, useTrip } from './context/TripContext';
import SafeReachPage from './components/Trip/SafeReachPage';
import LiveTripPage from './components/Trip/LiveTripPage';
import { WalkProvider, useWalk } from './context/WalkContext';
import RidePage from './components/Ride/RidePage';
import RoadUserAlert from './components/Ride/RoadUserAlert';
import BreakReminder from './components/Dashboard/BreakReminder';
import AmbulanceAlert from './components/Ambulance/AmbulanceAlert';
import SirenButton from './components/Ambulance/SirenButton';
import ScorePage from './components/Score/ScorePage';
import AccidentHelpPage from './components/Help/AccidentHelpPage';
import { AdminAuthProvider } from './context/AdminAuthContext';
import AdminLogin from './components/Admin/AdminLogin';
import AdminRoute from './components/Admin/AdminRoute';
import AdminLayout from './components/Admin/AdminLayout';
import AdminDashboard from './components/Admin/AdminDashboard';
import AdminUsers from './components/Admin/AdminUsers';
import AdminAlerts from './components/Admin/AdminAlerts';
import AdminBlackSpots from './components/Admin/AdminBlackSpots';
import AdminHazards from './components/Admin/AdminHazards';
import AdminAmbulances from './components/Admin/AdminAmbulances';
import AdminEmergencyContacts from './components/Admin/AdminEmergencyContacts';
import AdminSettings from './components/Admin/AdminSettings';
import AdminLegal from './components/Admin/AdminLegal';
import MobileTrackScreen from './components/Mobile/MobileTrackScreen';
import PwaInstallBanner from './components/Common/PwaInstallBanner';
import LegalPage from './components/Legal/LegalPage';
import { useIsMobile } from './hooks/useIsMobile';

function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

/** Hazards and accident-prone places are reported here. */
function ReportDangerPage() {
  return (
    <div className="settings-page mobile-page-padding mobile-main">
      <ReportDanger />
    </div>
  );
}

/** Quick buttons on the phone's map screen; Home has them in the page. What is running stays visible on every page. */
function QuickActions({ pathname }) {
  const { trip } = useTrip();
  const { walkKind } = useWalk();
  const sharing = trip?.status === 'active';
  const driving = pathname === '/track';
  const walking = walkKind && pathname !== '/ride';
  if (pathname === '/safe-reach' || (!driving && !sharing && !walking)) return null;
  return (
    <div className="quick-actions">
      {walking && (
        <Link to="/ride" className="quick-action is-walking">
          {walkKind === 'cycle' ? '🚲 Bicycle is on' : '🚶 Walking is on'}
        </Link>
      )}
      {(driving || sharing) && <Link to="/safe-reach" className={`quick-action is-trip${sharing ? ' is-sharing' : ''}`}>
        {sharing ? '🟢 Sharing' : '🛡️ Safe Reach'}
      </Link>}
      {driving && <Link to="/accident-help" className="quick-action is-help">🚑 Accident help</Link>}
      {driving && <Link to="/black-spots" className="quick-action is-hazard">⚠️ Report danger</Link>}
    </div>
  );
}

function TrackRoute() {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileTrackScreen />;
  return <Navigate to="/home" replace />;
}

function MobileLoginGate({ initialMode = 'login' }) {
  const { isAuthenticated } = useAuth();
  const isMobile = useIsMobile();
  const [splashDone, setSplashDone] = useState(false);

  if (isAuthenticated) return null; // redirect handled by parent
  if (isMobile && !splashDone) {
    return <SplashScreen onFinish={() => setSplashDone(true)} />;
  }
  return <AuthPage initialMode={initialMode} />;
}

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();
  const isMobile = useIsMobile();
  // The admin panel has its own login, header and menu.
  const { pathname } = useLocation();
  const isAdminPath = /^\/home\/admin(\/|$)/.test(pathname);
  const [showWelcomeSplash, setShowWelcomeSplash] = useState(() =>
    typeof window !== 'undefined' && window.sessionStorage.getItem('cas_show_welcome_splash') === '1'
  );

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (isAuthenticated && isMobile && showWelcomeSplash && !isAdminPath) {
    return (
      <SplashScreen
        onFinish={() => {
          if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('cas_show_welcome_splash');
          setShowWelcomeSplash(false);
        }}
      />
    );
  }

  return (
    <>
      {isAuthenticated && !isAdminPath && <Navbar />}
      {isAuthenticated && <EmergencyOverlay />}
      {isAuthenticated && <VehicleNearbyPopup />}
      {isAuthenticated && <BlackSpotAlert />}
      {isAuthenticated && <HazardAlert />}
      {isAuthenticated && <ZoneAlert />}
      {isAuthenticated && <RoadUserAlert />}
      {isAuthenticated && <AmbulanceAlert />}
      {isAuthenticated && <BreakReminder />}
      {isAuthenticated && !isAdminPath && <SirenButton />}
      {isAuthenticated && !isAdminPath && <SpeedLimitSign hidden={pathname === '/ride'} />}
      {isAuthenticated && !isAdminPath && <BottomNav />}
      {isAuthenticated && !isAdminPath && <QuickActions pathname={pathname} />}
      <Routes>
        <Route path="/login" element={
          isAuthenticated ? <Navigate to="/home" replace /> : <MobileLoginGate initialMode="login" />
        } />
        <Route path="/home/admin/login" element={<AdminLogin />} />
        <Route path="/home/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<Navigate to="/home/admin/panel" replace />} />
          <Route path="panel" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="alerts" element={<AdminAlerts />} />
          <Route path="black-spots" element={<AdminBlackSpots />} />
          <Route path="hazards" element={<AdminHazards />} />
          <Route path="ambulances" element={<AdminAmbulances />} />
          <Route path="emergency-contacts" element={<AdminEmergencyContacts />} />
          <Route path="legal" element={<AdminLegal />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/home/admin/panel" replace />} />
        </Route>
        <Route path="/home" element={
          isAuthenticated ? <DashboardPage /> : <LandingPage />
        } />
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/track" element={
          <PrivateRoute><TrackRoute /></PrivateRoute>
        } />
        <Route path="/analytics" element={
          <PrivateRoute><AnalyticsPage /></PrivateRoute>
        } />
        <Route path="/settings" element={
          <PrivateRoute><SettingsPage /></PrivateRoute>
        } />
        <Route path="/my-score" element={
          <PrivateRoute><ScorePage /></PrivateRoute>
        } />
        <Route path="/ride" element={
          <PrivateRoute><RidePage /></PrivateRoute>
        } />
        <Route path="/safe-reach" element={
          <PrivateRoute><SafeReachPage /></PrivateRoute>
        } />
        <Route path="/accident-help" element={<AccidentHelpPage standalone={!isAuthenticated} />} />
        <Route path="/privacy" element={<LegalPage doc="privacy" />} />
        <Route path="/terms" element={<LegalPage doc="terms" />} />
        <Route path="/black-spots" element={
          <PrivateRoute><ReportDangerPage /></PrivateRoute>
        } />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  // A family member opening a trip link is a guest: no login, no sockets, no sign-in redirect.
  const sharedTrip = window.location.pathname.match(/^\/trip\/([\w-]+)\/?$/);
  if (sharedTrip) return <LiveTripPage token={sharedTrip[1]} />;

  // Opened directly, accident help must not wait for the server or a login.
  if (/^\/accident-help\/?$/.test(window.location.pathname)) return <AccidentHelpPage standalone />;

  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminAuthProvider>
        <SocketProvider>
        <TripProvider>
        <WalkProvider>
          <PwaInstallBanner />
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: 10,
              },
            }}
          />
        </WalkProvider>
        </TripProvider>
        </SocketProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
