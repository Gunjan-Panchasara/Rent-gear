import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

/**
 * Reusable hook for the add-to-cart flow including:
 * - AddToCartModal state
 * - OwnerConflictModal state
 * - calling addToCart / forceAddToCart from CartContext
 */
function useAddToCart() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, forceAddToCart } = useCart();

  const [showAddModal, setShowAddModal] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [conflictPayload, setConflictPayload] = useState(null);
  const [forcingCart, setForcingCart] = useState(false);

  const openAddModal = () => {
    if (!isAuthenticated) {
      toast.error('Please log in to add to cart');
      navigate('/auth/login');
      return;
    }
    setShowAddModal(true);
  };

  const handleAddConfirm = async ({ startDate, endDate, hasInsurance }, { itemId, bundleId } = {}) => {
    setAddingToCart(true);
    const payload = { startDate, endDate, hasInsurance };
    if (itemId) payload.itemId = itemId;
    if (bundleId) payload.bundleId = bundleId;

    const result = await addToCart(payload);
    setAddingToCart(false);

    if (result.success) {
      setShowAddModal(false);
      toast.success('Added to cart!');
    } else if (result.conflict) {
      setShowAddModal(false);
      setConflictPayload(payload);
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  };

  const handleForceAdd = async () => {
    if (!conflictPayload) return;
    setForcingCart(true);
    const result = await forceAddToCart(conflictPayload);
    setForcingCart(false);
    if (result.success) {
      setConflictPayload(null);
      toast.success('Cart cleared and item added!');
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  };

  const handleConflictCancel = () => setConflictPayload(null);

  return {
    showAddModal,
    setShowAddModal,
    addingToCart,
    conflictPayload,
    forcingCart,
    openAddModal,
    handleAddConfirm,
    handleForceAdd,
    handleConflictCancel,
  };
}

export default useAddToCart;
