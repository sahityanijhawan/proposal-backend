import logger from "../utils/logger.js";

export async function sendToGHL(data: any, usageLinks: string[], discountLinks: string[]) {
    const WEBHOOK_URL = process.env.GHL_WEBHOOK_URL;

    if (!WEBHOOK_URL) {
        logger.warn("GHL Webhook URL is missing in environment variables.");
        return;
    }

    try {
        // 1. Create a clean payload from the data
        const ghlPayload = { ...data };

        // 2. Remove raw file/buffer objects to prevent "413 Request Entity Too Large"
        // These fields often contain the actual binary data which causes the crash
        if (ghlPayload.discount_proof) delete ghlPayload.discount_proof;
        if (ghlPayload.usage_info) delete ghlPayload.usage_info;

        // 3. Add the public URLs and status flags (similar to your old client-side script)
        const payload = {
            ...ghlPayload,
            has_usage_info: usageLinks.length > 0 ? "Yes" : "No",
            usage_info_link: usageLinks.join(', ') || "No file uploaded",
            has_discount_proof: discountLinks.length > 0 ? "Yes" : "No",
            discount_proof_link: discountLinks.join(', ') || "No file uploaded",
            submission_source: "Solar Lead Form - Node Backend",
            timestamp: new Date().toISOString()
        };

        logger.info({payload}, "GoHighLevel Payload:");
        // 4. Send the cleaned JSON payload to the GHL Webhook
        const response = await fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`GHL Webhook responded with status: ${response.status} - ${errorText}`);
        }

        logger.info("✓ Successfully synced lead to GoHighLevel");
    } catch (error) {
        // Calculate size for logging to help troubleshoot if it ever fails again
        const payloadString = JSON.stringify(data);
        const sizeInKb = Buffer.byteLength(payloadString) / 1024;
        logger.error({error}, `✗ GoHighLevel Sync Failed (Approx. Size: ${sizeInKb.toFixed(2)} KB):`);
    }
}