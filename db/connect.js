const mongoose = require('mongoose');

const connectDB = (url) => {
  if (!url) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }
  return mongoose.connect(url);
};

module.exports = connectDB;
