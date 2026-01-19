import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import * as messageService from '../services/messageService';
import { useAuthContext } from './AuthContext';

const MessageContext = createContext(null);

export const MessageProvider = ({ children }) => {
  const { user } = useAuthContext();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState({});
  const [loading, setLoading] = useState(false);

  // Fetch conversations on mount and when user changes
  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const fetchedConversations = await messageService.getConversations();
      setConversations(fetchedConversations || []);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await messageService.getMessages(conversationId);
      setMessages(prev => ({
        ...prev,
        [conversationId]: response.messages || []
      }));
      return response.messages || [];
    } catch (error) {
      console.error('Error fetching messages:', error);
      return messages[conversationId] || [];
    }
  };

  const sendMessage = async (conversationId, text) => {
    try {
      if (!text || !text.trim()) {
        console.warn('Attempted to send empty message');
        return;
      }

      if (!conversationId) {
        console.error('Conversation ID is required');
        return;
      }

      const newMessage = await messageService.sendMessage(conversationId, text.trim());

      // Update local state
      setMessages(prev => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), {
          id: newMessage._id || newMessage.id,
          text: newMessage.text,
          senderId: user?._id || user?.id || 'me',
          timestamp: newMessage.createdAt,
          isRead: true,
        }]
      }));

      // Update conversation last message
      setConversations(prev => {
        const updated = prev.map(conv =>
          (conv._id || conv.id) === conversationId
            ? {
                ...conv,
                lastMessage: text.length > 50 ? text.substring(0, 50) + '...' : text,
                lastMessageAt: new Date().toISOString()
              }
            : conv
        );
        
        // Move updated conversation to top
        const convIndex = updated.findIndex(conv => (conv._id || conv.id) === conversationId);
        if (convIndex > 0) {
          const [movedConv] = updated.splice(convIndex, 1);
          return [movedConv, ...updated];
        }
        
        return updated;
      });

      return newMessage;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  };

  const markAsRead = async (conversationId) => {
    try {
      await messageService.markMessagesAsRead(conversationId);
      
      // Update local state
      setConversations(prev =>
        prev.map(conv =>
          (conv._id || conv.id) === conversationId
            ? {
                ...conv,
                unreadCount: user?.role === 'farmer' 
                  ? { ...conv.unreadCount, farmer: 0 }
                  : { ...conv.unreadCount, seller: 0 }
              }
            : conv
        )
      );
      
      setMessages(prev => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).map(msg => ({ ...msg, isRead: true }))
      }));
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const createConversationForOrder = async (order, type) => {
    try {
      const conversation = await messageService.createConversationFromOrder(
        order._id || order.id,
        type
      );

      setConversations(prev => [conversation, ...prev]);
      
      // Create initial message based on type
      let initialMessage = '';
      if (type === 'return') {
        const itemsList = order.items?.map(item => 
          `${item.quantity} ${item.unit} of ${item.productName || item.name}`
        ).join(', ') || '';
        initialMessage = `Hello, I would like to request a return for Order #${order.orderNumber || order.id}.\n\nOrder Details:\n- Order Date: ${new Date(order.date || order.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}\n- Items: ${itemsList}\n- Total Amount: Rs ${order.total?.toFixed(2) || '0.00'}\n\nI would like to return the items from this order.`;
      } else {
        const itemsList = order.items?.map(item => 
          `${item.quantity} ${item.unit} of ${item.productName || item.name}`
        ).join(', ') || '';
        initialMessage = `Hello, I have a complaint regarding Order #${order.orderNumber || order.id}.\n\nOrder Details:\n- Order Date: ${new Date(order.date || order.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}\n- Items: ${itemsList}\n- Total Amount: Rs ${order.total?.toFixed(2) || '0.00'}\n\nI am experiencing an issue with this order.`;
      }

      // Send initial message
      if (initialMessage) {
        await sendMessage(conversation._id || conversation.id, initialMessage);
      }

      return conversation;
    } catch (error) {
      console.error('Error creating conversation:', error);
      throw error;
    }
  };

  const totalUnread = useMemo(() => {
    return conversations.reduce((sum, conv) => {
      if (user?.role === 'farmer') {
        return sum + (conv.unreadCount?.farmer || 0);
      } else if (user?.role === 'seller') {
        return sum + (conv.unreadCount?.seller || 0);
      }
      return sum + (conv.unreadCount || 0);
    }, 0);
  }, [conversations, user]);

  const value = useMemo(
    () => ({
      conversations,
      messages,
      sendMessage,
      markAsRead,
      createConversationForOrder,
      totalUnread,
      loading,
      fetchConversations,
      fetchMessages,
    }),
    [conversations, messages, totalUnread, loading]
  );

  return <MessageContext.Provider value={value}>{children}</MessageContext.Provider>;
};

export const useMessage = () => {
  const ctx = useContext(MessageContext);
  if (!ctx) throw new Error('useMessage must be used within MessageProvider');
  return ctx;
};
