import React from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon, StarIcon, ShieldCheckIcon } from '@heroicons/react/24/solid';
import { ITEM_CONDITIONS } from '../../utils/apiConstants';

function ConditionBadge({ condition }) {
  const conditionColors = {
    new: 'bg-green-100 text-green-700',
    like_new: 'bg-blue-100 text-blue-700',
    good: 'bg-yellow-100 text-yellow-700',
    fair: 'bg-orange-100 text-orange-700',
    poor: 'bg-red-100 text-red-700',
  };

  const conditionLabel = ITEM_CONDITIONS.find((c) => c.value === condition)?.label || condition;

  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${conditionColors[condition] || 'bg-gray-100 text-gray-700'}`}>
      {conditionLabel}
    </span>
  );
}

function ItemCard({ item, view = 'grid' }) {
  const mainImage = item.images?.find((img) => img.isMain)?.url || item.images?.[0]?.url;

  if (view === 'list') {
    return (
      <Link
        to={`/items/${item._id}`}
        className="flex gap-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden border border-gray-100 p-3"
      >
        <div className="w-36 h-28 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
          {mainImage ? (
            <img
              src={mainImage}
              alt={item.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-3xl">📦</div>
          )}
        </div>

        <div className="flex flex-col justify-between flex-1 min-w-0 py-1">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-gray-900 text-base leading-tight truncate">{item.title}</h3>
              <ConditionBadge condition={item.condition} />
            </div>
            <p className="text-gray-500 text-sm mt-1 line-clamp-2">{item.description}</p>
          </div>

          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-3">
              {item.location?.city && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <MapPinIcon className="w-3 h-3" />
                  {item.location.city}
                </span>
              )}
              {item.averageRating > 0 && (
                <span className="flex items-center gap-1 text-xs text-gray-600">
                  <StarIcon className="w-3 h-3 text-yellow-400" />
                  {item.averageRating.toFixed(1)} ({item.totalReviews})
                </span>
              )}
              {item.insuranceAvailable && (
                <span className="flex items-center gap-1 text-xs text-emerald-600">
                  <ShieldCheckIcon className="w-3 h-3" />
                  Insured
                </span>
              )}
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-indigo-600">₹{item.pricePerDay}</p>
              <p className="text-xs text-gray-400">per day</p>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Grid view (default)
  return (
    <Link
      to={`/items/${item._id}`}
      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden border border-gray-100 flex flex-col group"
    >
      <div className="relative h-48 bg-gray-100 overflow-hidden">
        {mainImage ? (
          <img
            src={mainImage}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-5xl">📦</div>
        )}
        <div className="absolute top-2 left-2">
          <ConditionBadge condition={item.condition} />
        </div>
        {item.insuranceAvailable && (
          <div className="absolute top-2 right-2 bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheckIcon className="w-3 h-3" />
            Insured
          </div>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 mb-1">{item.title}</h3>

        {item.location?.city && (
          <p className="flex items-center gap-1 text-xs text-gray-500 mb-2">
            <MapPinIcon className="w-3 h-3 flex-shrink-0" />
            {item.location.city}
            {item.location.state && `, ${item.location.state}`}
          </p>
        )}

        <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-50">
          <div>
            {item.averageRating > 0 ? (
              <span className="flex items-center gap-1 text-xs text-gray-600">
                <StarIcon className="w-3 h-3 text-yellow-400" />
                {item.averageRating.toFixed(1)}
                <span className="text-gray-400">({item.totalReviews})</span>
              </span>
            ) : (
              <span className="text-xs text-gray-400">No reviews yet</span>
            )}
          </div>
          <div className="text-right">
            <p className="text-base font-bold text-indigo-600">₹{item.pricePerDay}</p>
            <p className="text-xs text-gray-400">/ day</p>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default ItemCard;
