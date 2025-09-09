const express = require('express');
const BookingController = require('../controllers/BookingController');
const { validate, validateParams, validateQuery, bookingSchema, bookingUpdateSchema, idParamSchema } = require('../middleware/validation');
const { bookingLimiter, apiLimiter } = require('../middleware/rateLimiter');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// Apply rate limiters
router.use('/create', bookingLimiter); // Special rate limit for booking creation
router.use(apiLimiter);

// All routes require authentication
router.use(auth);

// Routes accessible by all authenticated users
router.get('/', BookingController.getAllBookings);
router.get('/:id', validateParams(idParamSchema), BookingController.getBookingById);
router.post('/', validate(bookingSchema), BookingController.createBooking);
router.put('/:id', validateParams(idParamSchema), validate(bookingUpdateSchema), BookingController.updateBooking);
router.patch('/:id/cancel', validateParams(idParamSchema), BookingController.cancelBooking);

// Utility routes
router.get('/check/availability', BookingController.checkAvailability);
router.get('/staff/available', BookingController.getAvailableStaff);

// Admin/Staff only routes
router.delete('/:id', requireRole(['admin']), validateParams(idParamSchema), BookingController.deleteBooking);
router.get('/stats/overview', requireRole(['admin', 'staff']), BookingController.getBookingStats);

module.exports = router;