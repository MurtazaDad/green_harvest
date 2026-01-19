import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import * as cartService from '../services/cartService';
import { useAuthContext } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuthContext();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch cart on mount and when user changes
  useEffect(() => {
    if (user && user.role === 'farmer') {
      fetchCart();
    } else {
      setCartItems([]);
    }
  }, [user]);

  const fetchCart = async () => {
    try {
      setLoading(true);
      const cart = await cartService.getCart();
      setCartItems(cart?.items || []);
    } catch (error) {
      console.error('Error fetching cart:', error);
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (product, quantity = 1) => {
    try {
      if (!user || user.role !== 'farmer') {
        throw new Error('Only farmers can add items to cart');
      }
      
      // Check if cart already has items
      if (cartItems.length > 0) {
        // Get seller ID from new product
        const newProductSellerId = product.sellerId?._id 
          || product.sellerId?.id 
          || product.sellerId 
          || product.seller?._id 
          || product.seller?.id;
        
        // Get seller ID from first existing cart item
        const existingSellerId = cartItems[0]?.sellerId?._id 
          || cartItems[0]?.sellerId?.id 
          || cartItems[0]?.sellerId
          || cartItems[0]?.productId?.sellerId?._id
          || cartItems[0]?.productId?.sellerId?.id
          || cartItems[0]?.productId?.sellerId;
        
        // Check if sellers match
        if (existingSellerId && newProductSellerId && existingSellerId !== newProductSellerId) {
          throw new Error('DIFFERENT_SELLER');
        }
      }
      
      const cart = await cartService.addToCart(product.id || product._id, quantity);
      setCartItems(cart?.items || []);
    } catch (error) {
      throw error;
    }
  };

  const removeFromCart = async (productId) => {
    try {
      await cartService.removeFromCart(productId);
      setCartItems(prev => prev.filter(item => 
        (item.productId?._id || item.productId?.id || item.productId) !== productId &&
        (item.id || item._id) !== productId
      ));
      // Refresh cart to get updated data
      await fetchCart();
    } catch (error) {
      throw error;
    }
  };

  const updateQuantity = async (productId, quantity) => {
    try {
      if (quantity <= 0) {
        await removeFromCart(productId);
        return;
      }
      const cart = await cartService.updateCartItem(productId, quantity);
      setCartItems(cart?.items || []);
    } catch (error) {
      throw error;
    }
  };

  const clearCart = async () => {
    try {
      await cartService.clearCart();
      setCartItems([]);
    } catch (error) {
      throw error;
    }
  };

  const totalItems = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const price = item.price || item.productId?.price || 0;
      const qty = item.quantity || 0;
      return sum + price * qty;
    }, 0);
  }, [cartItems]);

  const value = useMemo(
    () => ({
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      totalItems,
      totalPrice,
      loading,
      refreshCart: fetchCart,
    }),
    [cartItems, totalItems, totalPrice, loading]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
