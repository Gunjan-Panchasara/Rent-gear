import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import InputField from '../../components/common/InputField';
import ErrorMessage from '../../components/common/ErrorMessage';
import toast from 'react-hot-toast';
import {
  EnvelopeIcon,
  UserIcon,
  LockClosedIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

const getPasswordStrength = (password) => {
  if (!password) return { label: '', color: '', width: 0 };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { label: 'Weak', color: 'bg-red-400', width: 25 };
  if (score <= 3) return { label: 'Medium', color: 'bg-yellow-400', width: 60 };
  return { label: 'Strong', color: 'bg-green-500', width: 100 };
};

const RegisterPage = () => {
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreedToTerms: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  const passwordStrength = getPasswordStrength(formData.password);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    // Clear field error on change
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      errors.email = 'Enter a valid email address';
    if (!formData.password) errors.password = 'Password is required';
    else if (formData.password.length < 8)
      errors.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(formData.password) || !/[0-9]/.test(formData.password))
      errors.password = 'Password must contain at least one letter and one number';
    if (!formData.confirmPassword) errors.confirmPassword = 'Please confirm your password';
    else if (formData.password !== formData.confirmPassword)
      errors.confirmPassword = 'Passwords do not match';
    if (!formData.agreedToTerms)
      errors.agreedToTerms = 'You must accept the terms and conditions';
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
    const result = await register(
      formData.firstName.trim(),
      formData.lastName.trim(),
      formData.email.trim().toLowerCase(),
      formData.password,
      formData.confirmPassword
    );
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Account created! Please verify your email.');
      setIsRegistered(true);
    } else {
      setApiError(result.message);
    }
  };

  if (isRegistered) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="card max-w-md w-full text-center animate-fade-in">
          <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircleIcon className="h-9 w-9 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Check Your Email!</h2>
          <p className="text-gray-500 mb-2">
            We've sent a verification link to{' '}
            <span className="font-semibold text-gray-700">{formData.email}</span>.
          </p>
          <p className="text-sm text-gray-400 mb-8">
            Please click the link in the email to activate your account. Check your spam folder if you don't see it.
          </p>
          <Link to="/auth/login" className="btn-primary w-full block text-center">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-primary-500 to-orange-600 flex-col justify-center gap-16 p-12 text-white">
        <Link to="/" className="text-3xl font-extrabold tracking-tight">
          Rent<span className="text-orange-100">Gear</span>
        </Link>
        <div>
          <h2 className="text-4xl font-bold mb-6 leading-tight">
            Start earning from your idle belongings
          </h2>
          <p className="text-orange-100 text-lg leading-relaxed mb-10">
            Join India's fastest growing P2P rental marketplace. List your items for free and earn every time someone rents from you.
          </p>
          <div className="space-y-5">
            {['Free to list your items', 'Secure escrow payments', 'Verified renter community'].map((point) => (
              <div key={point} className="flex items-center gap-3">
                <CheckCircleIcon className="h-5 w-5 text-orange-200 flex-shrink-0" />
                <span className="text-orange-50 font-medium">{point}</span>
              </div>
            ))}
          </div>
        </div>
        
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="mb-10">
            <Link to="/" className="lg:hidden text-2xl font-extrabold text-primary-500 tracking-tight block mb-8">
              Rent<span className="text-gray-800">Gear</span>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 mb-3">Create your account</h1>
            <p className="text-gray-500">
              Already have an account?{' '}
              <Link to="/auth/login" className="text-primary-500 font-semibold hover:text-primary-600 transition-colors">
                Sign in
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {apiError && <ErrorMessage message={apiError} />}

            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="First Name"
                name="firstName"
                type="text"
                value={formData.firstName}
                onChange={handleChange}
                error={fieldErrors.firstName}
                placeholder="Gunjan"
                required
                icon={UserIcon}
                autoComplete="given-name"
              />
              <InputField
                label="Last Name"
                name="lastName"
                type="text"
                value={formData.lastName}
                onChange={handleChange}
                error={fieldErrors.lastName}
                placeholder="Panchasara"
                required
                autoComplete="family-name"
              />
            </div>

            <InputField
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              error={fieldErrors.email}
              placeholder="gunjan@example.com"
              required
              icon={EnvelopeIcon}
              autoComplete="email"
            />

            <div>
              <InputField
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                error={fieldErrors.password}
                placeholder="At least 8 characters"
                required
                icon={LockClosedIcon}
                autoComplete="new-password"
              />
              {/* Password strength indicator */}
              {formData.password && (
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-400">Password strength</span>
                    <span
                      className={`text-xs font-semibold ${
                        passwordStrength.label === 'Strong'
                          ? 'text-green-600'
                          : passwordStrength.label === 'Medium'
                          ? 'text-yellow-600'
                          : 'text-red-500'
                      }`}
                    >
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color}`}
                      style={{ width: `${passwordStrength.width}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <InputField
              label="Confirm Password"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              error={fieldErrors.confirmPassword}
              placeholder="Re-enter your password"
              required
              icon={LockClosedIcon}
              autoComplete="new-password"
            />

            {/* Terms & Conditions */}
            <div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="agreedToTerms"
                  checked={formData.agreedToTerms}
                  onChange={handleChange}
                  className="mt-1 h-4 w-4 text-primary-500 rounded border-gray-300 focus:ring-primary-500 flex-shrink-0"
                />
                <span className="text-sm text-gray-600">
                  I agree to the{' '}
                  <Link to="/terms" className="text-primary-500 hover:text-primary-600 font-medium">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy-policy" className="text-primary-500 hover:text-primary-600 font-medium">
                    Privacy Policy
                  </Link>
                  , and consent to RentGear processing my personal data to operate my account and
                  facilitate rentals as described in the Privacy Policy.
                </span>
              </label>
              {fieldErrors.agreedToTerms && (
                <p className="mt-1.5 text-sm text-red-600 font-medium">{fieldErrors.agreedToTerms}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full text-base py-3"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating Account...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
