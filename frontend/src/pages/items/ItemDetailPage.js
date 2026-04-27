import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPinIcon, ShieldCheckIcon, CalendarIcon, StarIcon } from '@heroicons/react/24/solid';
import { ArrowLeftIcon, ShoppingCartIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import ItemGallery from '../../components/items/ItemGallery';
import PriceBreakdown from '../../components/items/PriceBreakdown';
import OwnerProfileCard from '../../components/items/OwnerProfileCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AddToCartModal from '../../components/cart/AddToCartModal';
import OwnerConflictModal from '../../components/cart/OwnerConflictModal';
import { getItemById, checkItemAvailability } from '../../services/itemApiService';
import { createRental } from '../../services/rentalApiService';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { ITEM_CONDITIONS } from '../../utils/apiConstants';

function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, forceAddToCart } = useCart();
  const [item, setItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [rentalDays, setRentalDays] = useState(1);
  const [includeInsurance, setIncludeInsurance] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [availability, setAvailability] = useState(null);
  // Cart state
  const [showCartModal, setShowCartModal] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [conflictPayload, setConflictPayload] = useState(null);
  const [forcingCart, setForcingCart] = useState(false);

  useEffect(() => {
    const fetchItem = async () => {
      setIsLoading(true);
      try {
        const response = await getItemById(id);
        setItem(response.data.item);
      } catch {
        toast.error('Item not found or unavailable.');
        navigate('/items');
      } finally {
        setIsLoading(false);
      }
    };
    fetchItem();
  }, [id, navigate]);

  const handleCheckAvailability = async () => {
    if (!startDate || !endDate) {
      toast.error('Please select start and end dates');
      return;
    }
    if (new Date(endDate) <= new Date(startDate)) {
      toast.error('End date must be after start date');
      return;
    }
    try {
      const response = await checkItemAvailability(id, startDate, endDate);
      setAvailability(response.data);
      if (response.data.rentalDays) setRentalDays(response.data.rentalDays);
    } catch {
      toast.error('Failed to check availability');
    }
  };

  const [isRequestingRental, setIsRequestingRental] = useState(false);

  const handleRequestRental = async () => {
    if (!isAuthenticated) {
      toast.error('Please log in to request a rental');
      navigate('/auth/login');
      return;
    }
    if (!startDate || !endDate) {
      toast.error('Please select start and end dates first');
      return;
    }
    setIsRequestingRental(true);
    try {
      const response = await createRental({
        itemId: id,
        startDate,
        endDate,
        hasInsurance: includeInsurance,
      });
      toast.success('Rental request submitted! Waiting for owner approval.');
      navigate(`/rentals/${response.data.rental._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit rental request');
    } finally {
      setIsRequestingRental(false);
    }
  };

  const handleAddToCartConfirm = async ({ startDate: sd, endDate: ed, hasInsurance: ins }) => {
    if (!isAuthenticated) {
      toast.error('Please log in to add to cart');
      navigate('/auth/login');
      return;
    }
    setAddingToCart(true);
    const payload = { itemId: id, startDate: sd, endDate: ed, hasInsurance: ins };
    const result = await addToCart(payload);
    setAddingToCart(false);
    if (result.success) {
      setShowCartModal(false);
      toast.success('Added to cart!');
    } else if (result.conflict) {
      setShowCartModal(false);
      setConflictPayload(payload);
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  };

  const handleForceAdd = async () => {
    if (!conflictPayload) return;
    setForcingCart(true);
    const result = await forceAddToCart(conflictPayload);
    setForcingCart(false);
    if (result.success) {
      setConflictPayload(null);
      toast.success('Cart cleared and item added!');
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!item) return null;

  const conditionLabel = ITEM_CONDITIONS.find((c) => c.value === item.condition)?.label || item.condition;

  return (
    <div className="min-h-screen bg-gray-50">
      <AddToCartModal
        isOpen={showCartModal}
        onClose={() => setShowCartModal(false)}
        onConfirm={handleAddToCartConfirm}
        item={item}
        isLoading={addingToCart}
      />
      <OwnerConflictModal
        isOpen={Boolean(conflictPayload)}
        onCancel={() => setConflictPayload(null)}
        onClearAndAdd={handleForceAdd}
        isLoading={forcingCart}
      />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: Gallery + Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Gallery */}
            <div className="bg-white rounded-xl shadow-sm p-4">
              <ItemGallery images={item.images} title={item.title} />
            </div>

            {/* Item info */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 leading-tight">{item.title}</h1>

                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <span className="text-xs font-medium px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">
                      {item.category?.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs font-medium px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full">
                      {conditionLabel}
                    </span>
                    {item.insuranceAvailable && (
                      <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                        <ShieldCheckIcon className="w-3 h-3" />
                        Insurance available
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-3xl font-bold text-indigo-600">₹{item.pricePerDay}</p>
                  <p className="text-sm text-gray-400">per day</p>
                  {item.pricePerWeek && (
                    <p className="text-sm text-gray-600 mt-1">₹{item.pricePerWeek} / week</p>
                  )}
                  {item.pricePerMonth && (
                    <p className="text-sm text-gray-600">₹{item.pricePerMonth} / month</p>
                  )}
                </div>
              </div>

              {/* Rating */}
              {item.averageRating > 0 && (
                <div className="flex items-center gap-1.5 mt-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <StarIcon
                      key={star}
                      className={`w-4 h-4 ${star <= Math.round(item.averageRating) ? 'text-yellow-400' : 'text-gray-200'}`}
                    />
                  ))}
                  <span className="text-sm text-gray-700 font-medium">{item.averageRating.toFixed(1)}</span>
                  <span className="text-sm text-gray-400">({item.totalReviews} reviews)</span>
                </div>
              )}

              {/* Location */}
              {(item.location?.city || item.location?.address) && (
                <div className="flex items-start gap-2 mt-4 text-sm text-gray-600">
                  <MapPinIcon className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                  <span>
                    {[item.location.address, item.location.city, item.location.state, item.location.pincode]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
              )}

              {/* Description */}
              <div className="mt-5">
                <h2 className="font-semibold text-gray-900 mb-2">Description</h2>
                <p className="text-gray-600 text-sm whitespace-pre-line leading-relaxed">{item.description}</p>
              </div>

              {/* Rental terms */}
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Min Rental</p>
                  <p className="font-semibold text-gray-900 text-sm">{item.minimumRentalDays} day{item.minimumRentalDays > 1 ? 's' : ''}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Max Rental</p>
                  <p className="font-semibold text-gray-900 text-sm">{item.maximumRentalDays} days</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Deposit</p>
                  <p className="font-semibold text-gray-900 text-sm">
                    {item.depositAmount > 0 ? `₹${item.depositAmount}` : 'None'}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Views</p>
                  <p className="font-semibold text-gray-900 text-sm">{item.viewCount}</p>
                </div>
              </div>

              {/* Tags */}
              {item.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column: Booking + Owner */}
          <div className="space-y-4">
            {/* Availability checker */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <CalendarIcon className="w-5 h-5 text-indigo-600" />
                Check Availability
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCheckAvailability}
                  className="w-full bg-gray-100 text-gray-700 text-sm font-medium py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Check Dates
                </button>
              </div>

              {availability && (
                <div className={`mt-3 p-3 rounded-lg text-sm ${availability.isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {availability.isAvailable ? '✅ Available for those dates!' : '❌ Not available for selected dates'}
                  {availability.rentalDays && (
                    <p className="mt-1 font-medium">
                      {availability.rentalDays} days — Est. total: ₹{availability.estimatedTotal?.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Rental days picker */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-700">Rental Duration</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRentalDays((d) => Math.max(item.minimumRentalDays || 1, d - 1))}
                    className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-lg font-medium hover:bg-gray-200"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-semibold">{rentalDays}d</span>
                  <button
                    type="button"
                    onClick={() => setRentalDays((d) => Math.min(item.maximumRentalDays || 365, d + 1))}
                    className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-lg font-medium hover:bg-gray-200"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Insurance toggle */}
              {item.insuranceAvailable && item.insurancePricePerDay > 0 && (
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer mb-3">
                  <input
                    type="checkbox"
                    checked={includeInsurance}
                    onChange={(e) => setIncludeInsurance(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  <ShieldCheckIcon className="w-4 h-4 text-emerald-600" />
                  Add insurance (+₹{item.insurancePricePerDay}/day)
                </label>
              )}

              <PriceBreakdown item={item} rentalDays={rentalDays} includeInsurance={includeInsurance} />

              {/* Add to Cart button */}
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    toast.error('Please log in to add to cart');
                    navigate('/auth/login');
                    return;
                  }
                  setShowCartModal(true);
                }}
                disabled={!item.isAvailable}
                className="w-full mt-4 border-2 border-indigo-600 text-indigo-600 font-semibold py-3 rounded-xl hover:bg-indigo-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingCartIcon className="w-5 h-5" />
                {item.isAvailable ? 'Add to Cart' : 'Currently Unavailable'}
              </button>

              <button
                type="button"
                onClick={handleRequestRental}
                disabled={!item.isAvailable || isRequestingRental}
                className="w-full mt-2 bg-indigo-600 text-white font-semibold py-3 rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isRequestingRental ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting Request...
                  </span>
                ) : item.isAvailable ? (
                  'Request Rental'
                ) : (
                  'Currently Unavailable'
                )}
              </button>

              <p className="text-xs text-gray-400 text-center mt-2">
                You won't be charged until the owner accepts
              </p>
            </div>

            {/* Owner profile */}
            <OwnerProfileCard owner={item.owner} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ItemDetailPage;
