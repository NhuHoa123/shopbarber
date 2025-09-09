const { sql, getPool } = require('../config/database');
const bcrypt = require('bcrypt');

class User {
    constructor(data) {
        this.id = data.id;
        this.username = data.username;
        this.email = data.email;
        this.password = data.password;
        this.full_name = data.full_name;
        this.phone = data.phone;
        this.role = data.role || 'customer';
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    static async findById(id) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM Users WHERE id = @id');
            
            return result.recordset.length > 0 ? new User(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    static async findByEmail(email) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('email', sql.VarChar, email)
                .query('SELECT * FROM Users WHERE email = @email');
            
            return result.recordset.length > 0 ? new User(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    static async findByUsername(username) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('username', sql.VarChar, username)
                .query('SELECT * FROM Users WHERE username = @username');
            
            return result.recordset.length > 0 ? new User(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    static async create(userData) {
        try {
            const pool = getPool();
            const hashedPassword = await bcrypt.hash(userData.password, 10);
            
            const result = await pool.request()
                .input('username', sql.VarChar, userData.username)
                .input('email', sql.VarChar, userData.email)
                .input('password', sql.VarChar, hashedPassword)
                .input('full_name', sql.VarChar, userData.full_name)
                .input('phone', sql.VarChar, userData.phone)
                .input('role', sql.VarChar, userData.role || 'customer')
                .query(`
                    INSERT INTO Users (username, email, password, full_name, phone, role)
                    OUTPUT INSERTED.*
                    VALUES (@username, @email, @password, @full_name, @phone, @role)
                `);
            
            return new User(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    static async findAll(limit = 50, offset = 0) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('limit', sql.Int, limit)
                .input('offset', sql.Int, offset)
                .query(`
                    SELECT * FROM Users 
                    ORDER BY created_at DESC
                    OFFSET @offset ROWS
                    FETCH NEXT @limit ROWS ONLY
                `);
            
            return result.recordset.map(user => new User(user));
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
                    request.input(key, sql.VarChar, updateData[key]);
                }
            });

            if (fields.length === 0) {
                throw new Error('No fields to update');
            }

            const result = await request.query(`
                UPDATE Users 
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
                .query('DELETE FROM Users WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    async comparePassword(password) {
        return await bcrypt.compare(password, this.password);
    }

    toJSON() {
        const { password, ...userWithoutPassword } = this;
        return userWithoutPassword;
    }
}

module.exports = User;