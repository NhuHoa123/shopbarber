const Joi = require('joi');
const ApiResponse = require('../utils/ApiResponse');

// User validation schemas
const userRegistrationSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    full_name: Joi.string().min(2).max(100).required(),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(15).required(),
    role: Joi.string().valid('customer', 'staff', 'admin').optional()
});

const userLoginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

const userUpdateSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).optional(),
    full_name: Joi.string().min(2).max(100).optional(),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(15).optional()
});

const changePasswordSchema = Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required()
});

// Service validation schemas
const serviceSchema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(500).optional(),
    price: Joi.number().positive().precision(2).required(),
    duration: Joi.number().integer().positive().required(),
    category: Joi.string().min(2).max(50).required(),
    is_active: Joi.boolean().optional()
});

const serviceUpdateSchema = Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    description: Joi.string().max(500).optional(),
    price: Joi.number().positive().precision(2).optional(),
    duration: Joi.number().integer().positive().optional(),
    category: Joi.string().min(2).max(50).optional(),
    is_active: Joi.boolean().optional()
});

// Booking validation schemas
const bookingSchema = Joi.object({
    service_id: Joi.number().integer().positive().required(),
    staff_id: Joi.number().integer().positive().required(),
    booking_date: Joi.date().iso().min('now').required(),
    booking_time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    notes: Joi.string().max(500).optional()
});

const bookingUpdateSchema = Joi.object({
    service_id: Joi.number().integer().positive().optional(),
    staff_id: Joi.number().integer().positive().optional(),
    booking_date: Joi.date().iso().min('now').optional(),
    booking_time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    status: Joi.string().valid('pending', 'confirmed', 'in_progress', 'completed', 'cancelled').optional(),
    notes: Joi.string().max(500).optional()
});

// Staff validation schemas
const staffSchema = Joi.object({
    full_name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(15).required(),
    specialties: Joi.string().max(200).optional(),
    experience_years: Joi.number().integer().min(0).max(50).optional(),
    is_active: Joi.boolean().optional(),
    avatar_url: Joi.string().uri().optional(),
    bio: Joi.string().max(1000).optional()
});

const staffUpdateSchema = Joi.object({
    full_name: Joi.string().min(2).max(100).optional(),
    email: Joi.string().email().optional(),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).min(10).max(15).optional(),
    specialties: Joi.string().max(200).optional(),
    experience_years: Joi.number().integer().min(0).max(50).optional(),
    is_active: Joi.boolean().optional(),
    avatar_url: Joi.string().uri().optional(),
    bio: Joi.string().max(1000).optional()
});

// Validation middleware factory
const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, {
            abortEarly: false,
            allowUnknown: false,
            stripUnknown: true
        });

        if (error) {
            const errors = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json(
                ApiResponse.validationError(errors, 'Validation failed')
            );
        }

        next();
    };
};

// Query parameter validation
const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.query, {
            abortEarly: false,
            allowUnknown: true,
            stripUnknown: true
        });

        if (error) {
            const errors = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json(
                ApiResponse.validationError(errors, 'Query validation failed')
            );
        }

        next();
    };
};

// Parameter validation
const validateParams = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.params, {
            abortEarly: false,
            allowUnknown: false,
            stripUnknown: true
        });

        if (error) {
            const errors = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json(
                ApiResponse.validationError(errors, 'Parameter validation failed')
            );
        }

        next();
    };
};

// Common parameter schemas
const idParamSchema = Joi.object({
    id: Joi.number().integer().positive().required()
});

module.exports = {
    validate,
    validateQuery,
    validateParams,
    userRegistrationSchema,
    userLoginSchema,
    userUpdateSchema,
    changePasswordSchema,
    serviceSchema,
    serviceUpdateSchema,
    bookingSchema,
    bookingUpdateSchema,
    staffSchema,
    staffUpdateSchema,
    idParamSchema
};