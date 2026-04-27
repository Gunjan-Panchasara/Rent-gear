import React, { useState } from 'react';
import { XMarkIcon, CalendarIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';

/**
 * Modal to pick rental dates (and optionally insurance) before adding to cart.
 * Props:
 *   - isOpen
 *   - onClose
 *   - onConfirm({ startDate, endDate, hasInsurance })
 *   - item  – Item object (optional, for insurance info)
 *   - bundle – Bundle object (optional)
 *   - isLoading
 */
function AddToCartModal({ isOpen, onClose, onConfirm, item, bundle, isLoading }) {
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [hasInsurance, setHasInsurance] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const title = item?.title || bundle?.title || 'Item';
  const showInsurance = item?.insuranceAvailable && item?.insurancePricePerDay > 0;

  const handleConfirm = () => {
    setError('');
    if (!startDate || !endDate) {
      setError('Please select both start and end dates.');
      return;
    }
    if (new Date(endDate) <= new Date(startDate)) {
      setError('End date must be after start date.');
      return;
    }
    onConfirm({ startDate, endDate, hasInsurance });
  };

  const rentalDays =
    startDate && endDate && new Date(endDate) > new Date(startDate)
      ? Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))
      : 0;

  const estimatedTotal = (() => {
    if (!rentalDays) return null;
    if (item) {
      let total = item.pricePerDay * rentalDays;
      if (hasInsurance && item.insurancePricePerDay) total += item.insurancePricePerDay * rentalDays;
      return total;
    }
    if (bundle) return bundle.bundlePrice * rentalDays;
    return null;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black bg-opacity-40" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-slide-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          aria-label="Close"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>

        <h2 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2">
          <CalendarIcon className="h-5 w-5 text-indigo-600" />
          Add to Cart
        </h2>
        <p className="text-sm text-gray-500 mb-5 truncate">{title}</p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              min={today}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              min={startDate || today}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          {showInsurance && (
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hasInsurance}
                onChange={(e) => setHasInsurance(e.target.checked)}
                className="accent-emerald-600"
              />
              <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
              Add Insurance (+₹{item.insurancePricePerDay}/day)
            </label>
          )}

          {rentalDays > 0 && estimatedTotal !== null && (
            <div className="bg-indigo-50 rounded-lg px-4 py-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Duration</span>
                <span className="font-medium">{rentalDays} day{rentalDays > 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between text-indigo-700 font-semibold mt-1">
                <span>Estimated Total</span>
                <span>₹{estimatedTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 border border-gray-200 text-gray-700 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {isLoading ? 'Adding…' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddToCartModal;
