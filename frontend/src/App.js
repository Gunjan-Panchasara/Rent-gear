import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/auth/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import EmailVerificationPage from './pages/auth/EmailVerificationPage';
import PhoneVerificationPage from './pages/auth/PhoneVerificationPage';
import UserProfilePage from './pages/profile/UserProfilePage';
import BrowseItemsPage from './pages/items/BrowseItemsPage';
import ItemDetailPage from './pages/items/ItemDetailPage';
import ItemFormPage from './pages/items/ItemFormPage';
import MyListingsPage from './pages/items/MyListingsPage';
import CategoryPage from './pages/items/CategoryPage';
import MyRentalsPage from './pages/rentals/MyRentalsPage';
import RentalDetailPage from './pages/rentals/RentalDetailPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import SupportTicketsPage from './pages/support/SupportTicketsPage';
import SupportTicketDetailPage from './pages/support/SupportTicketDetailPage';
import ChatPage from './pages/chat/ChatPage';
import CartPage from './pages/cart/CartPage';
import BundlesPage from './pages/bundles/BundlesPage';
import BundleDetailPage from './pages/bundles/BundleDetailPage';
import MyBundlesPage from './pages/bundles/MyBundlesPage';
import BundleFormPage from './pages/bundles/BundleFormPage';
import AboutUsPage from './pages/AboutUsPage';
import HowItWorksPage from './pages/HowItWorksPage';
import NotFoundPage from './pages/NotFoundPage';
import PrivacyPolicyPage from './pages/legal/PrivacyPolicyPage';
import TermsPage from './pages/legal/TermsPage';
import CookiePolicyPage from './pages/legal/CookiePolicyPage';
import RefundPolicyPage from './pages/legal/RefundPolicyPage';
import AdminRoute from './components/auth/AdminRoute';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminRentalsPage from './pages/admin/AdminRentalsPage';
import AdminItemsPage from './pages/admin/AdminItemsPage';
import AdminSupportPage from './pages/admin/AdminSupportPage';
import AdminLogsPage from './pages/admin/AdminLogsPage';

// Redirect authenticated users away from auth pages
const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
};

const AppRoutes = () => (
  <>
    <Navbar />
    <main id="main-content">
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/about-us" element={<AboutUsPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/cookie-policy" element={<CookiePolicyPage />} />
      <Route path="/refund-policy" element={<RefundPolicyPage />} />

      <Route path="/auth/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
      <Route path="/auth/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
      <Route path="/auth/forgot-password" element={<PublicOnlyRoute><ForgotPasswordPage /></PublicOnlyRoute>} />
      <Route path="/auth/reset-password/:token" element={<PublicOnlyRoute><ResetPasswordPage /></PublicOnlyRoute>} />
      <Route path="/auth/verify-email/:token" element={<EmailVerificationPage />} />
      <Route path="/auth/verify-phone" element={<ProtectedRoute><PhoneVerificationPage /></ProtectedRoute>} />

      <Route path="/profile" element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />
      <Route path="/dashboard" element={<Navigate to="/profile" replace />} />

      {/* Item routes */}
      <Route path="/items" element={<BrowseItemsPage />} />
      <Route path="/items/search" element={<BrowseItemsPage />} />
      <Route path="/items/new" element={<ProtectedRoute><ItemFormPage /></ProtectedRoute>} />
      <Route path="/items/category/:category" element={<CategoryPage />} />
      <Route path="/items/:id" element={<ItemDetailPage />} />
      <Route path="/items/:id/edit" element={<ProtectedRoute><ItemFormPage /></ProtectedRoute>} />

      {/* Owner dashboard */}
      <Route path="/my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />

      {/* Rental routes */}
      <Route path="/rentals" element={<ProtectedRoute><MyRentalsPage /></ProtectedRoute>} />
      <Route path="/rentals/:id" element={<ProtectedRoute><RentalDetailPage /></ProtectedRoute>} />
      <Route path="/rentals/:rentalId/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />

      {/* Notifications */}
      <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

      {/* Support */}
      <Route path="/support" element={<ProtectedRoute><SupportTicketsPage /></ProtectedRoute>} />
      <Route path="/support/:id" element={<ProtectedRoute><SupportTicketDetailPage /></ProtectedRoute>} />

      {/* Cart */}
      <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />

      {/* Bundles / Packages */}
      <Route path="/bundles" element={<BundlesPage />} />
      <Route path="/bundles/new" element={<ProtectedRoute><BundleFormPage /></ProtectedRoute>} />
      <Route path="/bundles/:id" element={<BundleDetailPage />} />
      <Route path="/bundles/:id/edit" element={<ProtectedRoute><BundleFormPage /></ProtectedRoute>} />
      <Route path="/my-bundles" element={<ProtectedRoute><MyBundlesPage /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
      <Route path="/admin/rentals" element={<AdminRoute><AdminRentalsPage /></AdminRoute>} />
      <Route path="/admin/items" element={<AdminRoute><AdminItemsPage /></AdminRoute>} />
      <Route path="/admin/support" element={<AdminRoute><AdminSupportPage /></AdminRoute>} />
      <Route path="/admin/logs" element={<AdminRoute><AdminLogsPage /></AdminRoute>} />

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
  </>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <CartProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </CartProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
