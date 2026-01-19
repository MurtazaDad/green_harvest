const express = require('express');
const router = express.Router();
const {
  getProfile,
  getUserById,
  updateProfile,
  updateAvatar,
  changePassword
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.get('/profile', getProfile);
router.get('/:id', getUserById);
router.put('/profile', updateProfile);
router.put('/avatar', updateAvatar);
router.put('/password', changePassword);

module.exports = router;

