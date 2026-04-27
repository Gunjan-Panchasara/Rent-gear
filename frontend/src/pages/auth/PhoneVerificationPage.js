import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendPhoneOtp, verifyPhoneOtp } from '../../services/authApiService';
import { useAuth } from '../../context/AuthContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import toast from 'react-hot-toast';
import { PhoneIcon } from '@heroicons/react/24/outline';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;
// Firebase Console test phone numbers (bypass Indian-format validation)
const TEST_PHONE_NUMBERS = ['7000000000'];

const PhoneVerificationPage = () => {
  const { updateCurrentUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('enterPhone'); // 'enterPhone' | 'enterOtp'
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [otpError, setOtpError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpInputRefs = useRef([]);

  // Initialize reCAPTCHA once on mount
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const validatePhoneNumber = (number) => {
    const cleanedNumber = number.replace(/\D/g, '');
    if (!cleanedNumber) return 'Phone number is required';
    if (cleanedNumber.length !== 10) return 'Enter a valid 10-digit Indian mobile number';
    // Skip format check for Firebase test numbers
    if (!TEST_PHONE_NUMBERS.includes(cleanedNumber) && !/^[6-9]/.test(cleanedNumber)) {
      return 'Mobile number must start with 6, 7, 8, or 9';
    }
    return '';
  };

  const handleSendOtp = async () => {
    const error = validatePhoneNumber(phoneNumber);
    if (error) {
      setPhoneError(error);
      return;
    }

    if (!recaptchaVerifierRef.current) {
      setupRecaptcha();
      setPhoneError('Please complete the reCAPTCHA and try again.');
      return;
    }

    setIsSubmitting(true);
    setPhoneError('');
    try {
      const cleanedNumber = phoneNumber.replace(/\D/g, '');
      await sendPhoneOtp(`+91${cleanedNumber}`);
      toast.success('OTP sent to your phone!');
      setStep('enterOtp');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      // Focus first OTP input after render
      setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to send OTP. Please try again.';
      setPhoneError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpDigitChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // Only digits
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1); // Only last character
    setOtpDigits(newDigits);
    setOtpError('');

    // Move to next input
    if (value && index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pasted.length === OTP_LENGTH) {
      setOtpDigits(pasted.split(''));
      otpInputRefs.current[OTP_LENGTH - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const fullOtp = otpDigits.join('');
    if (fullOtp.length !== OTP_LENGTH) {
      setOtpError('Please enter all 6 digits of the OTP');
      return;
    }

    setIsSubmitting(true);
    setOtpError('');
    try {
      const responseData = await verifyPhoneOtp(fullOtp);
      const updatedUser = responseData.data?.user;
      if (updatedUser) {
        updateCurrentUser(updatedUser);
      }
      toast.success('Phone number verified successfully!');
      navigate('/profile');
    } catch (error) {
      const message = error.response?.data?.message || 'Invalid OTP. Please try again.';
      setOtpError(message);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setIsSubmitting(true);
    try {
      const cleanedNumber = phoneNumber.replace(/\D/g, '');
      await sendPhoneOtp(`+91${cleanedNumber}`);
      toast.success('OTP resent!');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    } catch (error) {
      toast.error('Failed to resend OTP. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="card max-w-md w-full animate-fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="h-16 w-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <PhoneIcon className="h-8 w-8 text-primary-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {step === 'enterPhone' ? 'Verify Your Phone' : 'Enter OTP'}
          </h1>
          <p className="text-gray-500 text-sm">
            {step === 'enterPhone'
              ? 'Add your Indian mobile number to increase trust on the platform'
              : `We sent a 6-digit code to +91 ${phoneNumber}`}
          </p>
        </div>

        {/* Dev Note */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-6">
          <p className="text-xs text-amber-700 font-medium">
            🛠️ Development Mode: OTP is logged to the server console, not sent via SMS.
          </p>
        </div>

        {step === 'enterPhone' ? (
          /* Step 1: Enter Phone Number */
          <div className="space-y-5">
            <div>
              <label className="label">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="flex items-stretch gap-2">
                <div className="flex items-center px-3 bg-gray-100 border border-gray-300 rounded-lg text-gray-600 text-sm font-medium flex-shrink-0">
                  🇮🇳 +91
                </div>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(event) => {
                    setPhoneNumber(event.target.value.replace(/\D/g, '').slice(0, 10));
                    setPhoneError('');
                  }}
                  placeholder="9876543210"
                  maxLength={10}
                  className={`input-field ${phoneError ? 'input-error' : ''}`}
                  onKeyDown={(event) => event.key === 'Enter' && handleSendOtp()}
                />
              </div>
              {phoneError && (
                <p className="mt-1.5 text-sm text-red-600 font-medium">{phoneError}</p>
              )}
            </div>

            <button
              onClick={handleSendOtp}
              disabled={isSubmitting}
              className="btn-primary w-full text-base py-3"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Sending OTP...
                </span>
              ) : (
                'Send OTP'
              )}
            </button>
          </div>
        ) : (
          /* Step 2: Enter OTP */
          <div className="space-y-6">
            {otpError && <ErrorMessage message={otpError} />}

            {/* OTP Input Boxes */}
            <div>
              <label className="label text-center block">Enter 6-digit OTP</label>
              <div
                className="flex justify-center gap-3"
                onPaste={handleOtpPaste}
              >
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => (otpInputRefs.current[index] = element)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(event) => handleOtpDigitChange(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    className={`w-11 h-12 text-center text-xl font-bold border-2 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                      digit ? 'border-primary-400 bg-primary-50' : 'border-gray-300'
                    } ${otpError ? 'border-red-400' : ''}`}
                    aria-label={`OTP digit ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={handleVerifyOtp}
              disabled={isSubmitting || otpDigits.join('').length !== OTP_LENGTH}
              className="btn-primary w-full text-base py-3"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Verifying...
                </span>
              ) : (
                'Verify OTP'
              )}
            </button>

            {/* Resend OTP */}
            <div className="text-center">
              {resendCooldown > 0 ? (
                <p className="text-sm text-gray-500">
                  Resend OTP in{' '}
                  <span className="font-semibold text-primary-500">{resendCooldown}s</span>
                </p>
              ) : (
                <button
                  onClick={handleResendOtp}
                  disabled={isSubmitting}
                  className="text-sm text-primary-500 hover:text-primary-600 font-semibold transition-colors"
                >
                  Resend OTP
                </button>
              )}
            </div>

            <button
              onClick={() => {
                setStep('enterPhone');
                setOtpDigits(Array(OTP_LENGTH).fill(''));
                setOtpError('');
              }}
              className="w-full text-sm text-gray-500 hover:text-gray-700 text-center transition-colors"
            >
              ← Change phone number
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PhoneVerificationPage;
