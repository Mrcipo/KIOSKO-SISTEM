import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { AppConfigProvider } from './context/AppConfigContext';
import ErrorBoundary from './components/ErrorBoundary';
import Spinner from './components/Spinner';

const AdminLogin = lazy(() => import('./admin/Login'));
const AdminLayout = lazy(() => import('./admin/Layout'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Products = lazy(() => import('./pages/Products'));
const Orders = lazy(() => import('./pages/Orders'));
const Stock = lazy(() => import('./pages/Stock'));
const Users = lazy(() => import('./pages/Users'));

const StoreLogin = lazy(() => import('./store/Login'));
const Register = lazy(() => import('./store/Register'));
const StoreLayout = lazy(() => import('./store/Layout'));
const Catalog = lazy(() => import('./store/Catalog'));
const Checkout = lazy(() => import('./store/Checkout'));
const MyOrders = lazy(() => import('./store/MyOrders'));

export function AdminGuard({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export function CustomerGuard({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

export function AdminLoginGuard({ children }) {
  const { user } = useAuth();
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return children;
}

export function StoreLoginGuard({ children }) {
  const { user } = useAuth();
  if (user && user.role !== 'admin') return <Navigate to="/" replace />;
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return children;
}

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-500 shadow-card">
        <Spinner size="sm" />
        Cargando...
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* ── Admin area ── */}
        <Route path="/admin/login" element={
          <AdminLoginGuard><AdminLogin /></AdminLoginGuard>
        } />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/*" element={
          <AdminGuard>
            <AdminLayout>
              <Routes>
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="products" element={<Products />} />
                <Route path="orders" element={<Orders />} />
                <Route path="stock" element={<Stock />} />
                <Route path="users" element={<Users />} />
                <Route path="*" element={<Navigate to="dashboard" replace />} />
              </Routes>
            </AdminLayout>
          </AdminGuard>
        } />

        {/* ── Store area ── */}
        <Route path="/login" element={
          <StoreLoginGuard><StoreLogin /></StoreLoginGuard>
        } />
        <Route path="/register" element={
          <StoreLoginGuard><Register /></StoreLoginGuard>
        } />
        <Route path="/" element={
          <StoreLayout><Catalog /></StoreLayout>
        } />
        <Route path="/checkout" element={
          <CustomerGuard>
            <StoreLayout><Checkout /></StoreLayout>
          </CustomerGuard>
        } />
        <Route path="/mis-pedidos" element={
          <CustomerGuard>
            <StoreLayout><MyOrders /></StoreLayout>
          </CustomerGuard>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppConfigProvider>
            <CartProvider>
              <ToastProvider>
                <AppRoutes />
              </ToastProvider>
            </CartProvider>
          </AppConfigProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
