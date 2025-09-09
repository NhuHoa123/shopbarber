const express = require('express');
const StaffController = require('../controllers/StaffController');
const { validate, validateParams, validateQuery, staffSchema, staffUpdateSchema, idParamSchema } = require('../middleware/validation');
const { apiLimiter } = require('../middleware/rateLimiter');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// Apply API rate limiter
router.use(apiLimiter);

// Public routes
router.get('/', StaffController.getAllStaff);
router.get('/available', StaffController.getAvailableStaff);
router.get('/:id', validateParams(idParamSchema), StaffController.getStaffById);

// Protected routes - require authentication
router.use(auth);

// Admin only routes
router.post('/', requireRole(['admin']), validate(staffSchema), StaffController.createStaff);
router.put('/:id', requireRole(['admin']), validateParams(idParamSchema), validate(staffUpdateSchema), StaffController.updateStaff);
router.delete('/:id', requireRole(['admin']), validateParams(idParamSchema), StaffController.deleteStaff);
router.patch('/:id/toggle-status', requireRole(['admin']), validateParams(idParamSchema), StaffController.toggleStaffStatus);
router.get('/:id/stats', requireRole(['admin']), validateParams(idParamSchema), StaffController.getStaffStats);

module.exports = router;