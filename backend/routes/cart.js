const express = require('express');
const router = express.Router();
const {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart
} = require('../controllers/cartController');
const { protect, authorize } = require('../middleware/auth');

// All routes are protected and farmer only
router.use(protect);
router.use(authorize('farmer'));

router.get('/', getCart);
router.post('/items', addItem);
router.put('/items/:productId', updateItemQuantity);
router.delete('/items/:productId', removeItem);
router.delete('/', clearCart);

module.exports = router;

