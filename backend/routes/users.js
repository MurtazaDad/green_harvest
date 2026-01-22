const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  getProfile,
  getUserById,
  updateProfile,
  updateAvatar,
  uploadAvatar,
  changePassword,
  getMentors,
  rateMentor,
  getMentorById
} = require('../controllers/userController');
const {
  getMentorReviews,
  upsertMentorReview,
  deleteMentorReview
} = require('../controllers/mentorReviewController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg');
    cb(null, `avatar_${req.user._id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.get('/profile', getProfile);
router.get('/mentors', getMentors);
router.get('/mentors/:id', getMentorById);
router.get('/mentors/:id/reviews', getMentorReviews);
router.post('/mentors/:id/reviews', upsertMentorReview);
router.delete('/mentors/:id/reviews', deleteMentorReview);
router.post('/mentors/:id/rating', rateMentor);
router.get('/:id', getUserById);
router.put('/profile', updateProfile);
router.put('/avatar', updateAvatar);
router.post('/avatar/upload', upload.single('avatar'), uploadAvatar);
router.put('/password', changePassword);

module.exports = router;

