import pino, { type LoggerOptions } from 'pino';
import pretty from 'pino-pretty';

const isProduction = process.env.NODE_ENV === 'production';

const options: LoggerOptions = {
    level: process.env.LOG_LEVEL || 'info',
    base: {
        env: process.env.NODE_ENV,
    },
};

// Create the stream based on the environment
const stream = isProduction 
    ? pino.destination(1) // Standard output for Vercel
    : pretty({ colorize: true }); // Pretty logs for local dev

const logger = pino(options, stream);

export default logger;