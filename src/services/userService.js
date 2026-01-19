import api from '../config/api';

// Get user profile
export const getProfile = async () => {
  try {
    const response = await api.get('/users/profile');
    return response.user;
  } catch (error) {
    throw new Error(error.message || 'Failed to get profile');
  }
};

// Get seller profile by id
export const getUserById = async (userId) => {
  try {
    const response = await api.get(`/users/${userId}`);
    return response.user;
  } catch (error) {
    throw new Error(error.message || 'Failed to get user');
  }
};

// Update user profile
export const updateProfile = async (profileData) => {
  try {
    const response = await api.put('/users/profile', profileData);
    return response.user;
  } catch (error) {
    throw new Error(error.message || 'Failed to update profile');
  }
};

// Update avatar
export const updateAvatar = async (avatarUrl) => {
  try {
    const response = await api.put('/users/avatar', { avatar: avatarUrl });
    return response.avatar;
  } catch (error) {
    throw new Error(error.message || 'Failed to update avatar');
  }
};

// Change password
export const changePassword = async (currentPassword, newPassword) => {
  try {
    await api.put('/users/password', { currentPassword, newPassword });
    return true;
  } catch (error) {
    throw new Error(error.message || 'Failed to change password');
  }
};

