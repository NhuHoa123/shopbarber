const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const Logger = require('../utils/Logger');

class AuthController {
    static async register(req, res, next) {
        try {
            const { username, email, password, full_name, phone, role } = req.body;

            // Check if user already exists
            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                throw new AppError('Email already registered', 400);
            }

            const existingUsername = await User.findByUsername(username);
            if (existingUsername) {
                throw new AppError('Username already taken', 400);
            }

            // Create new user
            const userData = {
                username,
                email,
                password,
                full_name,
                phone,
                role: role || 'customer'
            };

            const user = await User.create(userData);
            
            // Generate JWT token
            const token = jwt.sign(
                { userId: user.id, role: user.role },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
            );

            Logger.info(`User registered successfully: ${user.email}`);

            res.status(201).json(
                ApiResponse.success({
                    user: user.toJSON(),
                    token
                }, 'User registered successfully')
            );
        } catch (error) {
            Logger.error('Registration error:', error);
            next(error);
        }
    }

    static async login(req, res, next) {
        try {
            const { email, password } = req.body;

            // Find user by email
            const user = await User.findByEmail(email);
            if (!user) {
                throw new AppError('Invalid email or password', 401);
            }

            // Check password
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                throw new AppError('Invalid email or password', 401);
            }

            // Generate JWT token
            const token = jwt.sign(
                { userId: user.id, role: user.role },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
            );

            Logger.info(`User logged in successfully: ${user.email}`);

            res.json(
                ApiResponse.success({
                    user: user.toJSON(),
                    token
                }, 'Login successful')
            );
        } catch (error) {
            Logger.error('Login error:', error);
            next(error);
        }
    }

    static async getProfile(req, res, next) {
        try {
            const user = await User.findById(req.user.userId);
            if (!user) {
                throw new AppError('User not found', 404);
            }

            res.json(
                ApiResponse.success(user.toJSON(), 'Profile retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get profile error:', error);
            next(error);
        }
    }

    static async updateProfile(req, res, next) {
        try {
            const user = await User.findById(req.user.userId);
            if (!user) {
                throw new AppError('User not found', 404);
            }

            const { username, full_name, phone } = req.body;
            
            // Check if username is taken by another user
            if (username && username !== user.username) {
                const existingUser = await User.findByUsername(username);
                if (existingUser) {
                    throw new AppError('Username already taken', 400);
                }
            }

            const updateData = {};
            if (username) updateData.username = username;
            if (full_name) updateData.full_name = full_name;
            if (phone) updateData.phone = phone;

            const updatedUser = await user.update(updateData);

            Logger.info(`User profile updated: ${user.email}`);

            res.json(
                ApiResponse.success(updatedUser.toJSON(), 'Profile updated successfully')
            );
        } catch (error) {
            Logger.error('Update profile error:', error);
            next(error);
        }
    }

    static async changePassword(req, res, next) {
        try {
            const { currentPassword, newPassword } = req.body;

            const user = await User.findById(req.user.userId);
            if (!user) {
                throw new AppError('User not found', 404);
            }

            // Verify current password
            const isCurrentPasswordValid = await user.comparePassword(currentPassword);
            if (!isCurrentPasswordValid) {
                throw new AppError('Current password is incorrect', 400);
            }

            // Update password
            await user.update({ password: newPassword });

            Logger.info(`Password changed for user: ${user.email}`);

            res.json(
                ApiResponse.success(null, 'Password changed successfully')
            );
        } catch (error) {
            Logger.error('Change password error:', error);
            next(error);
        }
    }

    static async refreshToken(req, res, next) {
        try {
            const user = await User.findById(req.user.userId);
            if (!user) {
                throw new AppError('User not found', 404);
            }

            // Generate new JWT token
            const token = jwt.sign(
                { userId: user.id, role: user.role },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
            );

            res.json(
                ApiResponse.success({ token }, 'Token refreshed successfully')
            );
        } catch (error) {
            Logger.error('Refresh token error:', error);
            next(error);
        }
    }
}

module.exports = AuthController;