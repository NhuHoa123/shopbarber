const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Staff = require('../models/Staff');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const Logger = require('../utils/Logger');

class BookingController {
    static async getAllBookings(req, res, next) {
        try {
            const filters = {
                user_id: req.query.user_id ? parseInt(req.query.user_id) : undefined,
                staff_id: req.query.staff_id ? parseInt(req.query.staff_id) : undefined,
                status: req.query.status,
                date_from: req.query.date_from,
                date_to: req.query.date_to
            };

            // If user is not admin, only show their own bookings
            if (req.user.role !== 'admin' && req.user.role !== 'staff') {
                filters.user_id = req.user.userId;
            }

            const bookings = await Booking.findAll(filters);

            res.json(
                ApiResponse.success(bookings, 'Bookings retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get all bookings error:', error);
            next(error);
        }
    }

    static async getBookingById(req, res, next) {
        try {
            const { id } = req.params;
            const booking = await Booking.findById(parseInt(id));

            if (!booking) {
                throw new AppError('Booking not found', 404);
            }

            // Check if user can access this booking
            if (req.user.role !== 'admin' && req.user.role !== 'staff' && booking.user_id !== req.user.userId) {
                throw new AppError('Access denied', 403);
            }

            res.json(
                ApiResponse.success(booking, 'Booking retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get booking by ID error:', error);
            next(error);
        }
    }

    static async createBooking(req, res, next) {
        try {
            const { service_id, staff_id, booking_date, booking_time, notes } = req.body;

            // Validate service exists
            const service = await Service.findById(service_id);
            if (!service) {
                throw new AppError('Service not found', 404);
            }

            if (!service.is_active) {
                throw new AppError('Service is not available', 400);
            }

            // Validate staff exists
            const staff = await Staff.findById(staff_id);
            if (!staff) {
                throw new AppError('Staff not found', 404);
            }

            if (!staff.is_active) {
                throw new AppError('Staff is not available', 400);
            }

            // Check availability
            const isAvailable = await Booking.checkAvailability(
                staff_id,
                booking_date,
                booking_time,
                service.duration
            );

            if (!isAvailable) {
                throw new AppError('Time slot is not available', 400);
            }

            const bookingData = {
                user_id: req.user.userId,
                service_id,
                staff_id,
                booking_date,
                booking_time,
                notes: notes || '',
                total_price: service.price,
                status: 'pending'
            };

            const booking = await Booking.create(bookingData);

            Logger.info(`Booking created: ID ${booking.id} for user ${req.user.userId}`);

            res.status(201).json(
                ApiResponse.success(booking, 'Booking created successfully')
            );
        } catch (error) {
            Logger.error('Create booking error:', error);
            next(error);
        }
    }

    static async updateBooking(req, res, next) {
        try {
            const { id } = req.params;
            const booking = await Booking.findById(parseInt(id));

            if (!booking) {
                throw new AppError('Booking not found', 404);
            }

            // Check permissions
            const canUpdate = req.user.role === 'admin' || 
                             req.user.role === 'staff' || 
                             booking.user_id === req.user.userId;

            if (!canUpdate) {
                throw new AppError('Access denied', 403);
            }

            const updateData = {};
            const { service_id, staff_id, booking_date, booking_time, status, notes } = req.body;

            // If changing service, validate and update price
            if (service_id && service_id !== booking.service_id) {
                const service = await Service.findById(service_id);
                if (!service || !service.is_active) {
                    throw new AppError('Service not found or not available', 400);
                }
                updateData.service_id = service_id;
                updateData.total_price = service.price;
            }

            // If changing staff, validate
            if (staff_id && staff_id !== booking.staff_id) {
                const staff = await Staff.findById(staff_id);
                if (!staff || !staff.is_active) {
                    throw new AppError('Staff not found or not available', 400);
                }
                updateData.staff_id = staff_id;
            }

            // If changing date/time, check availability
            if ((booking_date && booking_date !== booking.booking_date) || 
                (booking_time && booking_time !== booking.booking_time)) {
                
                const checkStaffId = staff_id || booking.staff_id;
                const checkDate = booking_date || booking.booking_date;
                const checkTime = booking_time || booking.booking_time;
                
                const service = await Service.findById(service_id || booking.service_id);
                const isAvailable = await Booking.checkAvailability(
                    checkStaffId,
                    checkDate,
                    checkTime,
                    service.duration
                );

                if (!isAvailable) {
                    throw new AppError('Time slot is not available', 400);
                }

                if (booking_date) updateData.booking_date = booking_date;
                if (booking_time) updateData.booking_time = booking_time;
            }

            // Only admin and staff can change status
            if (status && (req.user.role === 'admin' || req.user.role === 'staff')) {
                updateData.status = status;
            }

            if (notes !== undefined) updateData.notes = notes;

            const updatedBooking = await booking.update(updateData);

            Logger.info(`Booking updated: ID ${booking.id}`);

            res.json(
                ApiResponse.success(updatedBooking, 'Booking updated successfully')
            );
        } catch (error) {
            Logger.error('Update booking error:', error);
            next(error);
        }
    }

    static async cancelBooking(req, res, next) {
        try {
            const { id } = req.params;
            const booking = await Booking.findById(parseInt(id));

            if (!booking) {
                throw new AppError('Booking not found', 404);
            }

            // Check permissions
            const canCancel = req.user.role === 'admin' || 
                             req.user.role === 'staff' || 
                             booking.user_id === req.user.userId;

            if (!canCancel) {
                throw new AppError('Access denied', 403);
            }

            if (booking.status === 'cancelled') {
                throw new AppError('Booking is already cancelled', 400);
            }

            if (booking.status === 'completed') {
                throw new AppError('Cannot cancel completed booking', 400);
            }

            const updatedBooking = await booking.update({ status: 'cancelled' });

            Logger.info(`Booking cancelled: ID ${booking.id}`);

            res.json(
                ApiResponse.success(updatedBooking, 'Booking cancelled successfully')
            );
        } catch (error) {
            Logger.error('Cancel booking error:', error);
            next(error);
        }
    }

    static async deleteBooking(req, res, next) {
        try {
            const { id } = req.params;
            const booking = await Booking.findById(parseInt(id));

            if (!booking) {
                throw new AppError('Booking not found', 404);
            }

            // Only admin can delete bookings
            if (req.user.role !== 'admin') {
                throw new AppError('Access denied', 403);
            }

            await booking.delete();

            Logger.info(`Booking deleted: ID ${booking.id}`);

            res.json(
                ApiResponse.success(null, 'Booking deleted successfully')
            );
        } catch (error) {
            Logger.error('Delete booking error:', error);
            next(error);
        }
    }

    static async checkAvailability(req, res, next) {
        try {
            const { staff_id, date, time, duration } = req.query;

            if (!staff_id || !date || !time || !duration) {
                throw new AppError('Missing required parameters', 400);
            }

            const isAvailable = await Booking.checkAvailability(
                parseInt(staff_id),
                date,
                time,
                parseInt(duration)
            );

            res.json(
                ApiResponse.success({ available: isAvailable }, 'Availability checked successfully')
            );
        } catch (error) {
            Logger.error('Check availability error:', error);
            next(error);
        }
    }

    static async getAvailableStaff(req, res, next) {
        try {
            const { date, time, duration } = req.query;

            if (!date || !time || !duration) {
                throw new AppError('Missing required parameters', 400);
            }

            const availableStaff = await Staff.getAvailableStaff(
                date,
                time,
                parseInt(duration)
            );

            res.json(
                ApiResponse.success(availableStaff, 'Available staff retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get available staff error:', error);
            next(error);
        }
    }

    static async getBookingStats(req, res, next) {
        try {
            // Only admin and staff can access stats
            if (req.user.role !== 'admin' && req.user.role !== 'staff') {
                throw new AppError('Access denied', 403);
            }

            const filters = {
                date_from: req.query.date_from,
                date_to: req.query.date_to
            };

            const stats = await Booking.getBookingStats(filters);

            res.json(
                ApiResponse.success(stats, 'Booking statistics retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get booking stats error:', error);
            next(error);
        }
    }
}

module.exports = BookingController;