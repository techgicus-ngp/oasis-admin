import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Home } from 'lucide-react';
import { env } from './config/env';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminLayout } from './components/AdminLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterEmployeePage } from './pages/RegisterEmployeePage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { EmployeeHomePage } from './pages/EmployeeHomePage';
import { EmployeeListPage } from './pages/EmployeeListPage';
import { AllQuotationsPage } from './pages/AllQuotationsPage';
import { CreateQuotationPage } from './pages/CreateQuotationPage';
import { QuotationDetailPage } from './pages/QuotationDetailPage';
import { BookingListPage } from './pages/BookingListPage';
import { CreateBookingPage } from './pages/CreateBookingPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { PaymentManagementPage } from './pages/PaymentManagementPage';
import { AddPaymentPage } from './pages/AddPaymentPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AdminSiteVisitsPage } from './pages/AdminSiteVisitsPage';
import { LayoutDashboardPage } from './pages/LayoutDashboardPage';
import { MapListPage } from './pages/MapListPage';
import { CreateMapPage } from './pages/CreateMapPage';
import { StatusUpdatePage } from './pages/StatusUpdatePage';

const SplashScreen: React.FC = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#0D47A1] to-[#1976D2] text-white">
    <Home className="w-18 h-18 mb-5" />
    <h1 className="text-2xl font-bold tracking-widest mb-10">{env.branding.appName}</h1>
    <div className="w-9 h-9 border-3 border-white/30 border-t-white rounded-full animate-spin" />
  </div>
);

const AppRoutes: React.FC = () => {
  const { user, restoring } = useAuth();

  if (restoring) return <SplashScreen />;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterEmployeePage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const isAdmin = user.role === 'admin';

  if (isAdmin) {
    return (
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/" element={<AdminOverviewPage />} />
          <Route path="/employees" element={<EmployeeListPage />} />
          <Route path="/quotations" element={<AllQuotationsPage />} />
          <Route path="/customers" element={<CustomerDashboardPage />} />
          <Route path="/bookings" element={<BookingListPage />} />
          <Route path="/payments" element={<PaymentManagementPage />} />
          <Route path="/alerts" element={<NotificationsPage />} />
          <Route path="/site-visits" element={<AdminSiteVisitsPage />} />
        </Route>

        <Route path="/quotations/new" element={<CreateQuotationPage />} />
        <Route path="/quotations/:id" element={<QuotationDetailPage />} />
        <Route path="/bookings/new" element={<CreateBookingPage />} />
        <Route path="/bookings/:id" element={<BookingDetailPage />} />
        <Route path="/payments/add" element={<AddPaymentPage />} />
        <Route path="/dashboard" element={<LayoutDashboardPage />} />
        <Route path="/maps" element={<MapListPage />} />
        <Route path="/maps/new" element={<CreateMapPage />} />
        <Route path="/status-update" element={<StatusUpdatePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<EmployeeHomePage />} />
      <Route path="/quotations/new" element={<CreateQuotationPage />} />
      <Route path="/quotations/:id" element={<QuotationDetailPage />} />
      <Route path="/bookings" element={<BookingListPage />} />
      <Route path="/bookings/new" element={<CreateBookingPage />} />
      <Route path="/bookings/:id" element={<BookingDetailPage />} />
      <Route path="/payments" element={<PaymentManagementPage />} />
      <Route path="/payments/add" element={<AddPaymentPage />} />
      <Route path="/customers" element={<CustomerDashboardPage />} />
      <Route path="/alerts" element={<NotificationsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
