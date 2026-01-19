import api from '../config/api';

// Create review
export const createReview = async (reviewData) => {
  try {
    const response = await api.post('/reviews', reviewData);
    return response.review;
  } catch (error) {
    throw new Error(error.message || 'Failed to create review');
  }
};

// Get product reviews
export const getProductReviews = async (productId, params = {}) => {
  try {
    const response = await api.get(`/reviews/products/${productId}`, { params });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch reviews');
  }
};

// Get single review
export const getReview = async (reviewId) => {
  try {
    const response = await api.get(`/reviews/${reviewId}`);
    return response.review;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch review');
  }
};

// Update review
export const updateReview = async (reviewId, reviewData) => {
  try {
    const response = await api.put(`/reviews/${reviewId}`, reviewData);
    return response.review;
  } catch (error) {
    throw new Error(error.message || 'Failed to update review');
  }
};

// Delete review
export const deleteReview = async (reviewId) => {
  try {
    await api.delete(`/reviews/${reviewId}`);
    return true;
  } catch (error) {
    throw new Error(error.message || 'Failed to delete review');
  }
};

// Mark review as helpful
export const markReviewHelpful = async (reviewId) => {
  try {
    const response = await api.post(`/reviews/${reviewId}/helpful`);
    return response.helpfulCount;
  } catch (error) {
    throw new Error(error.message || 'Failed to mark review as helpful');
  }
};

// Get seller product reviews
export const getSellerProductReviews = async () => {
  try {
    const response = await api.get('/reviews/sellers/products/reviews');
    return response.reviews;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch seller reviews');
  }
};

