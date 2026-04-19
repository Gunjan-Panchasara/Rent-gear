import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CalendarIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getRenterRentals, getOwnerRentals } from '../../services/rentalApiService';

const STATUS_STYLES = {
  requested: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  owner_accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  owner_rejected: 'bg-red-50 text-red-700 border-red-200',
  awaiting_pickup: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  cancelled: 'bg-gray-100 text-gray-600 border-gray-200',
  cancelled_after_payment: 'bg-red-50 text-red-700 border-red-200',
  item_picked_up: 'bg-purple-50 text-purple-700 border-purple-200',
  rental_active: 'bg-green-50 text-green-700 border-green-200',
  item_returned: 'bg-teal-50 text-teal-700 border-teal-200',
  payment_released: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  disputed: 'bg-orange-50 text-orange-700 border-orange-200',
};

const STATUS_LABELS = {
  requested: 'Requested',
  owner_accepted: 'Accepted',
  owner_rejected: 'Rejected',
  awaiting_pickup: 'Awaiting Pickup',
  cancelled: 'Cancelled',
  cancelled_after_payment: 'Cancelled (Refunded)',
  item_picked_up: 'Picked Up',
  rental_active: 'Active',
  item_returned: 'Returned',
  payment_released: 'Completed',
  disputed: 'Disputed',
};

function RentalCard({ rental, viewAs }) {
  const item = rental.item || {};
  const counterparty = viewAs === 'renter' ? rental.owner : rental.renter;
  const mainImage = item.images?.find((img) => img.isMain)?.url || item.images?.[0]?.url;

  const startDate = rental.startDate
    ? new Date(rental.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
  const endDate = rental.endDate
    ? new Date(rental.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

  return (
    <Link
      to={`/rentals/${rental._id}`}
      className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200 flex gap-4 p-4"
    >
      <div className="flex-shrink-0 w-20 h-20 rounded-lg bg-gray-100 overflow-hidden">
        {mainImage ? (
          <img src={mainImage} alt={item.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <h3 className="text-sm font-semibold text-gray-900 truncate">{item.title || 'Untitled Item'}</h3>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLES[rental.status] || 'bg-gray-100 text-gray-600'}`}>
            {STATUS_LABELS[rental.status] || rental.status}
          </span>
        </div>

        <p className="text-xs text-gray-500 mt-1">
          {viewAs === 'renter' ? 'Owner' : 'Renter'}:{' '}
          <span className="font-medium text-gray-700">
            {counterparty?.firstName} {counterparty?.lastName}
          </span>
        </p>

        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <CalendarIcon className="w-3 h-3" />
            {startDate} – {endDate}
          </span>
          <span className="font-semibold text-gray-800">₹{rental.totalAmountCharged?.toLocaleString('en-IN')}</span>
        </div>

        <p className="text-xs text-gray-400 mt-1">#{rental.rentalCode}</p>
      </div>
    </Link>
  );
}

function MyRentalsPage() {
  const [activeTab, setActiveTab] = useState('renting');
  const [status, setStatus] = useState('');
  const [rentals, setRentals] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRentals = useCallback(async () => {
    setIsLoading(true);
    try {
      const filters = { page, limit: 10 };
      if (status) filters.status = status;

      const response =
        activeTab === 'renting'
          ? await getRenterRentals(filters)
          : await getOwnerRentals(filters);

      setRentals(response.data?.rentals || []);
      setPagination(response.data?.pagination || null);
    } catch {
      toast.error('Failed to load rentals');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, status, page]);

  useEffect(() => {
    fetchRentals();
  }, [fetchRentals]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
    setStatus('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-gray-900">My Rentals</h1>
          <p className="text-sm text-gray-500 mt-1">Manage all your rental activity in one place.</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 mb-6 w-fit">
          {[
            { key: 'renting', label: 'Items I Rented' },
            { key: 'lending', label: 'My Listings Rented Out' },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <span className="text-sm text-gray-600 font-medium">Filter:</span>
          {['', 'requested', 'rental_active', 'item_returned', 'payment_released', 'cancelled'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatus(s); setPage(1); }}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                status === s
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {s === '' ? 'All' : STATUS_LABELS[s] || s}
            </button>
          ))}
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : rentals.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">📋</p>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No rentals found</h3>
            <p className="text-gray-500 text-sm">
              {activeTab === 'renting'
                ? "You haven't rented any items yet."
                : "No one has rented your items yet."}
            </p>
            {activeTab === 'renting' && (
              <Link to="/items" className="mt-4 inline-block text-indigo-600 text-sm hover:underline">
                Browse items to rent
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {rentals.map((rental) => (
                <RentalCard key={rental._id} rental={rental} viewAs={activeTab === 'renting' ? 'renter' : 'owner'} />
              ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button
                  type="button"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page <= 1}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= pagination.totalPages}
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
  );
}

export default MyRentalsPage;
