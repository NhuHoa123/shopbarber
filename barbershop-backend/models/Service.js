const { sql, getPool } = require('../config/database');

class Service {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.description = data.description;
        this.price = data.price;
        this.duration = data.duration;
        this.category = data.category;
        this.is_active = data.is_active;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    static async findById(id) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM Services WHERE id = @id');
            
            return result.recordset.length > 0 ? new Service(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    static async findAll(filters = {}) {
        try {
            const pool = getPool();
            let query = 'SELECT * FROM Services WHERE 1=1';
            const request = pool.request();

            if (filters.category) {
                query += ' AND category = @category';
                request.input('category', sql.VarChar, filters.category);
            }

            if (filters.is_active !== undefined) {
                query += ' AND is_active = @is_active';
                request.input('is_active', sql.Bit, filters.is_active);
            }

            if (filters.min_price) {
                query += ' AND price >= @min_price';
                request.input('min_price', sql.Decimal, filters.min_price);
            }

            if (filters.max_price) {
                query += ' AND price <= @max_price';
                request.input('max_price', sql.Decimal, filters.max_price);
            }

            query += ' ORDER BY name ASC';

            const result = await request.query(query);
            return result.recordset.map(service => new Service(service));
        } catch (error) {
            throw error;
        }
    }

    static async create(serviceData) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('name', sql.VarChar, serviceData.name)
                .input('description', sql.Text, serviceData.description)
                .input('price', sql.Decimal, serviceData.price)
                .input('duration', sql.Int, serviceData.duration)
                .input('category', sql.VarChar, serviceData.category)
                .input('is_active', sql.Bit, serviceData.is_active !== undefined ? serviceData.is_active : true)
                .query(`
                    INSERT INTO Services (name, description, price, duration, category, is_active)
                    OUTPUT INSERTED.*
                    VALUES (@name, @description, @price, @duration, @category, @is_active)
                `);
            
            return new Service(result.recordset[0]);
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
                    
                    if (key === 'price') {
                        request.input(key, sql.Decimal, updateData[key]);
                    } else if (key === 'duration') {
                        request.input(key, sql.Int, updateData[key]);
                    } else if (key === 'is_active') {
                        request.input(key, sql.Bit, updateData[key]);
                    } else {
                        request.input(key, sql.VarChar, updateData[key]);
                    }
                }
            });

            if (fields.length === 0) {
                throw new Error('No fields to update');
            }

            const result = await request.query(`
                UPDATE Services 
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
                .query('DELETE FROM Services WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    static async getCategories() {
        try {
            const pool = getPool();
            const result = await pool.request()
                .query('SELECT DISTINCT category FROM Services WHERE is_active = 1 ORDER BY category');
            
            return result.recordset.map(row => row.category);
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Service;