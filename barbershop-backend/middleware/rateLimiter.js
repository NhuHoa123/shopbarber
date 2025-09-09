const rateLimit = require('express-rate-limit');
const ApiResponse = require('../utils/ApiResponse');

// General rate limiter
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: ApiResponse.error('Too many requests from this IP, please try again later.', 429),
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Strict rate limiter for auth endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 requests per windowMs for auth endpoints
    message: ApiResponse.error('Too many authentication attempts, please try again later.', 429),
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Don't count successful requests
});

// Booking rate limiter
const bookingLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // limit each IP to 10 booking requests per hour
    message: ApiResponse.error('Too many booking requests, please try again later.', 429),
    standardHeaders: true,
    legacyHeaders: false,
});

// API rate limiter for general API endpoints
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // limit each IP to 200 requests per windowMs for API endpoints
    message: ApiResponse.error('API rate limit exceeded, please try again later.', 429),
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = {
    generalLimiter,
    authLimiter,
    bookingLimiter,
    apiLimiter
};