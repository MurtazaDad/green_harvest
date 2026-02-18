import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, DeviceEventEmitter } from 'react-native';

// Get the correct API URL based on platform
const getApiBaseUrl = () => {
  if (__DEV__) {
    // Development mode
    if (Platform.OS === 'android') {
      // Android emulator uses 10.0.2.2 to access host machine's localhost
      // For physical device, replace with your computer's IP address (e.g., 'http://192.168.1.100:5000/api')
      return 'http://10.138.136.13:5000/api';
    } else if (Platform.OS === 'ios') {
      // iOS simulator can use localhost
      return 'http://10.138.136.13:5000/api';
    }
    // Default fallback
    return 'http://10.138.136.13:5000/api';
  } else {
    // Production mode
    return 'http://10.138.136.13:5000/api';
  }
};

// API Base URL
const API_BASE_URL = getApiBaseUrl();

// Log the API URL in development mode
if (__DEV__) {
  console.log('🌐 API Base URL:', API_BASE_URL);
  console.log('📱 Platform:', Platform.OS);
}

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      const looksLikeFormData =
        config.data &&
        typeof config.data === 'object' &&
        typeof config.data.append === 'function';
      if (looksLikeFormData) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      }
    } catch (error) {
      console.error('Error getting token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error) => {
    if (error.response) {
      // Server responded with error
      if (error.response.status === 401) {
        const errorMessage = error.response.data?.error || error.response.data?.message || '';
        const isBlocked = errorMessage.toLowerCase().includes('blocked') || 
                         errorMessage.toLowerCase().includes('inactive');
        
        // Unauthorized - clear token and redirect to login
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('refreshToken');
        await AsyncStorage.removeItem('user');
        await AsyncStorage.removeItem('role');
        
        // If user was blocked, dispatch event to trigger logout in AuthContext
        if (isBlocked) {
          // For React Native, use DeviceEventEmitter to notify AuthContext
          DeviceEventEmitter.emit('userBlocked', { message: errorMessage });
        }
      }
      const errorMessage = error.response.data?.error 
        || error.response.data?.message 
        || error.response.data?.error?.message
        || (typeof error.response.data === 'string' ? error.response.data : null)
        || `Request failed with status ${error.response.status}`;
      
      console.error('❌ API Error Response:', {
        status: error.response.status,
        url: error.config?.url,
        method: error.config?.method,
        error: errorMessage,
        data: error.response.data,
      });
      
      return Promise.reject({
        message: errorMessage,
        status: error.response.status,
        data: error.response.data,
      });
    } else if (error.request) {
      // Request made but no response
      if (__DEV__) {
        console.error('❌ Network Error Details:', {
          message: error.message,
          code: error.code,
          baseURL: API_BASE_URL,
          url: error.config?.url,
        });
      }
      return Promise.reject({
        message: 'Network error. Please check your internet connection and ensure the backend server is running.',
        status: 0,
      });
    } else {
      // Something else happened
      return Promise.reject({
        message: error.message || 'An unexpected error occurred',
        status: 0,
      });
    }
  }
);

export default api;
export { API_BASE_URL };

