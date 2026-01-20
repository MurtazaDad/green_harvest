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

// Upload avatar file
export const uploadAvatar = async (formData) => {
  try {
    const response = await api.post('/users/avatar/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.avatar;
  } catch (error) {
    throw new Error(error.message || 'Failed to upload avatar');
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

// Get mentors list
export const getMentors = async (params = {}) => {
  try {
    const response = await api.get('/users/mentors', { params });
    return response.mentors || [];
  } catch (error) {
    throw new Error(error.message || 'Failed to load mentors');
  }
};

// Get mentor detail
export const getMentorById = async (mentorId) => {
  try {
    const response = await api.get(`/users/mentors/${mentorId}`);
    return response.mentor;
  } catch (error) {
    throw new Error(error.message || 'Failed to load mentor');
  }
};

// Get mentor reviews
export const getMentorReviews = async (mentorId) => {
  try {
    const response = await api.get(`/users/mentors/${mentorId}/reviews`);
    return response.reviews || [];
  } catch (error) {
    throw new Error(error.message || 'Failed to load reviews');
  }
};

// Submit mentor review
export const submitMentorReview = async (mentorId, rating, text) => {
  try {
    const response = await api.post(`/users/mentors/${mentorId}/reviews`, { rating, text });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to submit review');
  }
};

// Rate mentor
export const rateMentor = async (mentorId, rating) => {
  try {
    const response = await api.post(`/users/mentors/${mentorId}/rating`, { rating });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to submit rating');
  }
};

