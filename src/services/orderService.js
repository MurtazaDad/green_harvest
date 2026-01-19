import api from '../config/api';

// Create order
export const createOrder = async (orderData) => {
  try {
    const response = await api.post('/orders', orderData);
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to create order');
  }
};

// Get all orders
export const getOrders = async (params = {}) => {
  try {
    const response = await api.get('/orders', { params });
    return response.orders;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch orders');
  }
};

// Get single order
export const getOrder = async (orderId) => {
  try {
    const response = await api.get(`/orders/${orderId}`);
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch order');
  }
};

// Update order status (Seller only)
export const updateOrderStatus = async (orderId, status, notes) => {
  try {
    const response = await api.put(`/orders/${orderId}/status`, { status, notes });
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to update order status');
  }
};

// Cancel order
export const cancelOrder = async (orderId, reason) => {
  try {
    const response = await api.post(`/orders/${orderId}/cancel`, { reason });
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to cancel order');
  }
};

