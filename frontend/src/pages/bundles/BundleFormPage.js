import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PlusIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { createBundle, updateBundle, getBundleById } from '../../services/bundleApiService';
import { getOwnerItems } from '../../services/itemApiService';
import { useAuth } from '../../context/AuthContext';

function BundleFormPage() {
  const { id } = useParams(); // set when editing
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isEditing = Boolean(id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [discount, setDiscount] = useState(0);
  const [selectedItems, setSelectedItems] = useState([]); // [{ item: itemObj, quantity }]
  const [myItems, setMyItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Load owner's items + (if editing) bundle data
  useEffect(() => {
    const load = async () => {
      setIsPageLoading(true);
      try {
        const itemsRes = await getOwnerItems(currentUser._id);
        const items = itemsRes.data?.items || [];
        setMyItems(items);

        if (isEditing) {
          const bundleRes = await getBundleById(id);
          const bundle = bundleRes.data?.bundle;
          if (bundle) {
            setTitle(bundle.title || '');
            setDescription(bundle.description || '');
            setCategory(bundle.category || '');
            setDiscount(bundle.discountPercentage || 0);
            setSelectedItems(
              (bundle.items || []).map((entry) => ({
                item: entry.item,
                quantity: entry.quantity || 1,
              }))
            );
          }
        }
      } catch {
        toast.error('Failed to load data');
      } finally {
        setIsPageLoading(false);
      }
    };
    if (currentUser?._id) load();
  }, [currentUser, id, isEditing]);

  const handleAddItem = (itemId) => {
    const item = myItems.find((i) => i._id === itemId);
    if (!item) return;
    if (selectedItems.find((si) => si.item._id === itemId)) {
      toast.error('Item already added');
      return;
    }
    setSelectedItems((prev) => [...prev, { item, quantity: 1 }]);
  };

  const handleRemoveItem = (itemId) => {
    setSelectedItems((prev) => prev.filter((si) => si.item._id !== itemId));
  };

  const handleQtyChange = (itemId, qty) => {
    setSelectedItems((prev) =>
      prev.map((si) =>
        si.item._id === itemId ? { ...si, quantity: Math.max(1, Number(qty)) } : si
      )
    );
  };

  const originalTotal = selectedItems.reduce(
    (sum, si) => sum + si.item.pricePerDay * si.quantity,
    0
  );
  const discountedTotal = Math.round(originalTotal * (1 - discount / 100));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { toast.error('Title is required'); return; }
    if (selectedItems.length === 0) { toast.error('Add at least one item'); return; }

    setSubmitting(true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      discountPercentage: Number(discount),
      items: selectedItems.map((si) => ({ item: si.item._id, quantity: si.quantity })),
    };

    try {
      if (isEditing) {
        await updateBundle(id, payload);
        toast.success('Package updated!');
      } else {
        await createBundle(payload);
        toast.success('Package created!');
      }
      navigate('/my-bundles');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save package');
    } finally {
      setSubmitting(false);
    }
  };

  if (isPageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  const availableItems = myItems.filter(
    (it) => !selectedItems.find((si) => si.item._id === it._id)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-700">
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">
            {isEditing ? 'Edit Package' : 'Create Package'}
          </h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic info */}
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">Package Details</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="e.g. Photography Starter Kit"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Describe what's included and ideal use cases…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Photography, Camping…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Discount (0–50%)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="flex-1 accent-indigo-600"
                />
                <span className="text-sm font-semibold text-indigo-600 w-10 text-center">
                  {discount}%
                </span>
              </div>
            </div>
          </div>

          {/* Item selection */}
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">Items in Package</h2>

            {/* Add item dropdown */}
            {availableItems.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Add an Item</label>
                <select
                  onChange={(e) => { if (e.target.value) handleAddItem(e.target.value); e.target.value = ''; }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                  defaultValue=""
                >
                  <option value="" disabled>Select an item…</option>
                  {availableItems.map((it) => (
                    <option key={it._id} value={it._id}>
                      {it.title} — ₹{it.pricePerDay}/day
                    </option>
                  ))}
                </select>
              </div>
            )}

            {myItems.length === 0 && (
              <p className="text-sm text-gray-500">
                You have no active items. <a href="/items/new" className="text-indigo-600 hover:underline">Create an item</a> first.
              </p>
            )}

            {/* Selected items */}
            {selectedItems.length > 0 ? (
              <div className="space-y-2">
                {selectedItems.map((si) => (
                  <div
                    key={si.item._id}
                    className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{si.item.title}</p>
                      <p className="text-xs text-gray-500">₹{si.item.pricePerDay}/day</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-gray-500">Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={si.quantity}
                        onChange={(e) => handleQtyChange(si.item._id, e.target.value)}
                        className="w-14 border border-gray-200 rounded px-2 py-1 text-xs text-center focus:outline-none focus:ring-1 focus:ring-indigo-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(si.item._id)}
                      className="text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">No items selected yet.</p>
            )}
          </div>

          {/* Price summary */}
          {selectedItems.length > 0 && (
            <div className="bg-indigo-50 rounded-xl p-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Original total</span>
                <span>₹{originalTotal.toLocaleString('en-IN')}/day</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 mt-1">
                  <span>Discount ({discount}%)</span>
                  <span>-₹{(originalTotal - discountedTotal).toLocaleString('en-IN')}/day</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-indigo-700 mt-2 pt-2 border-t border-indigo-100">
                <span>Package Price</span>
                <span>₹{discountedTotal.toLocaleString('en-IN')}/day</span>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex-1 border border-gray-200 text-gray-700 rounded-xl py-3 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-indigo-600 text-white rounded-xl py-3 text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <PlusIcon className="h-4 w-4" />
              )}
              {submitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Package'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BundleFormPage;
