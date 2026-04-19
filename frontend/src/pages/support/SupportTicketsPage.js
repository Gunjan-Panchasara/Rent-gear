import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TicketIcon, PlusIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { listSupportTickets, createSupportTicket } from '../../services/supportApiService';

const STATUS_STYLES = {
  open: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-green-50 text-green-700 border-green-200',
  closed: 'bg-gray-100 text-gray-600 border-gray-200',
};

const PRIORITY_STYLES = {
  low: 'text-gray-500',
  medium: 'text-yellow-600',
  high: 'text-orange-600',
  urgent: 'text-red-600 font-semibold',
};

const TICKET_TYPES = [
  { value: 'dispute', label: 'Dispute' },
  { value: 'damage_claim', label: 'Damage Claim' },
  { value: 'payment_issue', label: 'Payment Issue' },
  { value: 'cancellation', label: 'Cancellation' },
  { value: 'general', label: 'General' },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

function getTimeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function TicketCard({ ticket }) {
  return (
    <Link
      to={`/support/${ticket._id}`}
      className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200 p-4 block"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                STATUS_STYLES[ticket.status] || 'bg-gray-100 text-gray-600'
              }`}
            >
              {ticket.status.replace('_', ' ')}
            </span>
            <span className={`text-xs ${PRIORITY_STYLES[ticket.priority] || 'text-gray-500'}`}>
              {ticket.priority} priority
            </span>
          </div>
          <h3 className="text-sm font-semibold text-gray-900 mt-1 truncate">{ticket.subject}</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Type: {TICKET_TYPES.find((t) => t.value === ticket.type)?.label || ticket.type}
          </p>
          {ticket.rental && (
            <p className="text-xs text-indigo-500 mt-0.5">
              Rental: #{ticket.rental.rentalCode || ticket.rental}
            </p>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-gray-400">{getTimeAgo(ticket.createdAt)}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            #{ticket.ticketCode || ticket._id.slice(-6).toUpperCase()}
          </p>
        </div>
      </div>
    </Link>
  );
}

function SupportTicketsPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New ticket form state
  const [form, setForm] = useState({
    type: 'general',
    priority: 'medium',
    subject: '',
    description: '',
    rentalId: '',
  });
  const [formLoading, setFormLoading] = useState(false);

  const fetchTickets = useCallback(async () => {
    setIsLoading(true);
    try {
      const filters = { page, limit: 10 };
      if (statusFilter) filters.status = statusFilter;
      const response = await listSupportTickets(filters);
      setTickets(response.data?.tickets || []);
      setPagination(response.data?.pagination || null);
    } catch {
      toast.error('Failed to load support tickets');
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      toast.error('Subject and description are required');
      return;
    }
    setFormLoading(true);
    try {
      const payload = {
        type: form.type,
        priority: form.priority,
        subject: form.subject.trim(),
        description: form.description.trim(),
      };
      if (form.rentalId.trim()) payload.rentalId = form.rentalId.trim();
      const response = await createSupportTicket(payload);
      toast.success('Support ticket created successfully!');
      setShowCreateModal(false);
      setForm({ type: 'general', priority: 'medium', subject: '', description: '', rentalId: '' });
      const newTicketId = response.data?.ticket?._id;
      if (newTicketId) {
        navigate(`/support/${newTicketId}`);
      } else {
        fetchTickets();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <TicketIcon className="w-6 h-6 text-gray-700" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Support Tickets</h1>
                <p className="text-sm text-gray-500 mt-0.5">Get help with disputes, payments, and more.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              New Ticket
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Status filter */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <span className="text-sm text-gray-600 font-medium">Filter:</span>
          {['', 'open', 'in_progress', 'resolved', 'closed'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                statusFilter === s
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {s === '' ? 'All' : s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🎫</p>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No support tickets</h3>
            <p className="text-gray-500 text-sm mb-4">
              {statusFilter ? `No tickets with status "${statusFilter}".` : "You haven't opened any support tickets yet."}
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="text-indigo-600 text-sm hover:underline"
            >
              Create your first ticket
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {tickets.map((ticket) => (
                <TicketCard key={ticket._id} ticket={ticket} />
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

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-lg w-full my-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Open a Support Ticket</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    {TICKET_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject *</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  maxLength={120}
                  placeholder="Brief description of your issue"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description *</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={4}
                  placeholder="Describe your issue in detail..."
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Rental ID (optional)</label>
                <input
                  type="text"
                  value={form.rentalId}
                  onChange={(e) => setForm((f) => ({ ...f, rentalId: e.target.value }))}
                  placeholder="Paste Rental ID if this is related to a rental"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 font-mono"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 border border-gray-200 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 bg-indigo-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {formLoading ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupportTicketsPage;
