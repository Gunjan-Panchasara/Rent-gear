import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeftIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getChatHistory, sendMessage, markMessagesRead } from '../../services/messageApiService';
import { getRentalById } from '../../services/rentalApiService';
import { useAuth } from '../../context/AuthContext';
import { getTimeAgo } from '../../utils/timeUtils';

const POLL_INTERVAL_MS = 5000;

function MessageBubble({ message, currentUserId }) {
  const isMine = String(message.sender?._id || message.sender) === String(currentUserId);
  const senderName = message.sender?.firstName || 'User';
  const initials = `${(message.sender?.firstName || '?')[0]}${(message.sender?.lastName || '')[0] || ''}`.toUpperCase();

  return (
    <div className={`flex gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
      <div
        className={`h-7 w-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${
          isMine ? 'bg-indigo-200 text-indigo-800' : 'bg-gray-200 text-gray-700'
        }`}
      >
        {initials}
      </div>
      <div className={`flex flex-col max-w-[70%] ${isMine ? 'items-end' : 'items-start'}`}>
        {!isMine && (
          <p className="text-xs text-gray-500 mb-1 ml-1">{senderName}</p>
        )}
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
            isMine ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-100 text-gray-800'
          }`}
        >
          <p className="leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <p className={`text-xs mt-1 ${isMine ? 'text-gray-400' : 'text-gray-400'} mx-1`}>
          {getTimeAgo(message.createdAt)}
          {isMine && message.isRead && (
            <span className="ml-1 text-indigo-400">✓✓</span>
          )}
        </p>
      </div>
    </div>
  );
}

function ChatPage() {
  const { rentalId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);

  const [rental, setRental] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const fetchMessages = useCallback(async (silent = false) => {
    try {
      const response = await getChatHistory(rentalId);
      const newMessages = response.data?.messages || [];
      setMessages(newMessages);
      if (!silent) scrollToBottom();
    } catch {
      if (!silent) toast.error('Failed to load messages');
    }
  }, [rentalId]);

  const fetchRental = useCallback(async () => {
    try {
      const response = await getRentalById(rentalId);
      setRental(response.data?.rental);
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) {
        toast.error('Rental not found or access denied.');
        navigate('/rentals');
      }
    }
  }, [rentalId, navigate]);

  // Initial load
  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchRental(), fetchMessages(false)]);
      setIsLoading(false);
      // Mark messages as read
      try { await markMessagesRead(rentalId); } catch { /* ignore */ }
    };
    init();
  }, [fetchRental, fetchMessages, rentalId]);

  // Poll for new messages, pausing when the tab is not visible
  useEffect(() => {
    const startPoll = () => {
      pollRef.current = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchMessages(true);
        }
      }, POLL_INTERVAL_MS);
    };

    startPoll();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchMessages(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(pollRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const content = inputText.trim();
    if (!content) return;

    setIsSending(true);
    const optimisticId = `opt-${Date.now()}`;
    const optimistic = {
      _id: optimisticId,
      content,
      createdAt: new Date().toISOString(),
      sender: { _id: currentUser?._id, firstName: currentUser?.firstName, lastName: currentUser?.lastName },
      isRead: false,
      _optimistic: true,
    };
    setMessages((prev) => [...prev, optimistic]);
    setInputText('');
    scrollToBottom();

    try {
      await sendMessage(rentalId, content);
      // Refresh to get server-side message with proper ID
      await fetchMessages(true);
    } catch (err) {
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m._id !== optimisticId));
      setInputText(content);
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  const item = rental?.item || {};
  const isOwner = rental && currentUser && String(rental.owner?._id) === String(currentUser._id);
  const counterparty = isOwner ? rental?.renter : rental?.owner;
  const counterpartyName = counterparty
    ? `${counterparty.firstName || ''} ${counterparty.lastName || ''}`.trim()
    : 'Other Party';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 flex-shrink-0">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            type="button"
            onClick={() => navigate(`/rentals/${rentalId}`)}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Rental
          </button>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm flex-shrink-0">
              {counterpartyName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900">Chat with {counterpartyName}</h1>
              {item.title && (
                <Link
                  to={`/rentals/${rentalId}`}
                  className="text-xs text-indigo-500 hover:underline"
                >
                  Rental: {item.title} #{rental?.rentalCode}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chat body */}
      <div className="flex-1 overflow-hidden">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4 h-full flex flex-col" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          <div className="flex-1 overflow-y-auto space-y-3 pb-4 pr-1">
            {messages.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-4xl mb-3">💬</p>
                <p className="text-gray-500 text-sm">
                  No messages yet. Start the conversation with {counterpartyName}!
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  currentUserId={currentUser?._id}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-3 flex-shrink-0">
            <form onSubmit={handleSend} className="flex gap-2 items-end">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Message ${counterpartyName}…`}
                aria-label="Chat message input"
                rows={1}
                className="flex-1 resize-none text-sm text-gray-800 focus:outline-none bg-transparent leading-relaxed"
                style={{ maxHeight: '96px', overflowY: 'auto' }}
                disabled={isSending}
              />
              <button
                type="submit"
                disabled={isSending || !inputText.trim()}
                className="bg-indigo-600 text-white rounded-xl p-2.5 hover:bg-indigo-700 disabled:opacity-40 transition-colors flex-shrink-0"
                aria-label="Send message"
              >
                {isSending ? (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin block" />
                ) : (
                  <PaperAirplaneIcon className="w-4 h-4" />
                )}
              </button>
            </form>
            <p className="text-xs text-gray-400 mt-1">Press Enter to send, Shift+Enter for new line</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChatPage;
