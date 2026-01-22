import pino, { type LoggerOptions } from 'pino';

const isProduction = process.env.NODE_ENV === 'production';

const options: LoggerOptions = {
    level: process.env.LOG_LEVEL || 'info',
    base: {
        env: process.env.NODE_ENV,
    },
};

// If in production, we use standard pino (JSON). 
// If in development, we dynamically use pino-pretty for readability.
const logger = isProduction 
    ? pino(options) 
    : pino(options, require('pino-pretty')({ colorize: true }));

export default logger;