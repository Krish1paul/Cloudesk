import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('Authorization token is missing.');
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      const error = new Error('Authorization token is missing.');
      error.statusCode = 401;
      return next(error);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      const error = new Error('JWT_SECRET is not configured on the server.');
      error.statusCode = 500;
      return next(error);
    }

    const decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.id);

    if (!user) {
      const error = new Error('User belonging to this token no longer exists.');
      error.statusCode = 401;
      return next(error);
    }

    req.user = user;
    next();
  } catch (error) {
    // JsonWebTokenError and TokenExpiredError are handled in errorMiddleware.js
    next(error);
  }
};
