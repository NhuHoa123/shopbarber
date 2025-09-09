const express = require('express');
const ServiceController = require('../controllers/ServiceController');
const { validate, validateParams, serviceSchema, serviceUpdateSchema, idParamSchema } = require('../middleware/validation');
const { apiLimiter } = require('../middleware/rateLimiter');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// Apply API rate limiter
router.use(apiLimiter);

// Public routes
router.get('/', ServiceController.getAllServices);
router.get('/categories', ServiceController.getCategories);
router.get('/:id', validateParams(idParamSchema), ServiceController.getServiceById);

// Protected routes - require authentication
router.use(auth);

// Admin only routes
router.post('/', requireRole(['admin']), validate(serviceSchema), ServiceController.createService);
router.put('/:id', requireRole(['admin']), validateParams(idParamSchema), validate(serviceUpdateSchema), ServiceController.updateService);
router.delete('/:id', requireRole(['admin']), validateParams(idParamSchema), ServiceController.deleteService);
router.patch('/:id/toggle-status', requireRole(['admin']), validateParams(idParamSchema), ServiceController.toggleServiceStatus);

module.exports = router;