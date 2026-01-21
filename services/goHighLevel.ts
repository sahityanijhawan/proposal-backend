export async function sendToGHL(data: any, usageLinks: string[], discountLinks: string[]) {
    const WEBHOOK_URL = process.env.GHL_WEBHOOK_URL;

    if (!WEBHOOK_URL) {
        console.warn("GHL Webhook URL is missing in environment variables.");
        return;
    }

    const payload = {
        ...data,
        usage_info_link: usageLinks.join(', ') || "No file uploaded",
        discount_proof_link: discountLinks.join(', ') || "No file uploaded",
        submission_source: "Solar Lead Form - Node Backend",
        timestamp: new Date().toISOString()
    };

    try {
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

        console.log("✓ Successfully synced lead to GoHighLevel via fetch");
    } catch (error) {
        console.error("✗ GoHighLevel Sync Failed:", error);
    }
}