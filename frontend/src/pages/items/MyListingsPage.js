import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusIcon, PencilSquareIcon, TrashIcon, EyeIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getOwnerItems, deleteItem, getOwnerDashboardStats, markItemUnavailable } from '../../services/itemApiService';
import { useAuth } from '../../context/AuthContext';
import { ITEM_CONDITIONS } from '../../utils/apiConstants';

function StatCard({ label, value, icon: Icon, color = 'text-indigo-600' }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3">
      <div className={`p-2.5 rounded-lg bg-gray-50 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value ?? '—'}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function MyListingsPage() {
  const { currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);

  const fetchData = async () => {
    if (!currentUser?._id) return;
    setIsLoading(true);
    try {
      const [itemsResponse, statsResponse] = await Promise.all([
        getOwnerItems(currentUser._id, { page }),
        getOwnerDashboardStats(),
      ]);
      setItems(itemsResponse.data.items || []);
      setMeta(itemsResponse.meta || null);
      setStats(statsResponse.data || null);
    } catch {
      toast.error('Failed to load your listings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?._id, page]);

  const handleDelete = async (itemId, itemTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${itemTitle}"? This action cannot be undone.`)) return;

    setDeletingId(itemId);
    try {
      await deleteItem(itemId);
      toast.success('Listing deleted successfully');
      setItems((prev) => prev.filter((item) => item._id !== itemId));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete listing');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      await markItemUnavailable(item._id, !item.isAvailable);
      setItems((prev) =>
        prev.map((i) => (i._id === item._id ? { ...i, isAvailable: !i.isAvailable } : i))
      );
      toast.success(`Item marked as ${!item.isAvailable ? 'available' : 'unavailable'}`);
    } catch {
      toast.error('Failed to update availability');
    }
  };

  const conditionLabel = (condition) =>
    ITEM_CONDITIONS.find((c) => c.value === condition)?.label || condition;

  if (isLoading && items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Listings</h1>
            <p className="text-sm text-gray-500 mt-1">Manage your rental items</p>
          </div>
          <Link
            to="/items/new"
            className="flex items-center gap-2 bg-indigo-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            New Listing
          </Link>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <StatCard label="Total Listings" value={stats.totalListings} icon={ChartBarIcon} />
            <StatCard label="Active Listings" value={stats.activeListings} icon={EyeIcon} color="text-emerald-600" />
            <StatCard label="Total Views" value={stats.totalViews?.toLocaleString('en-IN')} icon={EyeIcon} color="text-blue-600" />
            <StatCard label="Total Rentals" value={stats.totalRentals} icon={StarIcon} color="text-yellow-600" />
          </div>
        )}

        {/* Items list */}
        {items.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-5xl mb-4">📦</p>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No listings yet</h3>
            <p className="text-gray-500 text-sm mb-6">Create your first listing and start earning from your idle items.</p>
            <Link
              to="/items/new"
              className="inline-flex items-center gap-2 bg-indigo-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-indigo-700"
            >
              <PlusIcon className="w-4 h-4" />
              Create First Listing
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const mainImage = item.images?.find((img) => img.isMain)?.url || item.images?.[0]?.url;
              return (
                <div key={item._id} className="bg-white rounded-xl shadow-sm border border-gray-100 flex gap-4 p-4">
                  {/* Thumbnail */}
                  <div className="w-24 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                    {mainImage ? (
                      <img src={mainImage} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl text-gray-400">📦</div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-900 truncate flex-1">{item.title}</h3>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {!item.isActive && (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Deleted</span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {item.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-gray-500 mt-1">
                      <span>{item.category?.replace(/_/g, ' ')}</span>
                      <span>·</span>
                      <span>{conditionLabel(item.condition)}</span>
                      <span>·</span>
                      <span className="font-medium text-indigo-600">₹{item.pricePerDay}/day</span>
                      <span>·</span>
                      <span>{item.viewCount || 0} views</span>
                      {item.averageRating > 0 && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-0.5 text-yellow-600">
                            <StarIcon className="w-3 h-3" />
                            {item.averageRating.toFixed(1)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Link
                      to={`/items/${item._id}`}
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="View listing"
                    >
                      <EyeIcon className="w-4 h-4" />
                    </Link>
                    <Link
                      to={`/items/${item._id}/edit`}
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Edit listing"
                    >
                      <PencilSquareIcon className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(item)}
                      className="p-2 text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                      title={item.isAvailable ? 'Mark unavailable' : 'Mark available'}
                    >
                      {item.isAvailable ? '🔒' : '🔓'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id, item.title)}
                      disabled={deletingId === item._id}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                      title="Delete listing"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={!meta.hasPrevPage}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!meta.hasNextPage}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyListingsPage;
