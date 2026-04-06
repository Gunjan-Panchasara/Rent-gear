import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import InputField from '../../components/common/InputField';
import ErrorMessage from '../../components/common/ErrorMessage';
import toast from 'react-hot-toast';
import { EnvelopeIcon, LockClosedIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || '/profile';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      errors.email = 'Enter a valid email address';
    if (!formData.password) errors.password = 'Password is required';
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    const result = await login(formData.email.trim().toLowerCase(), formData.password);
    setIsSubmitting(false);

    if (result.success) {
      toast.success(`Welcome back, ${result.user?.firstName || 'there'}!`);
      navigate(redirectTo, { replace: true });
    } else {
      setApiError(result.message);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-primary-500 to-orange-600 flex-col justify-between p-12 text-white">
        <Link to="/" className="text-3xl font-extrabold tracking-tight">
          Rent<span className="text-orange-100">Gear</span>
        </Link>
        <div>
          <h2 className="text-3xl font-bold mb-4 leading-tight">
            Welcome back to India's rental marketplace
          </h2>
          <p className="text-orange-100 text-lg leading-relaxed mb-8">
            Log in to manage your listings, track your rentals, and connect with thousands of trusted users.
          </p>
          <div className="space-y-4">
            {['Access your rental history', 'Manage your listings', 'Secure & private account'].map((point) => (
              <div key={point} className="flex items-center gap-3">
                <CheckCircleIcon className="h-5 w-5 text-orange-200 flex-shrink-0" />
                <span className="text-orange-50 font-medium">{point}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-orange-200 text-sm">© 2024 RentGear. Made in India 🇮🇳</p>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <Link to="/" className="lg:hidden text-2xl font-extrabold text-primary-500 tracking-tight block mb-6">
              Rent<span className="text-gray-800">Gear</span>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Sign in to your account</h1>
            <p className="text-gray-500">
              Don't have an account?{' '}
              <Link to="/auth/register" className="text-primary-500 font-semibold hover:text-primary-600 transition-colors">
                Register for free
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {apiError && <ErrorMessage message={apiError} />}

            <InputField
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              error={fieldErrors.email}
              placeholder="arjun@example.com"
              required
              icon={EnvelopeIcon}
              autoComplete="email"
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Password <span className="text-red-500">*</span>
                </label>
                <Link
                  to="/auth/forgot-password"
                  className="text-sm text-primary-500 hover:text-primary-600 font-medium transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <InputField
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                error={fieldErrors.password}
                placeholder="Enter your password"
                required
                icon={LockClosedIcon}
                autoComplete="current-password"
              />
            </div>

            {/* Remember Me */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
                className="h-4 w-4 text-primary-500 rounded border-gray-300 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-600">Remember me for 30 days</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full text-base py-3"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Signing In...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-400">
            Having trouble?{' '}
            <button type="button" className="text-primary-500 hover:text-primary-600 font-medium">
              Contact Support
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
