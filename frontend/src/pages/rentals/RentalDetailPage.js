import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CalendarIcon,
  MapPinIcon,
  ShieldCheckIcon,
  ArrowLeftIcon,
  CheckIcon,
  XMarkIcon,
  BanknotesIcon,
  ChatBubbleLeftRightIcon,
  TicketIcon,
  StarIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getRentalById, ownerAcceptRental, ownerRejectRental, cancelRental, markItemReturned } from '../../services/rentalApiService';
import { createPaymentOrder, verifyPayment, confirmPayment, releaseEscrow, refundPayment } from '../../services/paymentApiService';
import { createReview, getReviewsByRental } from '../../services/reviewApiService';
import { useAuth } from '../../context/AuthContext';

const STATUS_LABELS = {
  requested: 'Awaiting Owner Response',
  owner_accepted: 'Accepted – Proceed to Payment',
  owner_rejected: 'Request Rejected',
  awaiting_pickup: 'Awaiting Pickup',
  cancelled: 'Cancelled',
  cancelled_after_payment: 'Cancelled & Refunded',
  item_picked_up: 'Item Picked Up – In 15-min Window',
  rental_active: 'Rental Active',
  item_returned: 'Item Returned – Awaiting Escrow Release',
  payment_released: 'Completed',
  disputed: 'Under Dispute',
};

const STATUS_COLORS = {
  requested: 'bg-yellow-50 text-yellow-800',
  owner_accepted: 'bg-blue-50 text-blue-800',
  owner_rejected: 'bg-red-50 text-red-800',
  rental_active: 'bg-green-50 text-green-800',
  item_returned: 'bg-teal-50 text-teal-800',
  payment_released: 'bg-emerald-50 text-emerald-800',
  cancelled: 'bg-gray-100 text-gray-700',
  cancelled_after_payment: 'bg-red-50 text-red-700',
  item_picked_up: 'bg-purple-50 text-purple-800',
  disputed: 'bg-orange-50 text-orange-800',
};

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-2 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

function RentalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [rental, setRental] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [reviews, setReviews] = useState([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewType, setReviewType] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  const fetchRental = useCallback(async () => {
    try {
      const response = await getRentalById(id);
      setRental(response.data?.rental);
    } catch {
      toast.error('Failed to load rental details');
      navigate('/rentals');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  const fetchReviews = useCallback(async () => {
    try {
      const response = await getReviewsByRental(id);
      setReviews(response.data?.reviews || []);
    } catch {
      // Non-critical
    }
  }, [id]);

  const isOwner = currentUser && rental && String(rental.owner?._id) === String(currentUser._id);
  const isRenter = currentUser && rental && String(rental.renter?._id) === String(currentUser._id);

  useEffect(() => {
    fetchRental();
  }, [fetchRental]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    if (isRenter && rental?.status === 'owner_accepted') {
      loadRazorpayScript();
    }
  }, [isRenter, rental?.status]);

  // ── Owner: Accept ──────────────────────────────────────────────────────────
  const handleAccept = async () => {
    setActionLoading('accept');
    try {
      await ownerAcceptRental(rental._id);
      toast.success('Rental request accepted!');
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept rental');
    } finally {
      setActionLoading('');
    }
  };

  // ── Owner: Reject ──────────────────────────────────────────────────────────
  const handleReject = async () => {
    setActionLoading('reject');
    try {
      await ownerRejectRental(rental._id, rejectReason);
      toast.success('Rental request rejected.');
      setShowRejectModal(false);
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject rental');
    } finally {
      setActionLoading('');
    }
  };

  // ── Renter / Owner: Cancel ─────────────────────────────────────────────────
  const handleCancel = async () => {
    setActionLoading('cancel');
    try {
      await cancelRental(rental._id, cancelReason);
      toast.success('Rental cancelled successfully.');
      setShowCancelModal(false);
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel rental');
    } finally {
      setActionLoading('');
    }
  };

  // ── Renter: Pay via Razorpay ───────────────────────────────────────────────
  const handlePay = async () => {
    setActionLoading('pay');
    try {
      const orderRes = await createPaymentOrder(rental._id);
      const { orderId, amount, razorpayKeyId } = orderRes.data;

      const options = {
        key: razorpayKeyId,
        amount,
        currency: 'INR',
        name: 'RentGear',
        description: `Rental: ${rental.item?.title}`,
        order_id: orderId,
        handler: async (response) => {
          try {
            await verifyPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              rentalId: rental._id,
            });
            toast.success('Payment successful! 15-minute confirmation window is now open.');
            fetchRental();
          } catch {
            toast.error('Payment verification failed. Please contact support.');
          }
        },
        prefill: {
          name: `${currentUser?.firstName} ${currentUser?.lastName}`,
          email: currentUser?.email,
        },
        theme: { color: '#6366f1' },
      };

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded || !window.Razorpay) {
        toast.error('Razorpay SDK not loaded. Please check your internet connection and refresh.');
        setActionLoading('');
        return;
      }

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to initiate payment');
    } finally {
      setActionLoading('');
    }
  };

  // ── Owner: Confirm Payment / Close Window ─────────────────────────────────
  const handleConfirmPayment = async () => {
    setActionLoading('confirm');
    try {
      await confirmPayment(rental._id);
      toast.success('Payment confirmed. Rental is now active!');
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm payment');
    } finally {
      setActionLoading('');
    }
  };

  // ── Owner: Release Escrow ─────────────────────────────────────────────────
  const handleReleaseEscrow = async () => {
    setActionLoading('release');
    try {
      await releaseEscrow(rental._id);
      toast.success('Escrow released. Funds distributed!');
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to release escrow');
    } finally {
      setActionLoading('');
    }
  };

  // ── Renter: Cancel within 15-min window ──────────────────────────────────
  const handleRefund = async () => {
    setActionLoading('refund');
    try {
      await refundPayment(rental._id, 'Cancelled within 15-minute window');
      toast.success('Rental cancelled and full refund initiated.');
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process refund');
    } finally {
      setActionLoading('');
    }
  };

  // ── Owner: Mark Item Returned ─────────────────────────────────────────────
  const handleMarkReturned = async () => {
    setActionLoading('return');
    try {
      await markItemReturned(rental._id, { conditionReported: 'same' });
      toast.success('Item marked as returned!');
      fetchRental();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark item returned');
    } finally {
      setActionLoading('');
    }
  };

  // ── Submit Review ─────────────────────────────────────────────────────────
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewType) {
      toast.error('Please select what you are reviewing');
      return;
    }
    setReviewLoading(true);
    try {
      await createReview({
        rentalId: rental._id,
        reviewType,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      toast.success('Review submitted!');
      setReviewComment('');
      setReviewRating(5);
      setReviewType('');
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!rental) return null;

  const item = rental.item || {};
  const renter = rental.renter || {};
  const owner = rental.owner || {};
  const mainImage = item.images?.find((img) => img.isMain)?.url || item.images?.[0]?.url;

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  const isWindowOpen =
    rental.status === 'item_picked_up' &&
    !rental.windowClosed &&
    rental.cancellationWindowExpiresAt &&
    new Date() < new Date(rental.cancellationWindowExpiresAt);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            type="button"
            onClick={() => navigate('/rentals')}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Rentals
          </button>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Rental #{rental.rentalCode}</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Created {formatDate(rental.createdAt)}
              </p>
            </div>
            <span className={`text-sm font-semibold px-3 py-1.5 rounded-full ${STATUS_COLORS[rental.status] || 'bg-gray-100 text-gray-700'}`}>
              {STATUS_LABELS[rental.status] || rental.status}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Item card */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Item Details</h2>
            <div className="flex gap-4">
              <div className="w-24 h-24 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                {mainImage ? (
                  <img src={mainImage} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <Link to={`/items/${item._id}`} className="text-base font-bold text-gray-900 hover:text-indigo-600 transition-colors">
                  {item.title}
                </Link>
                <p className="text-sm text-gray-500 mt-1">₹{item.pricePerDay}/day</p>
                {item.location?.city && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                    <MapPinIcon className="w-3 h-3" /> {item.location.city}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Rental timeline */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Rental Period</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Start Date</p>
                <p className="text-sm font-semibold text-gray-900 flex items-center gap-1 mt-1">
                  <CalendarIcon className="w-4 h-4 text-gray-400" />
                  {formatDate(rental.startDate)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">End Date</p>
                <p className="text-sm font-semibold text-gray-900 flex items-center gap-1 mt-1">
                  <CalendarIcon className="w-4 h-4 text-gray-400" />
                  {formatDate(rental.endDate)}
                </p>
              </div>
            </div>
            <div className="mt-3 text-sm text-gray-600">
              Total duration: <span className="font-semibold">{rental.totalDays} day{rental.totalDays !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Parties */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Parties Involved</h2>
            <div className="grid grid-cols-2 gap-4">
              {[{ label: 'Owner', person: owner }, { label: 'Renter', person: renter }].map(({ label, person }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm flex-shrink-0">
                    {person.profilePicture ? (
                      <img src={person.profilePicture} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      `${(person.firstName || '')[0]}${(person.lastName || '')[0]}`
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">{label}</p>
                    <p className="text-sm font-semibold text-gray-900">{person.firstName} {person.lastName}</p>
                    {person.trustScore !== undefined && (
                      <p className="text-xs text-gray-400">Trust: {person.trustScore}/100</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Owner actions */}
          {isOwner && rental.status === 'requested' && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
              <h2 className="font-semibold text-blue-900 mb-3">Action Required</h2>
              <p className="text-sm text-blue-700 mb-4">
                A renter has requested to rent your item. Please accept or decline.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={actionLoading === 'accept'}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  {actionLoading === 'accept' ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <CheckIcon className="w-4 h-4" />
                  )}
                  Accept Request
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectModal(true)}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-red-700 transition-colors"
                >
                  <XMarkIcon className="w-4 h-4" />
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* Renter: Pay now */}
          {isRenter && rental.status === 'owner_accepted' && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5">
              <h2 className="font-semibold text-indigo-900 mb-2 flex items-center gap-2">
                <ShieldCheckIcon className="w-5 h-5" /> Secure Escrow Payment
              </h2>
              <p className="text-sm text-indigo-700 mb-4">
                The owner has accepted your request. Pay securely via escrow to confirm your rental.
                Your money is held safely until you confirm receipt of the item.
              </p>
              <button
                type="button"
                onClick={handlePay}
                disabled={actionLoading === 'pay'}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white rounded-lg py-3 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'pay' ? (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <BanknotesIcon className="w-4 h-4" />
                )}
                Pay ₹{rental.totalAmountCharged?.toLocaleString('en-IN')} via Razorpay
              </button>
            </div>
          )}

          {/* 15-min window: renter can cancel & get refund */}
          {isRenter && isWindowOpen && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
              <h2 className="font-semibold text-yellow-900 mb-2">15-Minute Cancellation Window</h2>
              <p className="text-sm text-yellow-700 mb-4">
                You can still cancel and get a full refund within the 15-minute window.
              </p>
              <button
                type="button"
                onClick={handleRefund}
                disabled={actionLoading === 'refund'}
                className="flex items-center gap-2 bg-yellow-600 text-white rounded-lg py-2.5 px-4 text-sm font-semibold hover:bg-yellow-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'refund' && (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                Cancel & Get Full Refund
              </button>
            </div>
          )}

          {/* Owner: Confirm payment to start rental */}
          {isOwner && rental.status === 'item_picked_up' && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
              <h2 className="font-semibold text-purple-900 mb-2">Confirm Item Pickup</h2>
              <p className="text-sm text-purple-700 mb-4">
                The renter has paid. Confirm that the item has been handed over to start the rental officially.
              </p>
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={actionLoading === 'confirm'}
                className="flex items-center gap-2 bg-purple-600 text-white rounded-lg py-2.5 px-4 text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'confirm' && (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                Confirm Pickup & Start Rental
              </button>
            </div>
          )}

          {/* Owner: Mark item returned */}
          {isOwner && rental.status === 'rental_active' && (
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-5">
              <h2 className="font-semibold text-teal-900 mb-2">Item Return</h2>
              <p className="text-sm text-teal-700 mb-4">
                Once the renter returns the item, mark it as returned here to begin escrow release.
              </p>
              <button
                type="button"
                onClick={handleMarkReturned}
                disabled={actionLoading === 'return'}
                className="flex items-center gap-2 bg-teal-600 text-white rounded-lg py-2.5 px-4 text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'return' && (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                Mark Item as Returned
              </button>
            </div>
          )}

          {/* Owner: Release escrow */}
          {isOwner && rental.status === 'item_returned' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <h2 className="font-semibold text-emerald-900 mb-2">Release Escrow</h2>
              <p className="text-sm text-emerald-700 mb-4">
                Item has been returned. Release the escrow to distribute funds to all parties.
              </p>
              <button
                type="button"
                onClick={handleReleaseEscrow}
                disabled={actionLoading === 'release'}
                className="flex items-center gap-2 bg-emerald-600 text-white rounded-lg py-2.5 px-4 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'release' && (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                Release Escrow & Close Rental
              </button>
            </div>
          )}

          {/* Cancel button for cancellable statuses */}
          {(isRenter || isOwner) &&
            ['requested', 'owner_accepted', 'awaiting_pickup'].includes(rental.status) && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="text-sm text-red-600 hover:text-red-800 hover:underline"
                >
                  Cancel this rental
                </button>
              </div>
            )}

          {/* Chat & Support quick-links */}
          {(isOwner || isRenter) && (
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/rentals/${rental._id}/chat`}
                className="flex items-center gap-2 text-sm text-indigo-600 border border-indigo-200 px-4 py-2 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                <ChatBubbleLeftRightIcon className="w-4 h-4" />
                Chat
              </Link>
              <Link
                to="/support"
                state={{ rentalId: rental._id }}
                className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <TicketIcon className="w-4 h-4" />
                Support Ticket
              </Link>
            </div>
          )}

          {/* Reviews section */}
          {['item_returned', 'payment_released'].includes(rental.status) && (isOwner || isRenter) && (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <StarIcon className="w-5 h-5 text-yellow-400" />
                Reviews
              </h2>

              {/* Existing reviews */}
              {reviews.length > 0 && (
                <div className="space-y-3 mb-5">
                  {reviews.map((review) => (
                    <div key={review._id} className="border border-gray-100 rounded-lg p-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-xs font-semibold text-gray-700">
                          {review.reviewer?.firstName} {review.reviewer?.lastName}
                        </p>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <StarSolidIcon
                              key={star}
                              className={`w-3.5 h-3.5 ${star <= review.rating ? 'text-yellow-400' : 'text-gray-200'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5 capitalize">
                        {review.reviewType.replace(/_/g, ' ')}
                      </p>
                      {review.comment && (
                        <p className="text-sm text-gray-600 mt-1 leading-relaxed">{review.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Submit review form */}
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Reviewing *</label>
                  <select
                    value={reviewType}
                    onChange={(e) => setReviewType(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    required
                  >
                    <option value="">Select review type...</option>
                    {isOwner && (
                      <option value="owner_review_of_renter">Renter (as Owner)</option>
                    )}
                    {isRenter && (
                      <>
                        <option value="renter_review_of_owner">Owner (as Renter)</option>
                        <option value="renter_review_of_item">The Item</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rating *</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="focus:outline-none"
                      >
                        <StarSolidIcon
                          className={`w-6 h-6 transition-colors ${star <= reviewRating ? 'text-yellow-400' : 'text-gray-200'}`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Comment (optional)</label>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Share your experience..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={reviewLoading || !reviewType}
                  className="w-full flex items-center justify-center gap-2 bg-yellow-500 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-yellow-600 disabled:opacity-50 transition-colors"
                >
                  {reviewLoading ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <StarIcon className="w-4 h-4" />
                  )}
                  Submit Review
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right column: Price breakdown */}
        <div className="space-y-5">
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Price Breakdown</h2>
            <div className="space-y-1">
              <InfoRow label="Rental Amount" value={`₹${rental.totalRentalAmount?.toLocaleString('en-IN')}`} />
              <InfoRow label="Security Deposit" value={`₹${rental.depositAmount?.toLocaleString('en-IN') || 0}`} />
              <InfoRow label="Platform Fee (10%)" value={`₹${rental.platformFeeAmount?.toLocaleString('en-IN')}`} />
              {rental.hasInsurance && (
                <InfoRow label="Insurance Fee (15%)" value={`₹${rental.insuranceAmount?.toLocaleString('en-IN')}`} />
              )}
              <InfoRow label="GST (18% on fees)" value={`₹${rental.gstAmount?.toLocaleString('en-IN')}`} />
              <div className="pt-2 border-t border-gray-200 mt-2">
                <div className="flex justify-between">
                  <span className="text-sm font-bold text-gray-900">Total</span>
                  <span className="text-sm font-bold text-indigo-600">₹{rental.totalAmountCharged?.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          {rental.pickupLocation && (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 mb-3">Pickup Location</h2>
              <p className="text-sm text-gray-600 flex items-start gap-1">
                <MapPinIcon className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                {[rental.pickupLocation.address, rental.pickupLocation.city, rental.pickupLocation.state]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
          )}

          {rental.renterNotes && (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 mb-2">Renter Notes</h2>
              <p className="text-sm text-gray-600">{rental.renterNotes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Decline Rental Request</h3>
            <p className="text-sm text-gray-500 mb-4">Optionally provide a reason for declining.</p>
            <textarea
              className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
              rows={3}
              placeholder="Reason (optional)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="flex gap-3 mt-4">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="flex-1 border border-gray-200 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={actionLoading === 'reject'}
                className="flex-1 bg-red-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'reject' ? 'Declining...' : 'Decline Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Cancel Rental</h3>
            <p className="text-sm text-gray-500 mb-4">
              Are you sure you want to cancel? Please provide a reason.
            </p>
            <textarea
              className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none"
              rows={3}
              placeholder="Reason for cancellation"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-3 mt-4">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="flex-1 border border-gray-200 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={actionLoading === 'cancel'}
                className="flex-1 bg-orange-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading === 'cancel' ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RentalDetailPage;
