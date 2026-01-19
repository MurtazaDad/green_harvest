import api from '../config/api';

// Submit complaint
export const submitComplaint = async (orderId, complaintData) => {
  try {
    const response = await api.post(`/orders/${orderId}/complaint`, complaintData);
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to submit complaint');
  }
};

// Resolve complaint (Seller only)
export const resolveComplaint = async (orderId, resolution) => {
  try {
    const response = await api.put(`/orders/${orderId}/complaint/resolve`, { resolution });
    return response.order;
  } catch (error) {
    throw new Error(error.message || 'Failed to resolve complaint');
  }
};

// Get seller complaints
export const getSellerComplaints = async (params = {}) => {
  try {
    const response = await api.get('/sellers/complaints', { params });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch complaints');
  }
};

