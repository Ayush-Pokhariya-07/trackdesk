const { StatusCodes } = require('http-status-codes');
const User = require('../models/User');
const Issue = require('../models/Issue');
const { BadRequestError, UnauthenticatedError } = require('../errors');

const DEMO_EMAIL = 'demo@trackdesk.dev';
const DEMO_NAME = 'Alex Rivera (Demo)';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'TrackDeskDemo2026!';

const DEMO_TICKETS = [
  {
    title: 'Race condition in Stripe webhook idempotency lock',
    description:
      'Concurrent checkout.session.completed retries bypass the Redis lock when TTL expires under 50ms latency spikes, producing duplicate invoices.',
    project: 'Billing Worker',
    priority: 'critical',
    status: 'open',
    hoursAgo: 2,
  },
  {
    title: 'JWT refresh rotation invalidates active mobile sessions',
    description:
      'Simultaneous API requests from iOS background sync and foreground tab trigger double refresh token rotation and log users out with 401.',
    project: 'Auth Gateway',
    priority: 'high',
    status: 'in-progress',
    hoursAgo: 6,
  },
  {
    title: 'WebSocket connection pool leaks event listeners on reconnect',
    description:
      'Disconnected socket emitters are not detached from the Redis pub/sub channel, causing RSS heap growth of ~120MB/hour in staging.',
    project: 'Realtime Engine',
    priority: 'high',
    status: 'open',
    hoursAgo: 14,
  },
  {
    title: 'Search tokenizer drops hyphenated SKU exact matches',
    description:
      'Standard analyzer splits SKU strings like TD-4092-PRO at hyphens, returning zero hits in the admin quick-jump bar.',
    project: 'Search Indexer',
    priority: 'medium',
    status: 'in-progress',
    hoursAgo: 24,
  },
  {
    title: 'CSV export renders garbled UTF-8 emojis in Windows Excel',
    description:
      'Generated sprint export downloads omit the UTF-8 BOM header, causing multi-byte characters in issue titles to corrupt on import.',
    project: 'Web Dashboard',
    priority: 'low',
    status: 'open',
    hoursAgo: 38,
  },
  {
    title: 'Eliminate N+1 query in project sprint summary endpoint',
    description:
      'Replaced per-project Mongoose count loops with a single MongoDB $group aggregation pipeline, cutting p95 latency from 480ms to 28ms.',
    project: 'Core API',
    priority: 'medium',
    status: 'resolved',
    hoursAgo: 52,
  },
];

const register = async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, password });
  const token = user.createJWT();
  res.status(StatusCodes.CREATED).json({
    user: { name: user.name, email: user.email },
    token,
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new BadRequestError('Please provide email and password');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new UnauthenticatedError('Invalid Credentials');
  }

  const isPasswordCorrect = await user.comparePassword(password);
  if (!isPasswordCorrect) {
    throw new UnauthenticatedError('Invalid Credentials');
  }

  const token = user.createJWT();
  res.status(StatusCodes.OK).json({
    user: { name: user.name, email: user.email },
    token,
  });
};

const demo = async (req, res) => {
  let user = await User.findOne({ email: DEMO_EMAIL });

  if (!user) {
    try {
      user = await User.create({
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      });
    } catch (error) {
      if (error.code === 11000) {
        user = await User.findOne({ email: DEMO_EMAIL });
      } else {
        throw error;
      }
    }
  }

  const existingCount = await Issue.countDocuments({ createdBy: user._id });
  if (existingCount === 0) {
    const now = Date.now();
    const seedDocs = DEMO_TICKETS.map(({ hoursAgo, ...ticket }) => {
      const timestamp = new Date(now - hoursAgo * 60 * 60 * 1000);
      return {
        ...ticket,
        createdBy: user._id,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
    });
    await Issue.insertMany(seedDocs);
  }

  const token = user.createJWT();
  res.status(StatusCodes.OK).json({
    user: { name: user.name, email: user.email },
    token,
  });
};

module.exports = {
  register,
  login,
  demo,
};
