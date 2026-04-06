import React, { useState, useEffect } from 'react';
import { ITEM_CATEGORIES, ITEM_CONDITIONS, SORT_OPTIONS } from '../../utils/apiConstants';
import { AdjustmentsHorizontalIcon, XMarkIcon } from '@heroicons/react/24/outline';

function FilterSidebar({ filters, onFiltersChange, onClear, isOpen, onClose }) {
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleChange = (key, value) => {
    const updated = { ...localFilters, [key]: value };
    setLocalFilters(updated);
    onFiltersChange(updated);
  };

  const handleClear = () => {
    const cleared = {};
    setLocalFilters(cleared);
    onClear();
  };

  const filterContent = (
    <div className="space-y-6">
      {/* Sort By */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Sort By</h3>
        <select
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          value={localFilters.sortBy || ''}
          onChange={(e) => handleChange('sortBy', e.target.value)}
        >
          <option value="">Default</option>
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Category</h3>
        <select
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          value={localFilters.category || ''}
          onChange={(e) => handleChange('category', e.target.value)}
        >
          <option value="">All Categories</option>
          {ITEM_CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Price per Day (₹)</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            className="w-1/2 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={localFilters.minPrice || ''}
            min="0"
            onChange={(e) => handleChange('minPrice', e.target.value)}
          />
          <span className="text-gray-400 text-sm">–</span>
          <input
            type="number"
            placeholder="Max"
            className="w-1/2 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={localFilters.maxPrice || ''}
            min="0"
            onChange={(e) => handleChange('maxPrice', e.target.value)}
          />
        </div>
      </div>

      {/* Condition */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Condition</h3>
        <div className="space-y-1">
          {ITEM_CONDITIONS.map((cond) => (
            <label key={cond.value} className="flex items-center gap-2 cursor-pointer text-sm text-gray-700 hover:text-indigo-600">
              <input
                type="radio"
                name="condition"
                value={cond.value}
                checked={localFilters.condition === cond.value}
                onChange={(e) => handleChange('condition', e.target.value)}
                className="accent-indigo-600"
              />
              {cond.label}
            </label>
          ))}
          {localFilters.condition && (
            <button
              type="button"
              className="text-xs text-indigo-500 hover:underline mt-1"
              onClick={() => handleChange('condition', '')}
            >
              Clear condition
            </button>
          )}
        </div>
      </div>

      {/* Location */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">City</h3>
        <input
          type="text"
          placeholder="e.g. Mumbai, Delhi..."
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          value={localFilters.city || ''}
          onChange={(e) => handleChange('city', e.target.value)}
        />
      </div>

      {/* Insurance */}
      <div>
        <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
          <input
            type="checkbox"
            checked={!!localFilters.insuranceAvailable}
            onChange={(e) => handleChange('insuranceAvailable', e.target.checked ? 'true' : '')}
            className="accent-indigo-600"
          />
          <span>Insurance available only</span>
        </label>
      </div>

      {/* Clear button */}
      <button
        type="button"
        onClick={handleClear}
        className="w-full text-sm text-indigo-600 border border-indigo-200 rounded-lg py-2 hover:bg-indigo-50 transition-colors"
      >
        Clear All Filters
      </button>
    </div>
  );

  // Mobile overlay version
  if (isOpen !== undefined) {
    return (
      <>
        {/* Desktop sidebar */}
        <div className="hidden lg:block">{filterContent}</div>

        {/* Mobile drawer */}
        {isOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />
            <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b">
                <div className="flex items-center gap-2 font-semibold text-gray-900">
                  <AdjustmentsHorizontalIcon className="w-5 h-5" />
                  Filters
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4">{filterContent}</div>
            </div>
          </div>
        )}
      </>
    );
  }

  return filterContent;
}

export default FilterSidebar;
