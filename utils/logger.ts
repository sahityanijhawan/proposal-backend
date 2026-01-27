import * as pino from 'pino';
import pretty from 'pino-pretty';
import path from 'path';
import fs from 'fs';

const isProduction = process.env.NODE_ENV === 'production';

const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
}

const logFilePath = path.join(logDir, 'app.log');

const options: pino.LoggerOptions = {
    level: process.env.LOG_LEVEL || 'info',
    base: {
        env: process.env.NODE_ENV,
    },
};

const streams = [
    {
        // Create the stream based on the environment
        stream: isProduction 
        ? pino.destination(1) // Standard output for Vercel
        : pretty({ colorize: true }) // Pretty logs for local dev
    },
    {
        stream: pino.destination({
            dest: logFilePath,
            minLength: 4096, // Buffer before writing for better performance
            sync: false      // Asynchronous logging to avoid blocking the main thread
        })
    }
];

const logger = pino.default(options, pino.multistream(streams));

// Handle graceful shutdown to flush the log buffer
const finalHandler = (err: any, event: string) => {
    logger.info(`${event} caught`);
    if (err) logger.error(err, 'error caused exit');
    logger.flush(() => {
        process.exit(err ? 1 : 0);
    });
};

process.on('uncaughtException', (err) => finalHandler(err, 'uncaughtException'));
process.on('unhandledRejection', (err) => finalHandler(err as Error, 'unhandledRejection'));

export default logger;