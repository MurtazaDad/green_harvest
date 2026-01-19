const express = require('express');
const router = express.Router();
const {
  submitComplaint,
  resolveComplaint,
  getSellerComplaints
} = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.post('/orders/:id/complaint', authorize('farmer'), submitComplaint);
router.put('/orders/:id/complaint/resolve', authorize('seller'), resolveComplaint);
router.get('/sellers/complaints', authorize('seller'), getSellerComplaints);

module.exports = router;

