import pino, { type LoggerOptions } from 'pino';

const options: LoggerOptions = {
	level: process.env.LOG_LEVEL || 'info',
	base: {
		env: process.env.NODE_ENV,
	},
	// If the condition is false, the 'transport' key won't exist at all.
	...(process.env.NODE_ENV !== 'production' && {
		transport: {
			target: 'pino-pretty',
			options: {
				colorize: true,
			},
		},
	}),
};

const logger = pino(options);

export default logger;