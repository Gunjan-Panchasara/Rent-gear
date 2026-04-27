import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getCart, addToCart as apiAddToCart, removeCartItem as apiRemoveCartItem, clearCart as apiClearCart } from '../services/cartApiService';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [cartSubtotal, setCartSubtotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  // Conflict state: set when backend returns OWNER_CONFLICT
  const [ownerConflict, setOwnerConflict] = useState(null); // { pendingPayload }

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCartItems([]);
      setCartSubtotal(0);
      return;
    }
    setIsLoading(true);
    try {
      const data = await getCart();
      setCartItems(data.data?.cartItems || []);
      setCartSubtotal(data.data?.subtotal || 0);
    } catch {
      // Silently fail – cart will just be empty
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  /**
   * Add an item or bundle to cart.
   * If there's an owner conflict the backend returns 409 with code OWNER_CONFLICT.
   * We surface that to the caller so the UI can show the conflict modal.
   *
   * Returns { success, conflict, error }
   */
  const addToCart = useCallback(async (payload) => {
    try {
      await apiAddToCart(payload);
      await fetchCart();
      return { success: true };
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'OWNER_CONFLICT') {
        return { success: false, conflict: true, pendingPayload: payload };
      }
      return { success: false, error: data?.message || 'Failed to add to cart' };
    }
  }, [fetchCart]);

  /**
   * Force-add: clear existing cart and add the new item.
   */
  const forceAddToCart = useCallback(async (payload) => {
    try {
      await apiAddToCart({ ...payload, force: true });
      await fetchCart();
      setOwnerConflict(null);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || 'Failed to add to cart' };
    }
  }, [fetchCart]);

  const removeFromCart = useCallback(async (cartItemId) => {
    try {
      await apiRemoveCartItem(cartItemId);
      setCartItems((prev) => prev.filter((ci) => ci._id !== cartItemId));
      // Refresh to get updated subtotal
      await fetchCart();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || 'Failed to remove item' };
    }
  }, [fetchCart]);

  const clearCartState = useCallback(async () => {
    try {
      await apiClearCart();
      setCartItems([]);
      setCartSubtotal(0);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || 'Failed to clear cart' };
    }
  }, []);

  const cartCount = cartItems.length;

  const value = {
    cartItems,
    cartSubtotal,
    cartCount,
    isLoading,
    ownerConflict,
    setOwnerConflict,
    fetchCart,
    addToCart,
    forceAddToCart,
    removeFromCart,
    clearCart: clearCartState,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;
