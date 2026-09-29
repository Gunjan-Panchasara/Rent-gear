import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { resendVerificationEmail } from '../../services/authApiService';
import toast from 'react-hot-toast';
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  UserCircleIcon,
  StarIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';

const VerificationBadge = ({ verified, label, actionTo, onResend, isSending }) => (
  <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
    <div className="flex items-center gap-3">
      {verified ? (
        <CheckCircleIcon className="h-5 w-5 text-green-500" />
      ) : (
        <ExclamationCircleIcon className="h-5 w-5 text-amber-400" />
      )}
      <span className="text-sm font-medium text-gray-700">{label}</span>
    </div>
    {verified ? (
      <span className="text-xs font-semibold text-green-600 bg-green-50 px-2.5 py-1 rounded-full">Verified</span>
    ) : onResend ? (
      <button
        onClick={onResend}
        disabled={isSending}
        className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full hover:bg-amber-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSending ? 'Sending…' : 'Resend Verification Email'}
      </button>
    ) : actionTo ? (
      <Link to={actionTo} className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full hover:bg-amber-100 transition-colors">
        Verify Now
      </Link>
    ) : (
      <span className="text-xs font-semibold text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">Pending</span>
    )}
  </div>
);

const UserProfilePage = () => {
  const { currentUser, isLoading } = useAuth();
  const [isSendingVerification, setIsSendingVerification] = useState(false);

  const handleResendVerification = async () => {
    setIsSendingVerification(true);
    try {
      await resendVerificationEmail();
      toast.success('Verification email sent! Please check your inbox.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send verification email.');
    } finally {
      setIsSendingVerification(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" message="Loading profile..." />
      </div>
    );
  }

  if (!currentUser) return null;

  const userInitials = `${(currentUser.firstName || '')[0] || ''}${(currentUser.lastName || '')[0] || ''}`.toUpperCase();
  const memberSince = currentUser.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long' })
    : 'N/A';

  const stats = [
    { label: 'Items Rented Out', value: currentUser.totalRentalsAsOwner ?? 0 },
    { label: 'Items Rented', value: currentUser.totalRentalsAsRenter ?? 0 },
    { label: 'Avg. Rating', value: currentUser.averageRating ? `${currentUser.averageRating.toFixed(1)} ★` : 'N/A' },
    { label: 'Trust Score', value: currentUser.trustScore ?? 'N/A' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="page-container max-w-3xl">
        {/* Profile Header */}
        <div className="card mb-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="h-20 w-20 rounded-full bg-primary-500 flex items-center justify-center text-white text-2xl font-extrabold flex-shrink-0">
              {userInitials || <UserCircleIcon className="h-10 w-10" />}
            </div>
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-2xl font-bold text-gray-900">
                {currentUser.firstName} {currentUser.lastName}
              </h1>
              <p className="text-gray-500 text-sm mt-1">{currentUser.email}</p>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start mt-3">
                {currentUser.isEmailVerified && (
                  <span className="flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full">
                    <ShieldCheckIcon className="h-3.5 w-3.5" /> Email Verified
                  </span>
                )}
                {currentUser.isPhoneVerified && (
                  <span className="flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
                    <ShieldCheckIcon className="h-3.5 w-3.5" /> Phone Verified
                  </span>
                )}
              </div>
            </div>
            <button className="btn-secondary text-sm py-2 px-4 self-start">Edit Profile</button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {stats.map((stat) => (
            <div key={stat.label} className="card text-center py-4">
              <div className="text-2xl font-bold text-primary-500 mb-1">{stat.value}</div>
              <div className="text-xs text-gray-500 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Verification Status */}
        <div className="card mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Verification Status</h2>
          <VerificationBadge
            verified={currentUser.isEmailVerified}
            label="Email Address"
            onResend={!currentUser.isEmailVerified ? handleResendVerification : undefined}
            isSending={isSendingVerification}
          />
          <VerificationBadge verified={currentUser.isPhoneVerified} label="Phone Number" actionTo="/auth/verify-phone" />
        </div>

        {/* Account Details */}
        <div className="card mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Account Details</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-sm text-gray-500">Email</span>
              <span className="text-sm font-medium text-gray-800">{currentUser.email}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-sm text-gray-500">Phone</span>
              <span className="text-sm font-medium text-gray-800">{currentUser.phoneNumber || 'Not added'}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-gray-500">Member Since</span>
              <span className="text-sm font-medium text-gray-800">{memberSince}</span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button className="btn-primary text-sm py-3 flex items-center justify-center gap-2">
              <StarIcon className="h-4 w-4" /> List an Item
            </button>
            <Link to="/browse" className="btn-secondary text-sm py-3 flex items-center justify-center gap-2">
              Browse Items
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfilePage;
