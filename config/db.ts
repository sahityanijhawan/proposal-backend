import pg from 'pg';
import logger from '../utils/logger.js';

const { Pool } = pg;

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // For Production: Add SSL
    // ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

pool.on('error', (err) => {
    logger.error({err}, "Unexpected error on idle client");
});