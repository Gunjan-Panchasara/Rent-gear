import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import ItemCard from '../../components/items/ItemCard';
import SearchBar from '../../components/items/SearchBar';
import FilterSidebar from '../../components/items/FilterSidebar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getItemsByCategory } from '../../services/itemApiService';
import { ITEM_CATEGORIES } from '../../utils/apiConstants';

function CategoryPage() {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const categoryInfo = ITEM_CATEGORIES.find((c) => c.value === category);

  const buildFilters = () => {
    const filters = {};
    ['sortBy', 'condition', 'minPrice', 'maxPrice', 'city', 'page'].forEach((key) => {
      const val = searchParams.get(key);
      if (val) filters[key] = val;
    });
    return filters;
  };

  useEffect(() => {
    const fetchItems = async () => {
      setIsLoading(true);
      try {
        const filters = buildFilters();
        const response = await getItemsByCategory(category, filters);
        setItems(response.data.items || []);
        setMeta(response.meta || null);
      } catch {
        toast.error('Failed to load items in this category');
      } finally {
        setIsLoading(false);
      }
    };
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, searchParams]);

  const handleFiltersChange = (updatedFilters) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updatedFilters).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    params.delete('page');
    setSearchParams(params);
  };

  const handlePageChange = (newPage) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', newPage);
    setSearchParams(params);
    window.scrollTo(0, 0);
  };

  const currentFilters = buildFilters();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Category header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex items-center gap-3">
              {categoryInfo && (
                <span className="text-4xl">{categoryInfo.icon}</span>
              )}
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {categoryInfo?.label || category?.replace(/_/g, ' ')}
                </h1>
                {meta && (
                  <p className="text-sm text-gray-500 mt-1">
                    {meta.totalCount.toLocaleString('en-IN')} items available
                  </p>
                )}
              </div>
            </div>
            <SearchBar
              placeholder={`Search in ${categoryInfo?.label || 'this category'}...`}
              className="w-full sm:w-72"
              onSearch={(q) => {
                if (q) navigate(`/items?category=${encodeURIComponent(category)}&search=${encodeURIComponent(q)}`);
              }}
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-sm p-5 sticky top-4">
              <h2 className="font-semibold text-gray-900 mb-4">Filters</h2>
              <FilterSidebar
                filters={currentFilters}
                onFiltersChange={handleFiltersChange}
                onClear={() => setSearchParams({})}
              />
            </div>
          </aside>

          {/* Items grid */}
          <div className="flex-1 min-w-0">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <LoadingSpinner />
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-5xl mb-4">{categoryInfo?.icon || '📦'}</p>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">No items in this category yet</h3>
                <p className="text-gray-500 text-sm">Be the first to list an item here!</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {items.map((item) => (
                    <ItemCard key={item._id} item={item} />
                  ))}
                </div>

                {meta && meta.totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-8">
                    <button
                      type="button"
                      onClick={() => handlePageChange(meta.page - 1)}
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
                      onClick={() => handlePageChange(meta.page + 1)}
                      disabled={!meta.hasNextPage}
                      className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CategoryPage;
