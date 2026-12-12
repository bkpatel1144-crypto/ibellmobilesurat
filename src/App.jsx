import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isConfigured } from './firebase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { PrefsProvider } from './context/PrefsContext';
import Layout from './components/Layout';
import Guard from './components/Guard';
import { SkeletonPage } from './components/ui';
import Login from './pages/Login';
import Setup from './pages/Setup';
import ShopGate from './pages/Onboarding';
import { CookieConsent, SessionGuard, RouteTracker, LocationAsk, InstallPrompt } from './components/SaasExtras';

const SuperAdmin = lazy(() => import('./pages/SuperAdmin'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Sales = lazy(() => import('./pages/Sales'));
const SaleNew = lazy(() => import('./pages/SaleNew'));
const SaleView = lazy(() => import('./pages/SaleView'));
const Purchases = lazy(() => import('./pages/Purchases'));
const PurchaseNew = lazy(() => import('./pages/PurchaseNew'));
const PurchaseView = lazy(() => import('./pages/PurchaseView'));
const Returns = lazy(() => import('./pages/Returns'));
const ReturnNew = lazy(() => import('./pages/ReturnNew'));
const ReturnView = lazy(() => import('./pages/ReturnView'));
const Stock = lazy(() => import('./pages/Stock'));
const Accessories = lazy(() => import('./pages/Accessories'));
const AccessoryView = lazy(() => import('./pages/AccessoryView'));
const Repairs = lazy(() => import('./pages/Repairs'));
const Audit = lazy(() => import('./pages/Audit'));
const Parties = lazy(() => import('./pages/Parties'));
const PartyView = lazy(() => import('./pages/PartyView'));
const Analysis = lazy(() => import('./pages/Analysis'));
const Timeline = lazy(() => import('./pages/Timeline'));
const Banks = lazy(() => import('./pages/Banks'));
const Payments = lazy(() => import('./pages/Payments'));
const Expenses = lazy(() => import('./pages/Expenses'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const Gst = lazy(() => import('./pages/Gst'));
const Activity = lazy(() => import('./pages/Activity'));

function Gate() {
  const { user } = useAuth();
  if (user === undefined) {
    return (
      <div className="auth-page">
        <div className="skeleton" style={{ width: 64, height: 64, borderRadius: 20 }} />
      </div>
    );
  }
  if (!user) return <Login />;
  return (
    <SessionGuard>
      <RouteTracker />
      <SignedIn />
    </SessionGuard>
  );
}

/** The app once signed in (and not blocked): the super admin page, or the person's shop. */
function SignedIn() {
  const [locDone, setLocDone] = useState(false);
  // super admin: all shops (outside any one shop's data)
  if (window.location.pathname.replace(/\/+$/, '').endsWith('/app/admin')) {
    return (
      <Suspense fallback={<SkeletonPage />}>
        <SuperAdmin />
      </Suspense>
    );
  }
  return (
    <ShopGate adminLink="/app/admin">
      {(shopId) => (
    <DataProvider key={shopId}>
      <LocationAsk shopId={shopId} onDone={() => setLocDone(true)} />
      <InstallPrompt ready={locDone} />
      <Suspense fallback={<SkeletonPage />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="sales" element={<Guard perm="sales.view" title="Sales"><Sales /></Guard>} />
            <Route path="sales/new" element={<Guard perm="sales.add" title="New sale"><SaleNew /></Guard>} />
            <Route path="sales/:id" element={<Guard perm="sales.view" title="Sale"><SaleView /></Guard>} />
            <Route path="purchases" element={<Guard perm="purchases.view" title="Purchases"><Purchases /></Guard>} />
            <Route path="purchases/new" element={<Guard perm="purchases.add" title="New purchase"><PurchaseNew /></Guard>} />
            <Route path="purchases/:id" element={<Guard perm="purchases.view" title="Purchase"><PurchaseView /></Guard>} />
            <Route path="purchases/:id/edit" element={<Guard perm="purchases.edit" title="Edit purchase"><PurchaseNew /></Guard>} />
            <Route path="returns" element={<Guard perm="returns.view" title="Returns"><Returns /></Guard>} />
            <Route path="returns/new" element={<Guard perm="returns.add" title="New return"><ReturnNew /></Guard>} />
            <Route path="returns/:id" element={<Guard perm="returns.view" title="Return"><ReturnView /></Guard>} />
            <Route path="returns/:id/edit" element={<Guard perm="returns.edit" title="Edit return"><ReturnNew /></Guard>} />
            <Route path="stock" element={<Guard perm="stock.view" title="Stock"><Stock /></Guard>} />
            <Route path="accessories" element={<Guard perm="accessories.view" title="Accessories"><Accessories /></Guard>} />
            <Route path="accessories/:id" element={<Guard perm="accessories.view" title="Accessory"><AccessoryView /></Guard>} />
            <Route path="repairs" element={<Guard perm="repairs.view" title="Repairs"><Repairs /></Guard>} />
            <Route path="audit" element={<Guard perm="audit.view" title="Stock audit"><Audit /></Guard>} />
            <Route path="audit/:id" element={<Guard perm="audit.view" title="Stock audit"><Audit /></Guard>} />
            <Route path="parties" element={<Guard perm="parties.view" title="Parties"><Parties /></Guard>} />
            <Route path="parties/:id" element={<Guard perm="parties.view" title="Party"><PartyView /></Guard>} />
            <Route path="analysis" element={<Guard perm="reports.view" title="Analysis"><Analysis /></Guard>} />
            <Route path="gst" element={<Guard perm="reports.view" title="GST Report"><Gst /></Guard>} />
            <Route path="activity" element={<Guard perm="activity.view" title="Activity log"><Activity /></Guard>} />
            <Route path="timeline" element={<Guard perm="stock.view" title="IMEI timeline"><Timeline /></Guard>} />
            <Route path="timeline/:imei" element={<Guard perm="stock.view" title="IMEI timeline"><Timeline /></Guard>} />
            <Route path="banks" element={<Guard perm="banks.view" title="Banks"><Banks /></Guard>} />
            <Route path="payments" element={<Guard perm="payments.view" title="Payments"><Payments /></Guard>} />
            <Route path="expenses" element={<Guard perm="expenses.view" title="Expenses"><Expenses /></Guard>} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </DataProvider>
      )}
    </ShopGate>
  );
}

export default function App() {
  if (!isConfigured) return <Setup />;
  return (
    <BrowserRouter basename="/app">
      <ToastProvider>
        <AuthProvider>
          <PrefsProvider>
            <Gate />
            <CookieConsent />
          </PrefsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
