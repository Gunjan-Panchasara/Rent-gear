import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { verifyEmail } from '../../services/authApiService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

const EmailVerificationPage = () => {
  const { token } = useParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verify = async () => {
      try {
        await verifyEmail(token);
        setStatus('success');
      } catch (error) {
        setStatus('error');
        setMessage(error.response?.data?.message || 'Verification link is invalid or expired.');
      }
    };
    verify();
  }, [token]);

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
            <p className="text-gray-500 mb-8">Your email has been verified. You can now log in to your account.</p>
            <Link to="/auth/login" className="btn-primary w-full block text-center">Go to Login</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <XCircleIcon className="h-9 w-9 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Verification Failed</h2>
            <p className="text-gray-500 mb-8">{message}</p>
            <Link to="/auth/login" className="btn-primary w-full block text-center">Back to Login</Link>
          </>
        )}
      </div>
    </div>
  );
};

export default EmailVerificationPage;
