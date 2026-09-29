import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminListRentals } from '../../services/adminApiService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  requested: 'bg-yellow-100 text-yellow-700',
  owner_accepted: 'bg-blue-100 text-blue-700',
  rental_active: 'bg-green-100 text-green-700',
  payment_released: 'bg-green-200 text-green-800',
  disputed: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-600',
  item_returned: 'bg-purple-100 text-purple-700',
};

const RENTAL_STATUSES = [
  'requested','owner_accepted','owner_rejected','awaiting_pickup','cancelled',
  'cancelled_after_payment','item_picked_up','rental_active','item_returned',
  'payment_released','disputed',
];

const AdminRentalsPage = () => {
  const [rentals, setRentals] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchRentals = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 20 };
    if (statusFilter) params.status = statusFilter;
    adminListRentals(params)
      .then((res) => {
        setRentals(res.data.data.rentals);
        setPagination(res.data.data.pagination);
      })
      .catch(() => toast.error('Failed to load rentals'))
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  useEffect(() => { fetchRentals(); }, [fetchRentals]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/admin" className="text-blue-600 hover:underline text-sm">← Dashboard</Link>
        <h1 className="text-2xl font-bold text-gray-900">Rentals</h1>
      </div>

      <div className="mb-6">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
          <option value="">All Statuses</option>
          {RENTAL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Code</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Item</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Renter</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Owner</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Amount</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                </tr>
              </thead>
              <tbody>
                {rentals.map((r) => (
                  <tr key={r._id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">{r.rentalCode}</td>
                    <td className="px-4 py-3 text-gray-800">{r.item?.title || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="text-gray-800">{r.renter?.firstName} {r.renter?.lastName}</div>
                      <div className="text-gray-400 text-xs">{r.renter?.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-gray-800">{r.owner?.firstName} {r.owner?.lastName}</div>
                      <div className="text-gray-400 text-xs">{r.owner?.email}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">₹{r.totalAmountCharged?.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[r.status] || 'bg-gray-100 text-gray-600'}`}>
                        {r.status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(r.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
            <span>{pagination.total} total rentals</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-50">Prev</button>
              <span className="px-3 py-1">Page {page} of {pagination.totalPages}</span>
              <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}
                className="px-3 py-1 border rounded disabled:opacity-40 hover:bg-gray-50">Next</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminRentalsPage;
