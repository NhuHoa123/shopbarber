const { sql, getPool } = require('../config/database');

class Booking {
    constructor(data) {
        this.id = data.id;
        this.user_id = data.user_id;
        this.service_id = data.service_id;
        this.staff_id = data.staff_id;
        this.booking_date = data.booking_date;
        this.booking_time = data.booking_time;
        this.status = data.status;
        this.notes = data.notes;
        this.total_price = data.total_price;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    static async findById(id) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT b.*, 
                           u.full_name as customer_name, u.phone as customer_phone,
                           s.name as service_name, s.duration as service_duration,
                           st.full_name as staff_name
                    FROM Bookings b
                    LEFT JOIN Users u ON b.user_id = u.id
                    LEFT JOIN Services s ON b.service_id = s.id
                    LEFT JOIN Staff st ON b.staff_id = st.id
                    WHERE b.id = @id
                `);
            
            return result.recordset.length > 0 ? new Booking(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    static async findAll(filters = {}) {
        try {
            const pool = getPool();
            let query = `
                SELECT b.*, 
                       u.full_name as customer_name, u.phone as customer_phone,
                       s.name as service_name, s.duration as service_duration,
                       st.full_name as staff_name
                FROM Bookings b
                LEFT JOIN Users u ON b.user_id = u.id
                LEFT JOIN Services s ON b.service_id = s.id
                LEFT JOIN Staff st ON b.staff_id = st.id
                WHERE 1=1
            `;
            const request = pool.request();

            if (filters.user_id) {
                query += ' AND b.user_id = @user_id';
                request.input('user_id', sql.Int, filters.user_id);
            }

            if (filters.staff_id) {
                query += ' AND b.staff_id = @staff_id';
                request.input('staff_id', sql.Int, filters.staff_id);
            }

            if (filters.status) {
                query += ' AND b.status = @status';
                request.input('status', sql.VarChar, filters.status);
            }

            if (filters.date_from) {
                query += ' AND b.booking_date >= @date_from';
                request.input('date_from', sql.Date, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND b.booking_date <= @date_to';
                request.input('date_to', sql.Date, filters.date_to);
            }

            query += ' ORDER BY b.booking_date DESC, b.booking_time DESC';

            const result = await request.query(query);
            return result.recordset.map(booking => new Booking(booking));
        } catch (error) {
            throw error;
        }
    }

    static async create(bookingData) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('user_id', sql.Int, bookingData.user_id)
                .input('service_id', sql.Int, bookingData.service_id)
                .input('staff_id', sql.Int, bookingData.staff_id)
                .input('booking_date', sql.Date, bookingData.booking_date)
                .input('booking_time', sql.Time, bookingData.booking_time)
                .input('status', sql.VarChar, bookingData.status || 'pending')
                .input('notes', sql.Text, bookingData.notes || '')
                .input('total_price', sql.Decimal, bookingData.total_price)
                .query(`
                    INSERT INTO Bookings (user_id, service_id, staff_id, booking_date, booking_time, status, notes, total_price)
                    OUTPUT INSERTED.*
                    VALUES (@user_id, @service_id, @staff_id, @booking_date, @booking_time, @status, @notes, @total_price)
                `);
            
            return new Booking(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    async update(updateData) {
        try {
            const pool = getPool();
            const fields = [];
            const request = pool.request().input('id', sql.Int, this.id);

            Object.keys(updateData).forEach(key => {
                if (updateData[key] !== undefined && key !== 'id') {
                    fields.push(`${key} = @${key}`);
                    
                    if (key === 'user_id' || key === 'service_id' || key === 'staff_id') {
                        request.input(key, sql.Int, updateData[key]);
                    } else if (key === 'booking_date') {
                        request.input(key, sql.Date, updateData[key]);
                    } else if (key === 'booking_time') {
                        request.input(key, sql.Time, updateData[key]);
                    } else if (key === 'total_price') {
                        request.input(key, sql.Decimal, updateData[key]);
                    } else {
                        request.input(key, sql.VarChar, updateData[key]);
                    }
                }
            });

            if (fields.length === 0) {
                throw new Error('No fields to update');
            }

            const result = await request.query(`
                UPDATE Bookings 
                SET ${fields.join(', ')}, updated_at = GETDATE()
                OUTPUT INSERTED.*
                WHERE id = @id
            `);

            if (result.recordset.length > 0) {
                Object.assign(this, result.recordset[0]);
                return this;
            }
            return null;
        } catch (error) {
            throw error;
        }
    }

    async delete() {
        try {
            const pool = getPool();
            await pool.request()
                .input('id', sql.Int, this.id)
                .query('DELETE FROM Bookings WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    static async checkAvailability(staffId, date, time, duration) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('staff_id', sql.Int, staffId)
                .input('booking_date', sql.Date, date)
                .input('booking_time', sql.Time, time)
                .input('end_time', sql.Time, new Date(new Date(`1970-01-01 ${time}`).getTime() + duration * 60000).toTimeString().slice(0, 8))
                .query(`
                    SELECT COUNT(*) as conflict_count
                    FROM Bookings b
                    JOIN Services s ON b.service_id = s.id
                    WHERE b.staff_id = @staff_id 
                    AND b.booking_date = @booking_date
                    AND b.status NOT IN ('cancelled', 'completed')
                    AND (
                        (b.booking_time <= @booking_time AND DATEADD(MINUTE, s.duration, CAST(b.booking_time AS DATETIME)) > @booking_time)
                        OR
                        (b.booking_time < @end_time AND b.booking_time >= @booking_time)
                    )
                `);
            
            return result.recordset[0].conflict_count === 0;
        } catch (error) {
            throw error;
        }
    }

    static async getBookingStats(filters = {}) {
        try {
            const pool = getPool();
            let query = `
                SELECT 
                    COUNT(*) as total_bookings,
                    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_bookings,
                    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_bookings,
                    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_bookings,
                    SUM(CASE WHEN status = 'completed' THEN total_price ELSE 0 END) as total_revenue
                FROM Bookings
                WHERE 1=1
            `;
            const request = pool.request();

            if (filters.date_from) {
                query += ' AND booking_date >= @date_from';
                request.input('date_from', sql.Date, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND booking_date <= @date_to';
                request.input('date_to', sql.Date, filters.date_to);
            }

            const result = await request.query(query);
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Booking;