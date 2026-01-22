import api from '../config/api';

// Get all products
export const getProducts = async (params = {}) => {
  try {
    const response = await api.get('/products', { params });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch products');
  }
};

// Get single product
export const getProduct = async (productId) => {
  try {
    const response = await api.get(`/products/${productId}`);
    return response.product;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch product');
  }
};

// Create product (Seller only)
export const createProduct = async (productData) => {
  try {
    const response = await api.post('/products', productData);
    return response.product;
  } catch (error) {
    throw new Error(error.message || 'Failed to create product');
  }
};

// Update product (Seller only)
export const updateProduct = async (productId, productData) => {
  try {
    console.log('📤 Sending update request:', {
      productId,
      productData,
      endpoint: `/products/${productId}`,
    });
    
    const response = await api.put(`/products/${productId}`, productData);
    
    console.log('📥 Update response received:', response);
    
    // Handle different response formats
    if (response.product) {
      return response.product;
    } else if (response.data && response.data.product) {
      return response.data.product;
    } else if (Array.isArray(response) || (typeof response === 'object' && response._id)) {
      return response; // Response is the product itself
    } else {
      console.warn('⚠️ Unexpected response format:', response);
      return response;
    }
  } catch (error) {
    console.error('❌ Update product error:', {
      message: error.message,
      status: error.status,
      data: error.data,
      response: error.response,
    });
    
    const errorMessage = error.message || 
                        error.data?.error || 
                        error.data?.message || 
                        error.response?.data?.error ||
                        error.response?.data?.message ||
                        'Failed to update product';
    
    throw new Error(errorMessage);
  }
};

// Delete product (Seller only)
export const deleteProduct = async (productId) => {
  try {
    console.log('Calling delete API for product:', productId);
    const response = await api.delete(`/products/${productId}`);
    console.log('Delete API response:', response);
    return response;
  } catch (error) {
    console.error('Delete API error:', error);
    throw new Error(error.message || 'Failed to delete product');
  }
};

// Get seller products
export const getSellerProducts = async (sellerId, filter = 'All') => {
  try {
    const response = await api.get(`/products/sellers/${sellerId}/products`, {
      params: { filter }
    });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch seller products');
  }
};

// Upload product image
export const uploadProductImage = async (formData) => {
  try {
    const { API_BASE_URL } = require('../config/api');
    const baseUrl = API_BASE_URL.replace(/\/api\/?$/, '');
    const token = await (async () => {
      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        return await AsyncStorage.getItem('authToken');
      } catch (e) {
        return null;
      }
    })();

    const res = await fetch(`${API_BASE_URL}/products/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message =
        data?.error ||
        data?.message ||
        `Request failed with status ${res.status}`;
      throw new Error(message);
    }

    const rawUrl = data.imageUrl || data.url || data.path;
    if (!rawUrl) return rawUrl;
    if (rawUrl.startsWith('http')) return rawUrl;
    if (rawUrl.startsWith('/uploads')) return `${baseUrl}${rawUrl}`;
    return rawUrl;
  } catch (error) {
    throw new Error(error.message || 'Failed to upload product image');
  }
};

