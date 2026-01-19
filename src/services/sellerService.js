import api from '../config/api';

// Get seller dashboard stats
export const getDashboardStats = async () => {
  try {
    const response = await api.get('/sellers/dashboard');
    return response.stats;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch dashboard stats');
  }
};

// Get seller return requests
export const getSellerReturns = async (params = {}) => {
  try {
    const response = await api.get('/sellers/returns', { params });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch return requests');
  }
};

