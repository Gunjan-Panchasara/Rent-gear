import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  CubeIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getMyBundles, deleteBundle } from '../../services/bundleApiService';

function MyBundlesPage() {
  const navigate = useNavigate();
  const [bundles, setBundles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const fetchBundles = async () => {
    setIsLoading(true);
    try {
      const res = await getMyBundles({ includeInactive: 'true' });
      setBundles(res.data?.bundles || []);
    } catch {
      toast.error('Failed to load your packages');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBundles();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this package?')) return;
    setDeletingId(id);
    try {
      await deleteBundle(id);
      toast.success('Package deleted');
      setBundles((prev) => prev.filter((b) => b._id !== id));
    } catch {
      toast.error('Failed to delete package');
    } finally {
      setDeletingId(null);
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
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <CubeIcon className="h-6 w-6 text-indigo-600" />
            My Packages
          </h1>
          <Link
            to="/bundles/new"
            className="btn-primary text-sm px-4 py-2 flex items-center gap-1"
          >
            <PlusIcon className="h-4 w-4" />
            New Package
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {bundles.length === 0 ? (
          <div className="text-center py-20">
            <CubeIcon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">No packages yet</h2>
            <p className="text-gray-500 text-sm mb-6">
              Create a package to bundle your items at a discounted price.
            </p>
            <Link to="/bundles/new" className="btn-primary text-sm px-6 py-2">
              Create Package
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bundles.map((bundle) => {
              const savings = bundle.originalTotalPrice - bundle.bundlePrice;
              const mainImage =
                bundle.items?.[0]?.item?.images?.find((i) => i.isMain)?.url ||
                bundle.items?.[0]?.item?.images?.[0]?.url ||
                bundle.image ||
                null;

              return (
                <div
                  key={bundle._id}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex gap-4 items-start"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                    {mainImage ? (
                      <img src={mainImage} alt={bundle.title} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <CubeIcon className="h-8 w-8 text-gray-300" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="font-semibold text-gray-900 line-clamp-1">{bundle.title}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {bundle.items?.length || 0} items ·{' '}
                          {bundle.discountPercentage > 0 ? `${bundle.discountPercentage}% off` : 'No discount'}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold text-indigo-600">₹{bundle.bundlePrice.toLocaleString('en-IN')}</p>
                        {savings > 0 && (
                          <p className="text-xs text-emerald-600">Save ₹{savings.toLocaleString('en-IN')}</p>
                        )}
                      </div>
                    </div>

                    {!bundle.isActive && (
                      <span className="inline-block text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full mt-1">
                        Inactive
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => navigate(`/bundles/${bundle._id}/edit`)}
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      aria-label="Edit"
                    >
                      <PencilSquareIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(bundle._id)}
                      disabled={deletingId === bundle._id}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                      aria-label="Delete"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyBundlesPage;
