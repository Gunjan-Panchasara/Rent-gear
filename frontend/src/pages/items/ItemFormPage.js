import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PhotoIcon, XMarkIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { ITEM_CATEGORIES, ITEM_CONDITIONS } from '../../utils/apiConstants';
import { createItem, updateItem, getItemById, estimateItemPrice, uploadItemImages } from '../../services/itemApiService';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  condition: '',
  pricePerDay: '',
  pricePerWeek: '',
  pricePerMonth: '',
  depositAmount: '',
  minimumRentalDays: '1',
  maximumRentalDays: '30',
  insuranceAvailable: false,
  insurancePricePerDay: '',
  location: {
    address: '',
    city: '',
    state: '',
    pincode: '',
  },
  tags: '',
};

function ItemFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [priceEstimate, setPriceEstimate] = useState(null);
  const [isEstimating, setIsEstimating] = useState(false);

  // Revoke object URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  // Load existing item when editing
  useEffect(() => {
    if (!isEditing) return;

    const fetchItem = async () => {
      try {
        const response = await getItemById(id);
        const item = response.data.item;
        setFormData({
          title: item.title || '',
          description: item.description || '',
          category: item.category || '',
          condition: item.condition || '',
          pricePerDay: item.pricePerDay?.toString() || '',
          pricePerWeek: item.pricePerWeek?.toString() || '',
          pricePerMonth: item.pricePerMonth?.toString() || '',
          depositAmount: item.depositAmount?.toString() || '',
          minimumRentalDays: item.minimumRentalDays?.toString() || '1',
          maximumRentalDays: item.maximumRentalDays?.toString() || '30',
          insuranceAvailable: item.insuranceAvailable || false,
          insurancePricePerDay: item.insurancePricePerDay?.toString() || '',
          location: {
            address: item.location?.address || '',
            city: item.location?.city || '',
            state: item.location?.state || '',
            pincode: item.location?.pincode || '',
          },
          tags: item.tags?.join(', ') || '',
        });
        setExistingImages(item.images || []);
      } catch {
        toast.error('Failed to load item details');
        navigate('/my-listings');
      } finally {
        setIsLoading(false);
      }
    };

    fetchItem();
  }, [id, isEditing, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('location.')) {
      const locationField = name.split('.')[1];
      setFormData((prev) => ({
        ...prev,
        location: { ...prev.location, [locationField]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const maxNewImages = 10 - existingImages.length;

    const validFiles = files.filter((file) => {
      if (!file.type.startsWith('image/')) return false;
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 5MB and was skipped.`);
        return false;
      }
      return true;
    });

    const trimmedFiles = validFiles.slice(0, maxNewImages);

    setSelectedImages(trimmedFiles);
    setImagePreviews((prev) => {
      prev.forEach((url) => URL.revokeObjectURL(url));
      return trimmedFiles.map((file) => URL.createObjectURL(file));
    });
  };

  const handleGetEstimate = async () => {
    if (!formData.category || !formData.condition) {
      toast.error('Please select category and condition first');
      return;
    }
    setIsEstimating(true);
    try {
      const response = await estimateItemPrice(formData.category, formData.condition);
      const estimate = response.data;
      setPriceEstimate(estimate);
      setFormData((prev) => ({
        ...prev,
        pricePerDay: estimate.suggestedPricePerDay.toString(),
        pricePerWeek: estimate.suggestedPricePerWeek.toString(),
        pricePerMonth: estimate.suggestedPricePerMonth.toString(),
      }));
      toast.success('Price estimate applied!');
    } catch {
      toast.error('Failed to get price estimate');
    } finally {
      setIsEstimating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title || !formData.description || !formData.category || !formData.condition || !formData.pricePerDay) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    let itemId = id;

    try {
      const payload = {
        ...formData,
        location: JSON.stringify(formData.location),
        tags: formData.tags
          ? formData.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
      };

      if (isEditing) {
        await updateItem(id, payload);
        toast.success('Item updated successfully!');
      } else {
        const response = await createItem(payload);
        itemId = response.data.item._id;
        toast.success('Item created successfully!');
      }

      // Upload new images if any — failures don't create a duplicate item
      if (selectedImages.length > 0 && itemId) {
        const validImages = selectedImages.filter(
          (f) => f && f.size > 0 && f.type.startsWith('image/')
        );
        if (validImages.length > 0) {
          const imageFormData = new FormData();
          validImages.forEach((file) => imageFormData.append('images', file));
          try {
            await uploadItemImages(itemId, imageFormData);
          } catch (imgError) {
            toast.error('Item saved but image upload failed. You can add images by editing the listing.');
          }
        }
      }

      navigate(`/items/${itemId}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save item. Please try again.');
    } finally {
      setIsSaving(false);
    }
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            {isEditing ? 'Edit Listing' : 'Create New Listing'}
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Basic Information</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="e.g. Canon EOS 5D Mark IV Camera"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">{formData.title.length}/100</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  maxLength={2000}
                  placeholder="Describe your item in detail — brand, model, accessories included, usage instructions..."
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-vertical"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">{formData.description.length}/2000</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  >
                    <option value="">Select category</option>
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Condition <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="condition"
                    value={formData.condition}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  >
                    <option value="">Select condition</option>
                    {ITEM_CONDITIONS.map((cond) => (
                      <option key={cond.value} value={cond.value}>{cond.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  name="tags"
                  value={formData.tags}
                  onChange={handleChange}
                  placeholder="e.g. camera, photography, dslr"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            </section>

            {/* Pricing */}
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <h2 className="text-base font-semibold text-gray-800">Pricing</h2>
                <button
                  type="button"
                  onClick={handleGetEstimate}
                  disabled={isEstimating}
                  className="text-xs text-indigo-600 hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  {isEstimating ? <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" /> : null}
                  Get market estimate
                </button>
              </div>

              {priceEstimate && (
                <div className="bg-indigo-50 rounded-lg p-3 text-xs text-indigo-700">
                  Market estimate applied: ₹{priceEstimate.suggestedPricePerDay}/day. {priceEstimate.note}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price / Day (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="pricePerDay"
                    value={formData.pricePerDay}
                    onChange={handleChange}
                    min="0"
                    placeholder="e.g. 500"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price / Week (₹)</label>
                  <input
                    type="number"
                    name="pricePerWeek"
                    value={formData.pricePerWeek}
                    onChange={handleChange}
                    min="0"
                    placeholder="e.g. 2800"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price / Month (₹)</label>
                  <input
                    type="number"
                    name="pricePerMonth"
                    value={formData.pricePerMonth}
                    onChange={handleChange}
                    min="0"
                    placeholder="e.g. 9000"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Security Deposit (₹)</label>
                  <input
                    type="number"
                    name="depositAmount"
                    value={formData.depositAmount}
                    onChange={handleChange}
                    min="0"
                    placeholder="e.g. 2000"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Rental Days</label>
                  <input
                    type="number"
                    name="minimumRentalDays"
                    value={formData.minimumRentalDays}
                    onChange={handleChange}
                    min="1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Rental Days</label>
                  <input
                    type="number"
                    name="maximumRentalDays"
                    value={formData.maximumRentalDays}
                    onChange={handleChange}
                    min="1"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>

              {/* Insurance */}
              <div className="border border-gray-200 rounded-lg p-4 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="insuranceAvailable"
                    checked={formData.insuranceAvailable}
                    onChange={handleChange}
                    className="accent-indigo-600 w-4 h-4"
                  />
                  <span className="text-sm font-medium text-gray-700">Offer insurance option to renters</span>
                </label>

                {formData.insuranceAvailable && (
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Insurance price per day (₹)</label>
                    <input
                      type="number"
                      name="insurancePricePerDay"
                      value={formData.insurancePricePerDay}
                      onChange={handleChange}
                      min="0"
                      placeholder="e.g. 100"
                      className="w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Location */}
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Location</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input
                  type="text"
                  name="location.address"
                  value={formData.location.address}
                  onChange={handleChange}
                  placeholder="Street address"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    name="location.city"
                    value={formData.location.city}
                    onChange={handleChange}
                    placeholder="e.g. Mumbai"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <input
                    type="text"
                    name="location.state"
                    value={formData.location.state}
                    onChange={handleChange}
                    placeholder="e.g. Maharashtra"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
                  <input
                    type="text"
                    name="location.pincode"
                    value={formData.location.pincode}
                    onChange={handleChange}
                    placeholder="e.g. 400001"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>
            </section>

            {/* Images */}
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">
                Images (max 10)
              </h2>

              {/* Existing images */}
              {existingImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {existingImages.map((img, index) => (
                    <div key={img.publicId || index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200">
                      <img src={img.url} alt={`Existing ${index + 1}`} className="w-full h-full object-cover" />
                      {img.isMain && (
                        <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs text-center py-0.5">Main</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-6 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
                <PhotoIcon className="w-10 h-10 text-gray-400 mb-2" />
                <p className="text-sm text-gray-600 font-medium">Click to upload images</p>
                <p className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP up to 5MB each</p>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>

              {imagePreviews.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200">
                      <img src={preview} alt={`New ${index + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        className="absolute top-0.5 right-0.5 bg-black/50 text-white rounded-full p-0.5"
                        onClick={() => {
                          setImagePreviews((prev) => prev.filter((_, i) => i !== index));
                          setSelectedImages((prev) => prev.filter((_, i) => i !== index));
                        }}
                      >
                        <XMarkIcon className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2.5 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isSaving ? 'Saving...' : isEditing ? 'Update Listing' : 'Create Listing'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ItemFormPage;
