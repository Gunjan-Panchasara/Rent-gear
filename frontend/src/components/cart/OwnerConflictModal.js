import React from 'react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

/**
 * Modal shown when the user tries to add an item from a different owner than what's in the cart.
 * Props:
 *   - isOpen
 *   - onCancel   – keep current cart, discard new item
 *   - onClearAndAdd – clear cart and add the new item
 *   - isLoading
 */
function OwnerConflictModal({ isOpen, onCancel, onClearAndAdd, isLoading }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black bg-opacity-40" onClick={onCancel} />

      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-slide-up">
        <div className="flex flex-col items-center text-center mb-5">
          <div className="h-14 w-14 rounded-full bg-amber-100 flex items-center justify-center mb-3">
            <ExclamationTriangleIcon className="h-7 w-7 text-amber-600" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">Different Owner</h2>
          <p className="text-sm text-gray-500 leading-relaxed">
            Your cart already contains items from a different owner. You can only rent from one owner
            at a time.
          </p>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            Would you like to <strong className="text-gray-700">clear your current cart</strong> and
            start a new cart with this item?
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 border border-gray-200 text-gray-700 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Keep Cart
          </button>
          <button
            onClick={onClearAndAdd}
            disabled={isLoading}
            className="flex-1 bg-amber-500 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Clearing…' : 'Clear & Add'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OwnerConflictModal;
