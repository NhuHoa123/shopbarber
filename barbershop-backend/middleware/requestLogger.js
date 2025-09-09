const Logger = require('../utils/Logger');

const requestLogger = (req, res, next) => {
    const startTime = Date.now();

    // Override res.end to capture response time
    const originalEnd = res.end;
    res.end = function(...args) {
        const responseTime = Date.now() - startTime;
        Logger.http(req, res, responseTime);
        originalEnd.apply(res, args);
    };

    next();
};

module.exports = requestLogger;