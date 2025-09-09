const express = require('express');
const AuthController = require('../controllers/AuthController');
const { validate, userRegistrationSchema, userLoginSchema, userUpdateSchema, changePasswordSchema } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimiter');
const auth = require('../middleware/auth');

const router = express.Router();

// Apply auth rate limiter to all auth routes
router.use(authLimiter);

// Public routes
router.post('/register', validate(userRegistrationSchema), AuthController.register);
router.post('/login', validate(userLoginSchema), AuthController.login);

// Protected routes
router.use(auth); // Apply auth middleware to all routes below

router.get('/profile', AuthController.getProfile);
router.put('/profile', validate(userUpdateSchema), AuthController.updateProfile);
router.put('/change-password', validate(changePasswordSchema), AuthController.changePassword);
router.post('/refresh-token', AuthController.refreshToken);

module.exports = router;