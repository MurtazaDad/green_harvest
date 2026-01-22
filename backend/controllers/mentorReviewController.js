const User = require('../models/User');
const MentorReview = require('../models/MentorReview');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

const updateMentorRating = async (mentorId) => {
  const summary = await MentorReview.aggregate([
    { $match: { mentorId } },
    {
      $group: {
        _id: '$mentorId',
        count: { $sum: 1 },
        sum: { $sum: '$rating' },
      },
    },
  ]);

  const count = summary[0]?.count || 0;
  const sum = summary[0]?.sum || 0;
  const avg = count ? Number((sum / count).toFixed(2)) : 0;

  await User.updateOne(
    { _id: mentorId },
    {
      $set: {
        'mentorProfile.rating': avg,
        'mentorProfile.ratingCount': count,
        'mentorProfile.ratingSum': sum,
      },
    }
  );

  return { count, avg };
};

// @desc    Get mentor reviews
// @route   GET /api/users/mentors/:id/reviews
// @access  Private
exports.getMentorReviews = asyncHandler(async (req, res, next) => {
  const mentor = await User.findById(req.params.id);
  if (!mentor || mentor.role !== 'mentor') {
    return next(new ErrorResponse('Mentor not found', 404));
  }

  const reviews = await MentorReview.find({ mentorId: req.params.id })
    .populate('userId', 'name avatar')
    .sort({ createdAt: -1 });

  const data = reviews.map((review) => ({
    id: review._id,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt,
    reviewerId: review.userId?._id,
    reviewerName: review.userId?.name || 'Anonymous',
    reviewerAvatar: review.userId?.avatar || '',
  }));

  res.status(200).json({
    success: true,
    reviews: data,
  });
});

// @desc    Create/update mentor review
// @route   POST /api/users/mentors/:id/reviews
// @access  Private
exports.upsertMentorReview = asyncHandler(async (req, res, next) => {
  const { rating, text = '' } = req.body;
  const value = Number(rating);

  if (!value || value < 1 || value > 5) {
    return next(new ErrorResponse('Rating must be between 1 and 5', 400));
  }

  const mentor = await User.findById(req.params.id);
  if (!mentor || mentor.role !== 'mentor') {
    return next(new ErrorResponse('Mentor not found', 404));
  }

  const existing = await MentorReview.findOne({
    mentorId: req.params.id,
    userId: req.user._id,
  });

  if (existing) {
    existing.rating = value;
    existing.text = text;
    await existing.save();
  } else {
    await MentorReview.create({
      mentorId: req.params.id,
      userId: req.user._id,
      rating: value,
      text,
    });
  }

  const summary = await updateMentorRating(mentor._id);

  res.status(200).json({
    success: true,
    message: 'Review submitted successfully',
    rating: summary.avg,
    ratingCount: summary.count,
  });
});

// @desc    Delete mentor review
// @route   DELETE /api/users/mentors/:id/reviews
// @access  Private
exports.deleteMentorReview = asyncHandler(async (req, res, next) => {
  const mentor = await User.findById(req.params.id);
  if (!mentor || mentor.role !== 'mentor') {
    return next(new ErrorResponse('Mentor not found', 404));
  }

  const review = await MentorReview.findOne({
    mentorId: req.params.id,
    userId: req.user._id,
  });

  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  await review.deleteOne();

  const summary = await updateMentorRating(mentor._id);

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully',
    rating: summary.avg,
    ratingCount: summary.count,
  });
});
