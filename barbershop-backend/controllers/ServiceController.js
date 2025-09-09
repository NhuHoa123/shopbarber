const Service = require('../models/Service');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const Logger = require('../utils/Logger');

class ServiceController {
    static async getAllServices(req, res, next) {
        try {
            const filters = {
                category: req.query.category,
                is_active: req.query.is_active !== undefined ? req.query.is_active === 'true' : undefined,
                min_price: req.query.min_price ? parseFloat(req.query.min_price) : undefined,
                max_price: req.query.max_price ? parseFloat(req.query.max_price) : undefined
            };

            const services = await Service.findAll(filters);

            res.json(
                ApiResponse.success(services, 'Services retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get all services error:', error);
            next(error);
        }
    }

    static async getServiceById(req, res, next) {
        try {
            const { id } = req.params;
            const service = await Service.findById(parseInt(id));

            if (!service) {
                throw new AppError('Service not found', 404);
            }

            res.json(
                ApiResponse.success(service, 'Service retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get service by ID error:', error);
            next(error);
        }
    }

    static async createService(req, res, next) {
        try {
            const { name, description, price, duration, category, is_active } = req.body;

            const serviceData = {
                name,
                description,
                price: parseFloat(price),
                duration: parseInt(duration),
                category,
                is_active: is_active !== undefined ? is_active : true
            };

            const service = await Service.create(serviceData);

            Logger.info(`Service created: ${service.name}`);

            res.status(201).json(
                ApiResponse.success(service, 'Service created successfully')
            );
        } catch (error) {
            Logger.error('Create service error:', error);
            next(error);
        }
    }

    static async updateService(req, res, next) {
        try {
            const { id } = req.params;
            const service = await Service.findById(parseInt(id));

            if (!service) {
                throw new AppError('Service not found', 404);
            }

            const updateData = {};
            const { name, description, price, duration, category, is_active } = req.body;

            if (name !== undefined) updateData.name = name;
            if (description !== undefined) updateData.description = description;
            if (price !== undefined) updateData.price = parseFloat(price);
            if (duration !== undefined) updateData.duration = parseInt(duration);
            if (category !== undefined) updateData.category = category;
            if (is_active !== undefined) updateData.is_active = is_active;

            const updatedService = await service.update(updateData);

            Logger.info(`Service updated: ${service.name}`);

            res.json(
                ApiResponse.success(updatedService, 'Service updated successfully')
            );
        } catch (error) {
            Logger.error('Update service error:', error);
            next(error);
        }
    }

    static async deleteService(req, res, next) {
        try {
            const { id } = req.params;
            const service = await Service.findById(parseInt(id));

            if (!service) {
                throw new AppError('Service not found', 404);
            }

            await service.delete();

            Logger.info(`Service deleted: ${service.name}`);

            res.json(
                ApiResponse.success(null, 'Service deleted successfully')
            );
        } catch (error) {
            Logger.error('Delete service error:', error);
            next(error);
        }
    }

    static async getCategories(req, res, next) {
        try {
            const categories = await Service.getCategories();

            res.json(
                ApiResponse.success(categories, 'Categories retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get categories error:', error);
            next(error);
        }
    }

    static async toggleServiceStatus(req, res, next) {
        try {
            const { id } = req.params;
            const service = await Service.findById(parseInt(id));

            if (!service) {
                throw new AppError('Service not found', 404);
            }

            const updatedService = await service.update({
                is_active: !service.is_active
            });

            Logger.info(`Service status toggled: ${service.name} - ${updatedService.is_active ? 'Active' : 'Inactive'}`);

            res.json(
                ApiResponse.success(updatedService, 'Service status updated successfully')
            );
        } catch (error) {
            Logger.error('Toggle service status error:', error);
            next(error);
        }
    }
}

module.exports = ServiceController;