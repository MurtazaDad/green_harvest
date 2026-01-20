const mongoose = require('mongoose');

const mentorReviewSchema = new mongoose.Schema(
  {
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    text: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

mentorReviewSchema.index({ mentorId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('MentorReview', mentorReviewSchema);
