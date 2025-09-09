class ApiResponse {
    static success(data = null, message = 'Success', statusCode = 200) {
        return {
            success: true,
            statusCode,
            message,
            data,
            timestamp: new Date().toISOString()
        };
    }

    static error(message = 'Internal Server Error', statusCode = 500, errors = null) {
        return {
            success: false,
            statusCode,
            message,
            errors,
            timestamp: new Date().toISOString()
        };
    }

    static validationError(errors, message = 'Validation Error') {
        return {
            success: false,
            statusCode: 400,
            message,
            errors,
            timestamp: new Date().toISOString()
        };
    }

    static unauthorized(message = 'Unauthorized') {
        return {
            success: false,
            statusCode: 401,
            message,
            timestamp: new Date().toISOString()
        };
    }

    static forbidden(message = 'Forbidden') {
        return {
            success: false,
            statusCode: 403,
            message,
            timestamp: new Date().toISOString()
        };
    }

    static notFound(message = 'Resource not found') {
        return {
            success: false,
            statusCode: 404,
            message,
            timestamp: new Date().toISOString()
        };
    }

    static paginated(data, pagination, message = 'Success') {
        return {
            success: true,
            statusCode: 200,
            message,
            data,
            pagination: {
                page: pagination.page,
                limit: pagination.limit,
                total: pagination.total,
                totalPages: Math.ceil(pagination.total / pagination.limit),
                hasNext: pagination.page < Math.ceil(pagination.total / pagination.limit),
                hasPrev: pagination.page > 1
            },
            timestamp: new Date().toISOString()
        };
    }
}

module.exports = ApiResponse;