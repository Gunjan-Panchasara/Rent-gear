import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Squares2X2Icon, ListBulletIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import ItemCard from '../../components/items/ItemCard';
import FilterSidebar from '../../components/items/FilterSidebar';
import SearchBar from '../../components/items/SearchBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getItems } from '../../services/itemApiService';

function BrowseItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState('grid');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const buildFilters = useCallback(() => {
    const filters = {};
    ['category', 'condition', 'minPrice', 'maxPrice', 'city', 'sortBy', 'insuranceAvailable', 'search', 'page'].forEach(
      (key) => {
        const val = searchParams.get(key);
        if (val) filters[key] = val;
      }
    );
    return filters;
  }, [searchParams]);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filters = buildFilters();
      const response = await getItems(filters);
      setItems(response.data.items || []);
      setMeta(response.meta || null);
    } catch {
      setError('Unable to load items. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, [buildFilters]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const updateSearchParams = (newFilters) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    params.delete('page');
    setSearchParams(params);
  };

  const handleFiltersChange = (updatedFilters) => {
    updateSearchParams(updatedFilters);
  };

  const handleClearFilters = () => {
    setSearchParams({});
  };

  const handleSearch = (query) => {
    updateSearchParams({ search: query });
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
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Browse Items</h1>
              {meta && (
                <p className="text-sm text-gray-500 mt-1">
                  {meta.totalCount.toLocaleString('en-IN')} items available
                </p>
              )}
            </div>
            <SearchBar
              initialQuery={currentFilters.search || ''}
              onSearch={handleSearch}
              placeholder="Search items, brands, categories..."
              className="w-full sm:w-80"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Sidebar (desktop) */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-sm p-5 sticky top-4">
              <h2 className="font-semibold text-gray-900 mb-4">Filters</h2>
              <FilterSidebar
                filters={currentFilters}
                onFiltersChange={handleFiltersChange}
                onClear={handleClearFilters}
              />
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                className="lg:hidden flex items-center gap-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50"
                onClick={() => setFilterDrawerOpen(true)}
              >
                <AdjustmentsHorizontalIcon className="w-4 h-4" />
                Filters
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  className={`p-2 rounded-lg transition-colors ${view === 'grid' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
                  aria-label="Grid view"
                >
                  <Squares2X2Icon className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className={`p-2 rounded-lg transition-colors ${view === 'list' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
                  aria-label="List view"
                >
                  <ListBulletIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Mobile filter drawer */}
            <FilterSidebar
              filters={currentFilters}
              onFiltersChange={handleFiltersChange}
              onClear={handleClearFilters}
              isOpen={filterDrawerOpen}
              onClose={() => setFilterDrawerOpen(false)}
            />

            {/* Item grid/list */}
            {isLoading ? (
              <div className="flex justify-center py-20">
                <LoadingSpinner />
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <p className="text-5xl mb-4">⚠️</p>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Failed to load items</h3>
                <p className="text-gray-500 text-sm mb-4">{error}</p>
                <button
                  type="button"
                  onClick={fetchItems}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                >
                  Try Again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-5xl mb-4">🔍</p>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">No items found</h3>
                <p className="text-gray-500 text-sm">
                  Try adjusting your filters or searching for something else.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 text-indigo-600 text-sm hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div
                  className={
                    view === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
                      : 'flex flex-col gap-3'
                  }
                >
                  {items.map((item) => (
                    <ItemCard key={item._id} item={item} view={view} />
                  ))}
                </div>

                {/* Pagination */}
                {meta && meta.totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-8">
                    <button
                      type="button"
                      onClick={() => handlePageChange(meta.page - 1)}
                      disabled={!meta.hasPrevPage}
                      className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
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
                      className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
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

export default BrowseItemsPage;
