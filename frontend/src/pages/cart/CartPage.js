import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrashIcon,
  ShoppingCartIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useCart } from '../../context/CartContext';
import { updateCartItem } from '../../services/cartApiService';

function CartItemRow({ cartItem, onRemove, onUpdate }) {
  const { item, bundle, totalDays, startDate, endDate, hasInsurance, owner } = cartItem;
  const title = item?.title || bundle?.title || 'Unknown';
  const mainImage =
    item?.images?.find((img) => img.isMain)?.url ||
    item?.images?.[0]?.url ||
    bundle?.image ||
    null;

  const pricePerDay = item?.pricePerDay || bundle?.bundlePrice || 0;
  const insuranceCost = hasInsurance && item?.insurancePricePerDay
    ? item.insurancePricePerDay * totalDays
    : 0;
  const lineTotal = pricePerDay * totalDays + insuranceCost;

  const detailLink = item ? `/items/${item._id}` : bundle ? `/bundles/${bundle._id}` : '#';

  const today = new Date().toISOString().split('T')[0];
  const [editStart, setEditStart] = useState(startDate ? new Date(startDate).toISOString().split('T')[0] : '');
  const [editEnd, setEditEnd] = useState(endDate ? new Date(endDate).toISOString().split('T')[0] : '');
  const [saving, setSaving] = useState(false);

  const handleDateUpdate = async () => {
    if (!editStart || !editEnd) return;
    if (new Date(editEnd) <= new Date(editStart)) {
      toast.error('End date must be after start date');
      return;
    }
    setSaving(true);
    try {
      await updateCartItem(cartItem._id, { startDate: editStart, endDate: editEnd });
      await onUpdate();
      toast.success('Dates updated');
    } catch {
      toast.error('Failed to update dates');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex gap-4">
      {/* Thumbnail */}
      <Link to={detailLink} className="w-24 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
        {mainImage ? (
          <img src={mainImage} alt={title} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl text-gray-300">📦</div>
        )}
      </Link>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <Link to={detailLink} className="font-semibold text-gray-900 hover:text-indigo-600 line-clamp-1">
          {title}
        </Link>
        {bundle && (
          <span className="inline-block text-xs font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full mt-0.5">
            Package
          </span>
        )}
        <p className="text-xs text-gray-500 mt-0.5">
          Owner: {owner?.firstName} {owner?.lastName}
        </p>

        {/* Date pickers */}
        <div className="flex flex-wrap gap-2 mt-2 items-end">
          <div>
            <label className="block text-[10px] text-gray-500 mb-0.5">Start</label>
            <input
              type="date"
              value={editStart}
              min={today}
              onChange={(e) => setEditStart(e.target.value)}
              className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-400"
            />
          </div>
          <div>
            <label className="block text-[10px] text-gray-500 mb-0.5">End</label>
            <input
              type="date"
              value={editEnd}
              min={editStart || today}
              onChange={(e) => setEditEnd(e.target.value)}
              className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-400"
            />
          </div>
          <button
            onClick={handleDateUpdate}
            disabled={saving}
            className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Update'}
          </button>
        </div>

        {hasInsurance && (
          <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
            <ShieldCheckIcon className="h-3 w-3" /> Insurance included
          </p>
        )}
      </div>

      {/* Price + remove */}
      <div className="flex flex-col items-end justify-between flex-shrink-0 min-w-[80px]">
        <button
          onClick={() => onRemove(cartItem._id)}
          className="text-gray-300 hover:text-red-500 transition-colors"
          aria-label="Remove"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
        <div className="text-right">
          <p className="text-xs text-gray-400">{totalDays} day{totalDays > 1 ? 's' : ''}</p>
          <p className="font-bold text-indigo-600">₹{lineTotal.toLocaleString('en-IN')}</p>
        </div>
      </div>
    </div>
  );
}

function CartPage() {
  const navigate = useNavigate();
  const { cartItems, cartSubtotal, isLoading, fetchCart, removeFromCart, clearCart } = useCart();
  const [clearing, setClearing] = useState(false);

  const handleRemove = async (id) => {
    const result = await removeFromCart(id);
    if (!result.success) toast.error(result.error || 'Failed to remove item');
    else toast.success('Item removed from cart');
  };

  const handleClear = async () => {
    setClearing(true);
    const result = await clearCart();
    setClearing(false);
    if (!result.success) toast.error(result.error || 'Failed to clear cart');
    else toast.success('Cart cleared');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-700">
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCartIcon className="h-6 w-6 text-indigo-600" />
            Your Cart
            {cartItems.length > 0 && (
              <span className="text-sm font-medium text-gray-400">({cartItems.length} item{cartItems.length > 1 ? 's' : ''})</span>
            )}
          </h1>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {cartItems.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingCartIcon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6 text-sm">Browse items or packages to add to your cart.</p>
            <div className="flex justify-center gap-3 flex-wrap">
              <Link to="/items" className="btn-primary text-sm px-6 py-2">
                Browse Items
              </Link>
              <Link to="/bundles" className="btn-secondary text-sm px-6 py-2">
                Browse Packages
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Items list */}
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((ci) => (
                <CartItemRow
                  key={ci._id}
                  cartItem={ci}
                  onRemove={handleRemove}
                  onUpdate={fetchCart}
                />
              ))}

              <button
                onClick={handleClear}
                disabled={clearing}
                className="text-sm text-red-500 hover:text-red-700 flex items-center gap-1 mt-2 transition-colors disabled:opacity-50"
              >
                <TrashIcon className="h-4 w-4" />
                {clearing ? 'Clearing…' : 'Clear entire cart'}
              </button>
            </div>

            {/* Order summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 sticky top-24">
                <h2 className="font-bold text-gray-900 mb-4">Order Summary</h2>

                <div className="space-y-2 text-sm">
                  {cartItems.map((ci) => {
                    const name = ci.item?.title || ci.bundle?.title || 'Item';
                    const pricePerDay = ci.item?.pricePerDay || ci.bundle?.bundlePrice || 0;
                    const ins = ci.hasInsurance && ci.item?.insurancePricePerDay
                      ? ci.item.insurancePricePerDay * ci.totalDays
                      : 0;
                    const lineTotal = pricePerDay * ci.totalDays + ins;
                    return (
                      <div key={ci._id} className="flex justify-between text-gray-600">
                        <span className="truncate max-w-[180px]">{name} × {ci.totalDays}d</span>
                        <span>₹{lineTotal.toLocaleString('en-IN')}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between font-bold text-gray-900">
                  <span>Subtotal</span>
                  <span>₹{cartSubtotal.toLocaleString('en-IN')}</span>
                </div>

                <p className="text-xs text-gray-400 mt-1 mb-4">
                  Final amount confirmed at checkout
                </p>

                <Link
                  to="/rentals"
                  className="block w-full bg-indigo-600 text-white text-center font-semibold py-3 rounded-xl hover:bg-indigo-700 transition-colors text-sm"
                >
                  Proceed to Checkout
                </Link>
                <p className="text-xs text-gray-400 text-center mt-2">
                  You won't be charged until owner accepts
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CartPage;
