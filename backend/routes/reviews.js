const express = require('express');
const router = express.Router();
const {
  createReview,
  getProductReviews,
  getReview,
  updateReview,
  deleteReview,
  markHelpful,
  getSellerProductReviews
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.get('/products/:productId', getProductReviews);
router.get('/:id', getReview);

// Protected routes
router.use(protect);

router.post('/', authorize('farmer'), createReview);
router.put('/:id', authorize('farmer'), updateReview);
router.delete('/:id', authorize('farmer'), deleteReview);
router.post('/:id/helpful', markHelpful);
router.get('/sellers/products/reviews', authorize('seller'), getSellerProductReviews);

module.exports = router;

