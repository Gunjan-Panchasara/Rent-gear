import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ShoppingCartIcon,
  CubeIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AddToCartModal from '../../components/cart/AddToCartModal';
import OwnerConflictModal from '../../components/cart/OwnerConflictModal';
import { getBundleById } from '../../services/bundleApiService';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

function BundleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, forceAddToCart } = useCart();

  const [bundle, setBundle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [conflictPayload, setConflictPayload] = useState(null);
  const [forcingCart, setForcingCart] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      setIsLoading(true);
      try {
        const res = await getBundleById(id);
        setBundle(res.data?.bundle);
      } catch {
        toast.error('Package not found');
        navigate('/bundles');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, [id, navigate]);

  const handleAddToCartConfirm = async ({ startDate, endDate, hasInsurance }) => {
    if (!isAuthenticated) {
      toast.error('Please log in to add to cart');
      navigate('/auth/login');
      return;
    }
    setAddingToCart(true);
    const result = await addToCart({
      bundleId: bundle._id,
      startDate,
      endDate,
      hasInsurance,
    });
    setAddingToCart(false);

    if (result.success) {
      setShowAddModal(false);
      toast.success('Package added to cart!');
    } else if (result.conflict) {
      setShowAddModal(false);
      setConflictPayload({ bundleId: bundle._id, startDate, endDate, hasInsurance });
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
      toast.success('Cart cleared and package added!');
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

  if (!bundle) return null;

  const savings = bundle.originalTotalPrice - bundle.bundlePrice;
  const mainImage =
    bundle.items?.[0]?.item?.images?.find((i) => i.isMain)?.url ||
    bundle.items?.[0]?.item?.images?.[0]?.url ||
    bundle.image ||
    null;

  return (
    <div className="min-h-screen bg-gray-50">
      <AddToCartModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onConfirm={handleAddToCartConfirm}
        bundle={bundle}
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Image + items list */}
          <div className="lg:col-span-2 space-y-5">
            {/* Hero image */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden h-64 sm:h-80">
              {mainImage ? (
                <img src={mainImage} alt={bundle.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                  <CubeIcon className="h-24 w-24 text-gray-300" />
                </div>
              )}
            </div>

            {/* Bundle info */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{bundle.title}</h1>
                  <p className="text-sm text-gray-500 mt-1">
                    By {bundle.owner?.firstName} {bundle.owner?.lastName}
                  </p>
                </div>
                {bundle.discountPercentage > 0 && (
                  <span className="bg-red-100 text-red-700 text-sm font-bold px-3 py-1 rounded-full flex-shrink-0">
                    -{bundle.discountPercentage}% OFF
                  </span>
                )}
              </div>

              {bundle.category && (
                <div className="flex items-center gap-1 mt-2 text-xs text-indigo-600">
                  <TagIcon className="h-3 w-3" />
                  {bundle.category.replace(/_/g, ' ')}
                </div>
              )}

              {bundle.averageRating > 0 && (
                <div className="flex items-center gap-1 mt-2">
                  <StarIcon className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-medium text-gray-700">{bundle.averageRating.toFixed(1)}</span>
                  <span className="text-sm text-gray-400">({bundle.totalRentals} rentals)</span>
                </div>
              )}

              {bundle.description && (
                <div className="mt-4">
                  <h2 className="font-semibold text-gray-900 mb-1">Description</h2>
                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{bundle.description}</p>
                </div>
              )}
            </div>

            {/* Items included */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 mb-3">
                Items Included ({bundle.items?.length || 0})
              </h2>
              <div className="space-y-3">
                {bundle.items?.map((entry, idx) => {
                  const it = entry.item;
                  if (!it) return null;
                  const img = it.images?.find((i) => i.isMain)?.url || it.images?.[0]?.url;
                  return (
                    <div key={idx} className="flex gap-3 items-center">
                      <div className="w-14 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                        {img ? (
                          <img src={img} alt={it.title} className="w-full h-full object-cover" loading="lazy" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl text-gray-300">📦</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{it.title}</p>
                        <p className="text-xs text-gray-500">₹{it.pricePerDay}/day × {entry.quantity || 1}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Pricing + Add to Cart */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm p-5 sticky top-24">
              <div className="mb-4">
                {savings > 0 && (
                  <p className="text-sm text-gray-400 line-through">
                    ₹{bundle.originalTotalPrice.toLocaleString('en-IN')} / day
                  </p>
                )}
                <p className="text-3xl font-bold text-indigo-600">
                  ₹{bundle.bundlePrice.toLocaleString('en-IN')}
                </p>
                <p className="text-sm text-gray-400">per day</p>
                {savings > 0 && (
                  <p className="text-sm text-emerald-600 font-medium mt-1">
                    You save ₹{savings.toLocaleString('en-IN')}/day
                  </p>
                )}
              </div>

              <button
                onClick={() => {
                  if (!isAuthenticated) {
                    toast.error('Please log in to add to cart');
                    navigate('/auth/login');
                    return;
                  }
                  setShowAddModal(true);
                }}
                className="w-full bg-indigo-600 text-white font-semibold py-3 rounded-xl hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingCartIcon className="h-5 w-5" />
                Add Package to Cart
              </button>

              <p className="text-xs text-gray-400 text-center mt-2">
                You won't be charged until the owner accepts
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BundleDetailPage;
