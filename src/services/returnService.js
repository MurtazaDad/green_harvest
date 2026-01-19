import api from '../config/api';

// Request return
export const requestReturn = async (orderId, returnData) => {
  try {
    const response = await api.post(`/orders/${orderId}/return`, returnData);
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to request return');
  }
};

// Approve return (Seller only)
export const approveReturn = async (orderId, approvalData) => {
  try {
    const response = await api.put(`/orders/${orderId}/return/approve`, approvalData);
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to approve return');
  }
};

// Reject return (Seller only)
export const rejectReturn = async (orderId, rejectionReason) => {
  try {
    const response = await api.put(`/orders/${orderId}/return/reject`, { rejectionReason });
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to reject return');
  }
};

// Mark return as picked up (Seller only)
export const markReturnPickedUp = async (orderId) => {
  try {
    const response = await api.put(`/orders/${orderId}/return/picked-up`);
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to mark return as picked up');
  }
};

