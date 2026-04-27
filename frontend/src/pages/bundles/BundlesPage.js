import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CubeIcon } from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getBundles } from '../../services/bundleApiService';
import toast from 'react-hot-toast';

function BundleCard({ bundle }) {
  const savings = bundle.originalTotalPrice - bundle.bundlePrice;
  const mainImage = bundle.items?.[0]?.item?.images?.find((i) => i.isMain)?.url
    || bundle.items?.[0]?.item?.images?.[0]?.url
    || bundle.image
    || null;

  return (
    <Link
      to={`/bundles/${bundle._id}`}
      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden border border-gray-100 flex flex-col group"
    >
      <div className="relative h-44 bg-gray-100 overflow-hidden">
        {mainImage ? (
          <img
            src={mainImage}
            alt={bundle.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl text-gray-300">
            <CubeIcon className="h-16 w-16 text-gray-300" />
          </div>
        )}
        {bundle.discountPercentage > 0 && (
          <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            -{bundle.discountPercentage}% OFF
          </div>
        )}
        <div className="absolute bottom-2 left-2 bg-indigo-600 text-white text-xs px-2 py-0.5 rounded-full font-medium">
          {bundle.items?.length || 0} items
        </div>
      </div>

      <div className="p-3 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 mb-1">{bundle.title}</h3>
        {bundle.category && (
          <p className="text-xs text-indigo-600 mb-1">{bundle.category.replace(/_/g, ' ')}</p>
        )}
        <p className="text-xs text-gray-500 mb-2">
          By {bundle.owner?.firstName} {bundle.owner?.lastName}
        </p>

        {bundle.averageRating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <StarIcon className="w-3 h-3 text-yellow-400" />
            <span className="text-xs text-gray-600">{bundle.averageRating.toFixed(1)}</span>
          </div>
        )}

        <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-50">
          <div>
            {savings > 0 && (
              <p className="text-xs text-gray-400 line-through">₹{bundle.originalTotalPrice.toLocaleString('en-IN')}</p>
            )}
            <p className="text-base font-bold text-indigo-600">₹{bundle.bundlePrice.toLocaleString('en-IN')}</p>
            <p className="text-xs text-gray-400">/ day</p>
          </div>
          {savings > 0 && (
            <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full">
              Save ₹{savings.toLocaleString('en-IN')}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function BundlesPage() {
  const [bundles, setBundles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetch = async () => {
      setIsLoading(true);
      try {
        const res = await getBundles({ page, sortBy, limit: 12 });
        setBundles(res.data?.bundles || []);
        setTotalPages(res.meta?.totalPages || 1);
      } catch {
        toast.error('Failed to load packages');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, [page, sortBy]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <CubeIcon className="h-6 w-6 text-indigo-600" />
                Packages
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Owner-curated bundles at discounted prices
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
              >
                <option value="newest">Newest</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : bundles.length === 0 ? (
          <div className="text-center py-20">
            <CubeIcon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">No packages yet</h2>
            <p className="text-gray-500 text-sm">Check back later or browse individual items.</p>
            <Link to="/items" className="btn-primary text-sm px-6 py-2 mt-4 inline-block">
              Browse Items
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {bundles.map((b) => (
                <BundleCard key={b._id} bundle={b} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-3 py-1.5 text-sm text-gray-600">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default BundlesPage;
