const express = require('express');
const router = express.Router();
const {
  requestReturn,
  approveReturn,
  rejectReturn,
  markPickedUp
} = require('../controllers/returnController');
const { protect, authorize } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.post('/orders/:id/return', authorize('farmer'), requestReturn);
router.put('/orders/:id/return/approve', authorize('seller'), approveReturn);
router.put('/orders/:id/return/reject', authorize('seller'), rejectReturn);
router.put('/orders/:id/return/picked-up', authorize('seller'), markPickedUp);

module.exports = router;

