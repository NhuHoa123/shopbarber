const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');

const auth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            throw new AppError('Access denied. No token provided.', 401);
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        
        // Check if user still exists
        const user = await User.findById(decoded.userId);
        if (!user) {
            throw new AppError('The user belonging to this token no longer exists.', 401);
        }

        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json(
                ApiResponse.unauthorized('Invalid token')
            );
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json(
                ApiResponse.unauthorized('Token expired')
            );
        }
        next(error);
    }
};

const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json(
                ApiResponse.unauthorized('Authentication required')
            );
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json(
                ApiResponse.forbidden('Insufficient permissions')
            );
        }

        next();
    };
};

module.exports = auth;
module.exports.requireRole = requireRole;