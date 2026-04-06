import React from 'react';
import { StarIcon, ShieldCheckIcon, ClockIcon, UserCircleIcon } from '@heroicons/react/24/solid';

const VERIFICATION_LABELS = {
  unverified: { label: 'Unverified', color: 'text-gray-400' },
  phone_email_verified: { label: 'Verified', color: 'text-blue-600' },
  fully_verified: { label: 'Fully Verified', color: 'text-emerald-600' },
};

function OwnerProfileCard({ owner }) {
  if (!owner) return null;

  const verification = VERIFICATION_LABELS[owner.verificationLevel] || VERIFICATION_LABELS.unverified;
  const fullName = `${owner.firstName || ''} ${owner.lastName || ''}`.trim();

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
      <h3 className="font-semibold text-gray-900 mb-3">Listed by</h3>

      <div className="flex items-center gap-3">
        {owner.profilePicture ? (
          <img
            src={owner.profilePicture}
            alt={fullName}
            className="w-12 h-12 rounded-full object-cover border border-gray-200"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
            <UserCircleIcon className="w-8 h-8 text-indigo-400" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{fullName || 'Owner'}</p>
          <p className={`text-xs flex items-center gap-1 ${verification.color}`}>
            {owner.verificationLevel !== 'unverified' && (
              <ShieldCheckIcon className="w-3.5 h-3.5" />
            )}
            {verification.label}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="flex items-center justify-center gap-1 text-yellow-500">
            <StarIcon className="w-4 h-4" />
            <span className="font-semibold text-gray-900 text-sm">
              {owner.averageRatingAsOwner > 0 ? owner.averageRatingAsOwner.toFixed(1) : 'N/A'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">Rating</p>
        </div>

        <div className="bg-gray-50 rounded-lg p-2">
          <p className="font-semibold text-gray-900 text-sm">{owner.totalRentalsAsOwner || 0}</p>
          <p className="text-xs text-gray-500 mt-0.5">Rentals</p>
        </div>

        <div className="bg-gray-50 rounded-lg p-2">
          <div className="flex items-center justify-center gap-1">
            <ClockIcon className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-semibold text-gray-900 text-sm">
              {owner.responseTimeMinutes
                ? owner.responseTimeMinutes < 60
                  ? `${owner.responseTimeMinutes}m`
                  : `${Math.round(owner.responseTimeMinutes / 60)}h`
                : 'Quick'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">Response</p>
        </div>
      </div>

      {owner.trustScore !== undefined && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span>Trust Score</span>
            <span className="font-medium">{owner.trustScore}/100</span>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full"
              style={{ width: `${owner.trustScore}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default OwnerProfileCard;
