import { proposalFormSchema } from "../utils/validate.js";
import { sendToGoogleChat } from "../services/googleChat.js";
import { ZodError } from "zod";
import logger from "../utils/logger.js";
import { IncomingForm } from "formidable";
import { appendToGoogleSheets } from "../services/googleSheet.js";
import { sendToGHL } from "../services/goHighLevel.js";
import "../config/instrument.js";
import * as Sentry from "@sentry/node";

export const config = {
    api: {
        bodyParser: false
    }
};

function setCorsHeaders(req: any, res: any) {
    const origin = req.headers.origin;

    if (origin === process.env.FRONTEND_ORIGIN) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    }

    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
    );
    res.setHeader("Access-Control-Allow-Credentials", "true");
}

export default async function submitLead(req: any, res: any) {
    // Apply CORS headers FIRST
    setCorsHeaders(req, res);
  
    // Handle preflight request
    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }
  
    if (req.method !== "POST") {
        Sentry.logger.error('Method not allowed');
        return res.status(405).json({ error: "Method not allowed" });
    }

    const form = new IncomingForm({ multiples: true });

    await Sentry.startSpan({ name: "Submit the form" }, async () => {
        logger.info("Submitting lead... Setting CORS Headers");
        Sentry.logger.info('Submitting lead... Setting CORS Headers');
        try {
            logger.info("Parsing form data...");
            Sentry.logger.info('Parsing form data...');
            
            // Parse the incoming multipart/form-data
            const [fields, files] = await new Promise<[any, any]>((resolve, reject) => {
                form.parse(req, (err, fields, files) => {
                    if (err) reject(err);
                    resolve([fields, files]);
                });
            });

            logger.info("Form data parsed successfully");
            logger.info("Raw fields:", fields);

            // Helper function to safely parse JSON from formidable fields
            const parseJsonField = (field: any): any => {
                if (!field) return null;
                const value = Array.isArray(field) ? field[0] : field;
                if (typeof value === 'string') {
                    try {
                        return JSON.parse(value);
                    } catch (e) {
                        logger.error(`Failed to parse JSON: ${value}`);
                        return null;
                    }
                }
                return value;
            };

            // Parse URL arrays from JSON strings
            const usageLinks: string[] = parseJsonField(fields.usage_info_urls) || [];
            const discountLinks: string[] = parseJsonField(fields.discount_proof_urls) || [];

            logger.info({ usageLinks, discountLinks }, "Parsed file URLs");

            // Format the data to match your Zod schema
            const rawData: any = {};

            // Copy all non-URL fields
            Object.entries(fields).forEach(([key, value]) => {
                if (key !== 'usage_info_urls' && key !== 'discount_proof_urls') {
                    rawData[key] = Array.isArray(value) ? value[0] : value;
                }
            });

            // Add parsed URL arrays
            rawData.usage_info_urls = usageLinks;
            rawData.discount_proof_urls = discountLinks;

            logger.info("Validating data...");
            logger.info("Data to validate:", rawData);

            // Validate the parsed data
            const validatedData = proposalFormSchema.parse(rawData);
            logger.info({ email: validatedData.email }, "Lead validated successfully");

            logger.info("Syncing to all services in parallel...");
            Sentry.logger.info("Syncing to all services in parallel...");
            
            await Promise.all([
                sendToGoogleChat(validatedData, usageLinks, discountLinks),
                appendToGoogleSheets(validatedData, usageLinks, discountLinks),
                sendToGHL(validatedData, usageLinks, discountLinks)
            ]);
            
            return res.status(200).json({
                success: true, 
                message: "Lead submitted and notification sent" 
            });
        } catch (error) {
            logger.error({ error: error }, 'Error submitting lead');
            Sentry.logger.error("Error submitting lead", { reason: error });

            // Recording the error in Sentry
            Sentry.captureException(error);

            // 1. Check if it is a Validation Error (Zod)
            if (error instanceof ZodError) {
                return res.status(400).json({ 
                    error: "Invalid data", 
                    details: error.issues
                });
            }

            // 2. Handle standard Errors (like network failures)
            if (error instanceof Error) {
                return res.status(500).json({ 
                    error: "Internal server error", 
                    message: error.message
                });
            }

            // 3. Fallback for unexpected types (rare)
            return res.status(500).json({ 
                error: "Internal server error", 
                message: "An unknown error occurred" 
            });
        } finally {
            // CRITICAL: Force Sentry to send data before the lambda shuts down
            await Sentry.flush(2000);
        }
    });
}