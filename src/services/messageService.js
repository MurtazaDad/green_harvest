import api from '../config/api';

// Get all conversations
export const getConversations = async (params = {}) => {
  try {
    const response = await api.get('/conversations', { params });
    return response.conversations;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch conversations');
  }
};

// Get single conversation
export const getConversation = async (conversationId) => {
  try {
    const response = await api.get(`/conversations/${conversationId}`);
    return response.conversation;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch conversation');
  }
};

// Create conversation
export const createConversation = async (conversationData) => {
  try {
    const response = await api.post('/conversations', conversationData);
    return response.conversation;
  } catch (error) {
    throw new Error(error.message || 'Failed to create conversation');
  }
};

// Create conversation from order
export const createConversationFromOrder = async (orderId, type) => {
  try {
    const response = await api.post('/conversations/from-order', { 
      orderId, 
      type 
    });
    return response.conversation;
  } catch (error) {
    throw new Error(error.message || 'Failed to create conversation from order');
  }
};

// Get conversation messages
export const getMessages = async (conversationId, params = {}) => {
  try {
    const response = await api.get(`/conversations/${conversationId}/messages`, { params });
    return response;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch messages');
  }
};

// Send message
export const sendMessage = async (conversationId, text) => {
  try {
    const response = await api.post(`/conversations/${conversationId}/messages`, { text });
    return response.message;
  } catch (error) {
    throw new Error(error.message || 'Failed to send message');
  }
};

// Mark messages as read
export const markMessagesAsRead = async (conversationId) => {
  try {
    const response = await api.put(`/conversations/${conversationId}/messages/read`);
    return response.unreadCount;
  } catch (error) {
    throw new Error(error.message || 'Failed to mark messages as read');
  }
};

