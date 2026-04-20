import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../../services/authApiService';
import InputField from '../../components/common/InputField';
import ErrorMessage from '../../components/common/ErrorMessage';
import { EnvelopeIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');
    setEmailError('');

    if (!email.trim()) {
      setEmailError('Email address is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Enter a valid email address');
      return;
    }

    setIsSubmitting(true);
    try {
      await forgotPassword(email.trim().toLowerCase());
      setIsEmailSent(true);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to send reset email. Please try again.';
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isEmailSent) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="card max-w-md w-full text-center animate-fade-in">
          <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircleIcon className="h-9 w-9 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Check Your Email</h2>
          <p className="text-gray-500 mb-2">
            We've sent a password reset link to{' '}
            <span className="font-semibold text-gray-700">{email}</span>.
          </p>
          <p className="text-sm text-gray-400 mb-8">
            The link expires in 1 hour. Check your spam folder if you don't see the email.
          </p>
          <Link to="/auth/login" className="btn-primary w-full block text-center">
            Back to Login
          </Link>
          <button
            onClick={() => {
              setIsEmailSent(false);
              setEmail('');
            }}
            className="mt-3 w-full text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Try a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="card max-w-md w-full animate-fade-in">
        <div className="text-center mb-8">
          <div className="h-16 w-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <EnvelopeIcon className="h-8 w-8 text-primary-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Forgot your password?</h1>
          <p className="text-gray-500 text-sm">
            No worries! Enter your email and we'll send you a reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {apiError && <ErrorMessage message={apiError} />}

          <InputField
            label="Email Address"
            name="email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError('');
            }}
            error={emailError}
            placeholder="arjun@example.com"
            required
            icon={EnvelopeIcon}
            autoComplete="email"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full text-base py-3"
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Sending Reset Link...
              </span>
            ) : (
              'Send Reset Link'
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/auth/login"
            className="text-sm text-primary-500 hover:text-primary-600 font-medium transition-colors"
          >
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
