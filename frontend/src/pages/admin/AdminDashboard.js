import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboard } from '../../services/adminApiService';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const StatCard = ({ label, value, sub, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    red: 'bg-red-50 border-red-200 text-red-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700',
  };
  return (
    <div className={`rounded-xl border p-5 ${colors[color]}`}>
      <p className="text-sm font-medium opacity-70">{label}</p>
      <p className="text-3xl font-bold mt-1">{value ?? '—'}</p>
      {sub && <p className="text-xs mt-1 opacity-60">{sub}</p>}
    </div>
  );
};

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAdminDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (error) return <div className="p-8 text-red-600">{error}</div>;

  const { overview, rentalsByStatus, charts } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link to="/admin/users" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Users</Link>
          <Link to="/admin/rentals" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Rentals</Link>
          <Link to="/admin/items" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">Items</Link>
          <Link to="/admin/support" className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700">Support</Link>
          <Link to="/admin/logs" className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700">Logs</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Users" value={overview.totalUsers} sub={`+${overview.newUsersToday} today`} color="blue" />
        <StatCard label="Banned Users" value={overview.bannedUsers} color="red" />
        <StatCard label="Total Items" value={overview.totalItems} sub={`${overview.activeItems} active`} color="purple" />
        <StatCard label="Total Rentals" value={overview.totalRentals} color="green" />
        <StatCard label="Active Rentals" value={overview.activeRentals} color="green" />
        <StatCard label="Completed Rentals" value={overview.completedRentals} color="blue" />
        <StatCard label="Disputed Rentals" value={overview.disputedRentals} color="red" />
        <StatCard label="Open Tickets" value={overview.openTickets} color="yellow" />
        <StatCard label="Platform Revenue" value={`₹${overview.totalRevenue?.toLocaleString('en-IN')}`} color="green" />
        <StatCard label="Escrow Held" value={`₹${overview.escrowHeld?.toLocaleString('en-IN')}`} color="orange" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Rentals by Status</h2>
        <div className="flex flex-wrap gap-3">
          {rentalsByStatus.map((s) => (
            <div key={s._id} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-4 py-2">
              <span className="text-sm font-medium text-gray-600">{s._id.replace(/_/g, ' ')}</span>
              <span className="text-sm font-bold text-gray-900">{s.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Revenue — Last 30 Days</h2>
          {charts.revenueChart.length === 0 ? (
            <p className="text-gray-400 text-sm">No data yet</p>
          ) : (
            <div className="overflow-auto max-h-64">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="pb-2">Date</th><th className="pb-2">Rentals</th><th className="pb-2">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {charts.revenueChart.map((r) => (
                    <tr key={r._id} className="border-b last:border-0">
                      <td className="py-1.5 text-gray-600">{r._id}</td>
                      <td className="py-1.5">{r.rentals}</td>
                      <td className="py-1.5 font-medium text-green-700">₹{r.revenue?.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">New Users — Last 30 Days</h2>
          {charts.newUsersChart.length === 0 ? (
            <p className="text-gray-400 text-sm">No data yet</p>
          ) : (
            <div className="overflow-auto max-h-64">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="pb-2">Date</th><th className="pb-2">New Users</th>
                  </tr>
                </thead>
                <tbody>
                  {charts.newUsersChart.map((r) => (
                    <tr key={r._id} className="border-b last:border-0">
                      <td className="py-1.5 text-gray-600">{r._id}</td>
                      <td className="py-1.5 font-medium text-blue-700">{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
