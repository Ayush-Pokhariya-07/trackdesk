const mongoose = require('mongoose');
const { StatusCodes } = require('http-status-codes');
const Issue = require('../models/Issue');
const { BadRequestError, NotFoundError } = require('../errors');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAllIssues = async (req, res) => {
  const { search, status, priority, sort = 'latest' } = req.query;
  const userObjectId = new mongoose.Types.ObjectId(req.user.userId);

  const matchFilter = { createdBy: userObjectId };

  if (status && status !== 'all') {
    matchFilter.status = status;
  }
  if (priority && priority !== 'all') {
    matchFilter.priority = priority;
  }
  if (search && search.trim()) {
    const safeSearch = escapeRegex(search.trim());
    matchFilter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { project: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const issuesPromise =
    sort === 'priority'
      ? Issue.aggregate([
          { $match: matchFilter },
          {
            $addFields: {
              priorityWeight: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$priority', 'critical'] }, then: 4 },
                    { case: { $eq: ['$priority', 'high'] }, then: 3 },
                    { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                    { case: { $eq: ['$priority', 'low'] }, then: 1 },
                  ],
                  default: 0,
                },
              },
            },
          },
          { $sort: { priorityWeight: -1, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { priorityWeight: 0 } },
        ])
      : Issue.find(matchFilter)
          .sort(sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 })
          .skip(skip)
          .limit(limit);

  const [issues, totalIssues, rawStatusCounts] = await Promise.all([
    issuesPromise,
    Issue.countDocuments(matchFilter),
    Issue.aggregate([
      { $match: { createdBy: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const statusCounts = {
    open: 0,
    'in-progress': 0,
    resolved: 0,
  };
  for (const item of rawStatusCounts) {
    if (Object.prototype.hasOwnProperty.call(statusCounts, item._id)) {
      statusCounts[item._id] = item.count;
    }
  }

  const numOfPages = Math.ceil(totalIssues / limit);

  res.status(StatusCodes.OK).json({
    issues,
    count: issues.length,
    totalIssues,
    numOfPages,
    page,
    limit,
    statusCounts,
  });
};

const getIssue = async (req, res) => {
  const {
    user: { userId },
    params: { id: issueId },
  } = req;

  const issue = await Issue.findOne({
    _id: issueId,
    createdBy: userId,
  });
  if (!issue) {
    throw new NotFoundError(`No issue with id ${issueId}`);
  }

  res.status(StatusCodes.OK).json({ issue });
};

const createIssue = async (req, res) => {
  const { title, description, project, priority, status } = req.body;

  const issue = await Issue.create({
    title,
    description,
    project,
    priority,
    status,
    createdBy: req.user.userId,
  });

  res.status(StatusCodes.CREATED).json({ issue });
};

const updateIssue = async (req, res) => {
  const {
    user: { userId },
    params: { id: issueId },
  } = req;

  const allowedFields = ['title', 'description', 'project', 'priority', 'status'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (updates.title !== undefined && String(updates.title).trim() === '') {
    throw new BadRequestError('Title field cannot be empty');
  }
  if (updates.project !== undefined && String(updates.project).trim() === '') {
    throw new BadRequestError('Project field cannot be empty');
  }
  if (Object.keys(updates).length === 0) {
    throw new BadRequestError('Please provide at least one field to update');
  }

  const issue = await Issue.findOneAndUpdate(
    { _id: issueId, createdBy: userId },
    updates,
    { new: true, runValidators: true }
  );

  if (!issue) {
    throw new NotFoundError(`No issue with id ${issueId}`);
  }

  res.status(StatusCodes.OK).json({ issue });
};

const deleteIssue = async (req, res) => {
  const {
    user: { userId },
    params: { id: issueId },
  } = req;

  const issue = await Issue.findOneAndDelete({
    _id: issueId,
    createdBy: userId,
  });

  if (!issue) {
    throw new NotFoundError(`No issue with id ${issueId}`);
  }

  res.status(StatusCodes.OK).json({ msg: 'Issue deleted' });
};

module.exports = {
  getAllIssues,
  getIssue,
  createIssue,
  updateIssue,
  deleteIssue,
};
