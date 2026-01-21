import pRetry from "p-retry";

export async function withRetry<T>(fn: () => Promise<T>) {
    return pRetry(fn, {
        retries: 3,
        minTimeout: 1000,
        factor: 2
    });
}