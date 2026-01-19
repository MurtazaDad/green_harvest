const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getSellerReturns
} = require('../controllers/sellerController');
const { protect, authorize } = require('../middleware/auth');

// All routes are protected and seller only
router.use(protect);
router.use(authorize('seller'));

router.get('/dashboard', getDashboardStats);
router.get('/returns', getSellerReturns);

module.exports = router;

