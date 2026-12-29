import jwt from 'jsonwebtoken';
import { getUserDb } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'agrisaarthi-super-secret-key');
if (!JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET environment variable must be configured in production.');
}

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token || token === 'null' || token === 'undefined') {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role,
      name: decoded.name,
      district: decoded.district
    };

    // Asynchronously update presence heartbeat
    const UserDb = getUserDb();
    UserDb.findByIdAndUpdate(decoded.id, { last_active: new Date() }).catch(err => console.error('Heartbeat error:', err));

    return next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user ? req.user.role : 'none'}' is not authorized to access this route`
      });
    }
    next();
  };
};
