const fs = require('fs');
const path = require('path');

class Logger {
    constructor() {
        this.logDir = path.join(__dirname, '../logs');
        this.ensureLogDirectory();
    }

    ensureLogDirectory() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    formatMessage(level, message, meta = {}) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level: level.toUpperCase(),
            message,
            ...meta
        };
        return JSON.stringify(logEntry);
    }

    writeToFile(filename, message) {
        const logFile = path.join(this.logDir, filename);
        const logMessage = message + '\n';
        
        fs.appendFile(logFile, logMessage, (err) => {
            if (err) {
                console.error('Failed to write to log file:', err);
            }
        });
    }

    info(message, meta = {}) {
        const formattedMessage = this.formatMessage('info', message, meta);
        console.log(`ℹ️  ${formattedMessage}`);
        this.writeToFile('app.log', formattedMessage);
    }

    error(message, error = null, meta = {}) {
        const errorMeta = {
            ...meta,
            ...(error && {
                error: {
                    message: error.message,
                    stack: error.stack,
                    name: error.name
                }
            })
        };
        
        const formattedMessage = this.formatMessage('error', message, errorMeta);
        console.error(`❌ ${formattedMessage}`);
        this.writeToFile('error.log', formattedMessage);
    }

    warn(message, meta = {}) {
        const formattedMessage = this.formatMessage('warn', message, meta);
        console.warn(`⚠️  ${formattedMessage}`);
        this.writeToFile('app.log', formattedMessage);
    }

    debug(message, meta = {}) {
        if (process.env.NODE_ENV === 'development') {
            const formattedMessage = this.formatMessage('debug', message, meta);
            console.log(`🐛 ${formattedMessage}`);
            this.writeToFile('debug.log', formattedMessage);
        }
    }

    http(req, res, responseTime) {
        const message = `${req.method} ${req.originalUrl}`;
        const meta = {
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            responseTime: `${responseTime}ms`,
            userAgent: req.get('User-Agent'),
            ip: req.ip
        };

        const formattedMessage = this.formatMessage('http', message, meta);
        console.log(`🌐 ${formattedMessage}`);
        this.writeToFile('access.log', formattedMessage);
    }
}

// Create a singleton instance
const logger = new Logger();

module.exports = logger;