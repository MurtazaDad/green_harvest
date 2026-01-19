import api from '../config/api';

// Get cart
export const getCart = async () => {
  try {
    const response = await api.get('/cart');
    return response.cart;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch cart');
  }
};

// Add item to cart
export const addToCart = async (productId, quantity) => {
  try {
    const response = await api.post('/cart/items', { productId, quantity });
    return response.cart;
  } catch (error) {
    throw new Error(error.message || 'Failed to add item to cart');
  }
};

// Update item quantity
export const updateCartItem = async (productId, quantity) => {
  try {
    const response = await api.put(`/cart/items/${productId}`, { quantity });
    return response.cart;
  } catch (error) {
    throw new Error(error.message || 'Failed to update cart item');
  }
};

// Remove item from cart
export const removeFromCart = async (productId) => {
  try {
    const response = await api.delete(`/cart/items/${productId}`);
    return response.cart;
  } catch (error) {
    throw new Error(error.message || 'Failed to remove item from cart');
  }
};

// Clear cart
export const clearCart = async () => {
  try {
    await api.delete('/cart');
    return true;
  } catch (error) {
    throw new Error(error.message || 'Failed to clear cart');
  }
};

