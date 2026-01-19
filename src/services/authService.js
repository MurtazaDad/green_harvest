import api from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Register user
export const register = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    
    // Store token and user data
    if (response.token) {
      await AsyncStorage.setItem('authToken', response.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
      await AsyncStorage.setItem('role', response.user.role);
    }
    
    return response;
  } catch (error) {
    throw new Error(error.message || 'Registration failed');
  }
};

// Login user
export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', { email, password });
    
    // Store token and user data
    if (response.token) {
      await AsyncStorage.setItem('authToken', response.token);
      if (response.refreshToken) {
        await AsyncStorage.setItem('refreshToken', response.refreshToken);
      }
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
      await AsyncStorage.setItem('role', response.user.role);
    }
    
    return response;
  } catch (error) {
    throw new Error(error.message || 'Login failed');
  }
};

// Logout user
export const logout = async () => {
  try {
    // Call logout API
    await api.post('/auth/logout');
  } catch (error) {
    console.error('Logout API error:', error);
  } finally {
    // Clear local storage
    await AsyncStorage.multiRemove(['authToken', 'refreshToken', 'user', 'role']);
  }
};

// Get current user
export const getCurrentUser = async () => {
  try {
    const response = await api.get('/auth/me');
    await AsyncStorage.setItem('user', JSON.stringify(response.user));
    return response.user;
  } catch (error) {
    throw new Error(error.message || 'Failed to get user');
  }
};

// Check if user is logged in
export const isAuthenticated = async () => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    const user = await AsyncStorage.getItem('user');
    return !!(token && user);
  } catch (error) {
    return false;
  }
};

// Get stored user
export const getStoredUser = async () => {
  try {
    const userStr = await AsyncStorage.getItem('user');
    const role = await AsyncStorage.getItem('role');
    if (userStr) {
      return { user: JSON.parse(userStr), role };
    }
    return null;
  } catch (error) {
    return null;
  }
};

// Forgot password - Get security question
export const forgotPassword = async (email) => {
  try {
    const response = await api.post('/auth/forgot-password', { email });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to get security question');
  }
};

// Verify security answer
export const verifySecurityAnswer = async (email, questionId, answer) => {
  try {
    const response = await api.post('/auth/verify-security-answer', {
      email,
      questionId,
      answer,
    });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Incorrect answer');
  }
};

// Reset password
export const resetPassword = async (email, questionId, answer, newPassword, resetToken) => {
  try {
    const response = await api.post('/auth/reset-password', {
      email,
      questionId,
      answer,
      newPassword,
      resetToken,
    });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to reset password');
  }
};

