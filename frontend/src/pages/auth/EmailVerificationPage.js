import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { verifyEmail } from '../../services/authApiService';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

const EmailVerificationPage = () => {
  const { token } = useParams();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  // Guard against React 18 StrictMode double-invoke of useEffect
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const verify = async () => {
      try {
        await verifyEmail(token);
        // Refresh the auth context so isEmailVerified updates immediately
        if (refreshUser) await refreshUser();
        setStatus('success');
      } catch (error) {
        const msg = error.response?.data?.message || 'Verification link is invalid or expired.';
        setStatus('error');
        setMessage(msg);
      }
    };

    verify();
  }, [token, refreshUser]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="card max-w-md w-full text-center animate-fade-in">
        {status === 'loading' && <LoadingSpinner size="lg" message="Verifying your email..." />}

        {status === 'success' && (
          <>
            <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircleIcon className="h-9 w-9 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Email Verified!</h2>
            <p className="text-gray-500 mb-8">
              Your email has been verified successfully. You can now access all features.
            </p>
            <Link to="/profile" className="btn-primary w-full block text-center">
              Go to My Profile
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <XCircleIcon className="h-9 w-9 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Verification Failed</h2>
            <p className="text-gray-500 mb-6">{message}</p>
            <p className="text-sm text-gray-400 mb-8">
              If your link has expired, you can request a new one from your profile page.
            </p>
            <div className="flex flex-col gap-3">
              <Link to="/profile" className="btn-primary w-full block text-center">
                Go to Profile to Resend
              </Link>
              <Link to="/auth/login" className="btn-secondary w-full block text-center">
                Back to Login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EmailVerificationPage;
