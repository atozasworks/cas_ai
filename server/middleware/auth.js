const jwt = require('jsonwebtoken');
const config = require('../config');
const { AppError } = require('./errorHandler');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let decoded;
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('Not authorized — no token provided', 401));
    }

    decoded = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    return next(new AppError('Not authorized — token invalid', 401));
  }

  try {
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return next(new AppError('User associated with this token no longer exists', 401));
    }

    if (user.isActive === false) {
      return next(new AppError('This account has been blocked', 401));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'CastError') return next(new AppError('Not authorized — token invalid', 401));
    // The login itself is fine: a 401 here would sign the user out because the database was slow.
    next(new AppError('Service is busy. Please retry shortly.', 503));
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Insufficient permissions for this action', 403));
  }
  next();
};

module.exports = { protect, authorize };
