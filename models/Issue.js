const mongoose = require('mongoose');

const IssueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide issue title'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    project: {
      type: String,
      required: [true, 'Please provide project name'],
      trim: true,
      maxlength: [60, 'Project name cannot exceed 60 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'critical'],
        message: '{VALUE} is not a supported priority',
      },
      default: 'medium',
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'in-progress', 'resolved'],
        message: '{VALUE} is not a supported status',
      },
      default: 'open',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please provide user'],
    },
  },
  { timestamps: true }
);

IssueSchema.index({ createdBy: 1, status: 1 });

module.exports = mongoose.model('Issue', IssueSchema);
