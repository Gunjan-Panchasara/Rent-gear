import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BellIcon, CheckIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/notificationApiService';

const TYPE_ICONS = {
  rental_request: '📋',
  rental_accepted: '✅',
  rental_rejected: '❌',
  payment_received: '💰',
  payment_released: '🏦',
  item_returned: '📦',
  review_received: '⭐',
  message_received: '💬',
  system: '🔔',
};

function NotificationItem({ notification, onMarkRead }) {
  const icon = TYPE_ICONS[notification.type] || '🔔';
  const timeAgo = notification.createdAt
    ? getTimeAgo(new Date(notification.createdAt))
    : '';

  return (
    <div
      className={`flex gap-4 p-4 rounded-xl border transition-colors ${
        notification.isRead
          ? 'bg-white border-gray-100'
          : 'bg-indigo-50 border-indigo-100'
      }`}
    >
      <div className="text-2xl flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm ${notification.isRead ? 'text-gray-700' : 'font-semibold text-gray-900'}`}>
          {notification.title}
        </p>
        {notification.body && (
          <p className="text-xs text-gray-600 mt-0.5">{notification.body}</p>
        )}
        {(notification.relatedRental || notification.relatedItem) && (
          <div className="flex gap-3 mt-1">
            {notification.relatedRental && (
              <Link
                to={`/rentals/${notification.relatedRental}`}
                className="text-xs text-indigo-600 hover:underline"
              >
                View Rental
              </Link>
            )}
            {notification.relatedItem && (
              <Link
                to={`/items/${notification.relatedItem}`}
                className="text-xs text-indigo-600 hover:underline"
              >
                View Item
              </Link>
            )}
          </div>
        )}
        <p className="text-xs text-gray-400 mt-1">{timeAgo}</p>
      </div>
      {!notification.isRead && (
        <button
          type="button"
          onClick={() => onMarkRead(notification._id)}
          className="flex-shrink-0 text-indigo-600 hover:text-indigo-800 p-1"
          title="Mark as read"
        >
          <CheckIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

function getTimeAgo(date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const filters = { page, limit: 20 };
      if (unreadOnly) filters.unreadOnly = 'true';
      const response = await getNotifications(filters);
      setNotifications(response.data?.notifications || []);
      setUnreadCount(response.data?.unreadCount || 0);
      setPagination(response.data?.pagination || null);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (notificationId) => {
    try {
      await markNotificationRead(notificationId);
      if (unreadOnly) {
        setNotifications((prev) => prev.filter((n) => n._id !== notificationId));
      } else {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
        );
      }
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      toast.success('All notifications marked as read');
      if (unreadOnly) {
        await fetchNotifications();
      } else {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BellIcon className="w-6 h-6 text-gray-700" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
                {unreadCount > 0 && (
                  <p className="text-sm text-gray-500">{unreadCount} unread</p>
                )}
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Filter */}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 mb-6 w-fit">
          {[
            { label: 'All', value: false },
            { label: 'Unread', value: true },
          ].map(({ label, value }) => (
            <button
              key={label}
              type="button"
              onClick={() => { setUnreadOnly(value); setPage(1); }}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                unreadOnly === value
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🔔</p>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No notifications</h3>
            <p className="text-gray-500 text-sm">
              {unreadOnly ? 'You have no unread notifications.' : 'You have no notifications yet.'}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification._id}
                  notification={notification}
                  onMarkRead={handleMarkRead}
                />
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

export default NotificationsPage;
