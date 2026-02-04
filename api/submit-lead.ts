import { proposalFormSchema } from "../utils/validate.js";
import { sendToGoogleChat } from "../services/googleChat.js";
import { ZodError } from "zod";
import logger from "../utils/logger.js";
import { IncomingForm } from "formidable";
import fs from 'fs';
import { uploadToDrive } from "../services/googleDrive.js";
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
    logger.info("Submitting lead 1... Setting CORS Headers");
    Sentry.logger.info('Submitting lead 1...');
    // Apply CORS headers FIRST
    setCorsHeaders(req, res);

    logger.info("Submitting lead 2...");
    Sentry.logger.info('Submitting lead 2...');
  
    // Handle preflight request
    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }
  
    if (req.method !== "POST") {
        Sentry.logger.error('Method not allowed');
        return res.status(405).json({ error: "Method not allowed" });
    }

    logger.info("Submitting lead 3...");
    Sentry.logger.info('Submitting lead 3...');

    const form = new IncomingForm({ multiples: true });

    logger.info("Submitting lead 4...");
    Sentry.logger.info('Submitting lead 4...');
    return await Sentry.withIsolationScope(async () => {
        try {
            // Parse the incoming multipart/form-data
            const [fields, files] = await new Promise<[any, any]>((resolve, reject) => {
                form.parse(req, (err, fields, files) => {
                    if (err) reject(err);
                    resolve([fields, files]);
                });
            });

            // Format the data to match your Zod schema
            const rawData = {
                ...Object.fromEntries(
                    Object.entries(fields).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])
                ),
                usage_info: formatFiles(files.usage_info),
                discount_proof: formatFiles(files.discount_proof)
            };

            // Validate the parsed data
            const validatedData = proposalFormSchema.parse(rawData);
            logger.info({ email: validatedData.email }, "Lead validated successfully");

            const leadFullName = `${validatedData.first_name}_${validatedData.last_name}`;

            // 1. Upload Usage Files
            logger.info("Uploading files to Google Drive...");
            Sentry.logger.info('Uploading files to Google Drive...');
            const usageLinks = await Promise.all(
                (validatedData.usage_info ?? []).map(file => uploadToDrive(file, leadFullName))
            );

            // Upload Discount Proof Files
            const discountLinks = await Promise.all(
                (validatedData.discount_proof ?? []).map(file => uploadToDrive(file, leadFullName))
            );
            logger.info({ usageLinks, discountLinks }, "All files uploaded successfully");

            logger.info("Syncing to all services in parallel...");
            Sentry.logger.info("Syncing to all services in parallel...");                                       
            await Sentry.startSpan({ name: "External Services Sync" }, async () => {
                await Promise.all([
                    // sendToGoogleChat(validatedData, usageLinks, discountLinks),
                    appendToGoogleSheets(validatedData, usageLinks, discountLinks),
                    // sendToGHL(validatedData, usageLinks, discountLinks)
                ]);
            });

            // 2. Send to Google Chat with Retry logic
            /* logger.info("Sending data to Google Chat...");
            await sendToGoogleChat(validatedData, usageLinks, discountLinks);

            // 3. Log to Google Sheets
            logger.info("Adding data to Google Sheet...");
            await appendToGoogleSheets(validatedData, usageLinks, discountLinks);

            // 4. Sync to GoHighLevel CRM
            logger.info("Syncing to GoHighLevel CRM...");
            await sendToGHL(validatedData, usageLinks, discountLinks); */
            
            return res.status(200).json({
                success: true, 
                message: "Lead submitted and notification sent" 
            });
        } catch (error) {
            console.error('Error submitting lead:', error);
            logger.error({ error: error }, 'Error submitting lead');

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


// Helper to convert formidable files to your Zod Buffer schema
function formatFiles(fileOrArray: any) {
    if (!fileOrArray) return [];
    const files = Array.isArray(fileOrArray) ? fileOrArray : [fileOrArray];
    return files.map(file => ({
        fieldname: file.fieldName || "",
        originalFilename: file.originalFilename || "",
        mimetype: file.mimetype || "",
        buffer: fs.readFileSync(file.filepath),
        size: file.size
    }));
}