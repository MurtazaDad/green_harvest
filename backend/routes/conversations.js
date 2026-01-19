const express = require('express');
const router = express.Router();
const {
  getConversations,
  getConversation,
  createConversation,
  createConversationFromOrder,
  getMessages,
  sendMessage,
  markAsRead
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.get('/', getConversations);
router.post('/', createConversation);
router.post('/from-order', createConversationFromOrder);
router.get('/:id', getConversation);
router.get('/:conversationId/messages', getMessages);
router.post('/:conversationId/messages', sendMessage);
router.put('/:conversationId/messages/read', markAsRead);

module.exports = router;

