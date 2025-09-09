class AppError extends Error {
    constructor(message, statusCode = 500, isOperational = true) {
        super(message);
        
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = isOperational;
        
        Error.captureStackTrace(this, this.constructor);
    }

    static badRequest(message = 'Bad Request') {
        return new AppError(message, 400);
    }

    static unauthorized(message = 'Unauthorized') {
        return new AppError(message, 401);
    }

    static forbidden(message = 'Forbidden') {
        return new AppError(message, 403);
    }

    static notFound(message = 'Not Found') {
        return new AppError(message, 404);
    }

    static conflict(message = 'Conflict') {
        return new AppError(message, 409);
    }

    static unprocessableEntity(message = 'Unprocessable Entity') {
        return new AppError(message, 422);
    }

    static tooManyRequests(message = 'Too Many Requests') {
        return new AppError(message, 429);
    }

    static internalServerError(message = 'Internal Server Error') {
        return new AppError(message, 500);
    }

    static serviceUnavailable(message = 'Service Unavailable') {
        return new AppError(message, 503);
    }
}

module.exports = AppError;