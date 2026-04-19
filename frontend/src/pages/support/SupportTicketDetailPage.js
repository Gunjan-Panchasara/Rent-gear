import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeftIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getSupportTicketById, addSupportTicketMessage } from '../../services/supportApiService';
import { useAuth } from '../../context/AuthContext';

const STATUS_STYLES = {
  open: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-green-50 text-green-700 border-green-200',
  closed: 'bg-gray-100 text-gray-600 border-gray-200',
};

const PRIORITY_LABELS = {
  low: { label: 'Low', cls: 'text-gray-500' },
  medium: { label: 'Medium', cls: 'text-yellow-600' },
  high: { label: 'High', cls: 'text-orange-600' },
  urgent: { label: 'Urgent', cls: 'text-red-600 font-semibold' },
};

function formatDateTime(date) {
  return date
    ? new Date(date).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
}

function MessageBubble({ message, currentUserId }) {
  const isMine = String(message.sender?._id || message.sender) === String(currentUserId);
  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
          message.isInternal
            ? 'bg-amber-50 border border-amber-200 text-amber-900'
            : isMine
            ? 'bg-indigo-600 text-white'
            : 'bg-white border border-gray-100 text-gray-800'
        }`}
      >
        {!isMine && (
          <p className="text-xs font-semibold mb-1 opacity-70">
            {message.sender?.firstName || 'Support'}
            {message.isInternal && ' (internal)'}
          </p>
        )}
        <p className="leading-relaxed whitespace-pre-wrap">{message.content}</p>
        <p className={`text-xs mt-1 ${isMine ? 'text-indigo-200' : 'text-gray-400'}`}>
          {formatDateTime(message.sentAt)}
        </p>
      </div>
    </div>
  );
}

function SupportTicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const messagesEndRef = useRef(null);

  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      const response = await getSupportTicketById(id);
      setTicket(response.data?.ticket);
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 403) {
        toast.error('Ticket not found or access denied.');
        navigate('/support');
      } else {
        toast.error('Failed to load ticket');
      }
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [ticket?.messages?.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const content = messageText.trim();
    if (!content) return;

    setIsSending(true);
    try {
      await addSupportTicketMessage(id, content);
      setMessageText('');
      await fetchTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!ticket) return null;

  const isClosed = ['resolved', 'closed'].includes(ticket.status);
  const priority = PRIORITY_LABELS[ticket.priority] || { label: ticket.priority, cls: 'text-gray-500' };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            type="button"
            onClick={() => navigate('/support')}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Tickets
          </button>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{ticket.subject}</h1>
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                    STATUS_STYLES[ticket.status] || 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {ticket.status.replace('_', ' ')}
                </span>
                <span className={`text-xs ${priority.cls}`}>{priority.label} priority</span>
                <span className="text-xs text-gray-400">
                  #{ticket.ticketCode || ticket._id.slice(-6).toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat area */}
        <div className="lg:col-span-2 flex flex-col">
          <div className="bg-white rounded-xl shadow-sm flex flex-col" style={{ minHeight: '520px' }}>
            {/* Messages */}
            <div className="flex-1 p-4 space-y-3 overflow-y-auto" style={{ maxHeight: '440px' }}>
              {(ticket.messages || []).length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-8">No messages yet.</p>
              ) : (
                (ticket.messages || []).map((msg, idx) => (
                  <MessageBubble
                    key={msg._id || idx}
                    message={msg}
                    currentUserId={currentUser?._id}
                  />
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-gray-100 p-4">
              {isClosed ? (
                <p className="text-center text-sm text-gray-400">
                  This ticket is {ticket.status}. No further messages can be added.
                </p>
              ) : (
                <form onSubmit={handleSend} className="flex gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    disabled={isSending}
                  />
                  <button
                    type="submit"
                    disabled={isSending || !messageText.trim()}
                    className="bg-indigo-600 text-white rounded-lg px-4 py-2 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center gap-1.5"
                  >
                    {isSending ? (
                      <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <PaperAirplaneIcon className="w-4 h-4" />
                    )}
                    Send
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Ticket details sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Ticket Details</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Type</span>
                <span className="font-medium text-gray-800 capitalize">{ticket.type.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Priority</span>
                <span className={`font-medium ${priority.cls}`}>{priority.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className="font-medium text-gray-800 capitalize">{ticket.status.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Opened</span>
                <span className="font-medium text-gray-800 text-xs">{formatDateTime(ticket.createdAt)}</span>
              </div>
              {ticket.resolvedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Resolved</span>
                  <span className="font-medium text-gray-800 text-xs">{formatDateTime(ticket.resolvedAt)}</span>
                </div>
              )}
            </div>
          </div>

          {ticket.rental && (
            <div className="bg-white rounded-xl shadow-sm p-4">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Related Rental</h2>
              <Link
                to={`/rentals/${ticket.rental._id || ticket.rental}`}
                className="text-sm text-indigo-600 hover:underline"
              >
                #{ticket.rental.rentalCode || String(ticket.rental).slice(-6).toUpperCase()}
              </Link>
              {ticket.rental.status && (
                <p className="text-xs text-gray-400 mt-1 capitalize">Status: {ticket.rental.status.replace('_', ' ')}</p>
              )}
            </div>
          )}

          {ticket.assignedTo && (
            <div className="bg-white rounded-xl shadow-sm p-4">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Assigned To</h2>
              <p className="text-sm text-gray-700">
                {ticket.assignedTo.firstName} {ticket.assignedTo.lastName}
              </p>
            </div>
          )}

          {ticket.resolutionNotes && (
            <div className="bg-green-50 border border-green-100 rounded-xl p-4">
              <h2 className="text-sm font-semibold text-green-900 mb-2">Resolution Notes</h2>
              <p className="text-sm text-green-700 leading-relaxed">{ticket.resolutionNotes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SupportTicketDetailPage;
