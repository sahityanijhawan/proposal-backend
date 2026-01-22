import type { ProposalFormPayload } from "../utils/validate.js";
import { withRetry } from "../utils/retry.js";
import logger from "../utils/logger.js";

// You should store this in your .env file and access it via a config file
const GOOGLE_CHAT_WEBHOOK_URL = `https://chat.googleapis.com/v1/spaces/${process.env.GOOGLE_CHAT_SPACE_ID}/messages?key=${process.env.GOOGLE_CHAT_KEY}&token=${process.env.GOOGLE_CHAT_TOKEN}`;

export async function sendToGoogleChat(
    data: ProposalFormPayload,
    usageLinks: string[] = [],
    discountLinks: string[] = []
) {
    if (!GOOGLE_CHAT_WEBHOOK_URL) {
        throw new Error("GOOGLE_CHAT_WEBHOOK_URL is not defined in environment variables");
    }

    // Format the message as per your original template
    let message = `*New Solar Lead Received*\n`;
    message += `--------------------------------\n`;
    message += `*Name:* ${data.first_name} ${data.last_name}\n`;
    message += `*Phone:* ${data.phone}\n`;
    message += `*Email:* ${data.email}\n`;
    message += `*Address:* ${data.address}\n`;

    if (data.address_lat && data.address_lng) {
        message += `*Map:* https://www.google.com/maps?q=${data.address_lat},${data.address_lng}\n`;
    }

    message += `\n*Consultant Info:*\n`;
    message += `*Name:* ${data.energy_consultant}\n`;
    message += `*Phone:* ${data.consultant_phone}\n`;
    message += `*Email:* ${data.consultant_email}\n`;

    message += `\n*Energy Profile:*\n`;
    message += `*Utility:* ${data.utility_provider}\n`;
    message += `*Rate:* ${data.rate_type}\n`;
    message += `*Avg Bill:* $${data.average_bill}\n`;

    message += `\n*System Details:*\n`;
    message += `*Add-on:* ${data.system_addon}\n`;
    message += `*Removal:* ${data.system_removal}\n`;

    message += `\n*Files:*\n`;
    if (usageLinks.length > 0) {
        message += `📄 *Usage Files:*\n${usageLinks.map(link => "• " + link).join("\n")}\n`;
    } else {
        message += `📄 *Usage Files:* None\n`;
    }

    if (discountLinks.length > 0) {
        message += `\n💳 *Discount Proofs:*\n${discountLinks.map(link => "• " + link).join("\n")}\n`;
    } else {
        message += `\n💳 *Discount Proofs:* None\n`;
    }

    message += `\n*Notes:* ${data.proposal_notes || "None"}\n`;
    message += `--------------------------------\n`;

    const payload = { text: message };

    logger.info({gChatMessage: payload}, "G-Chat message:");

    // Used the retry wrapper to handle transient failures or rate limits (1 req/sec)
    return withRetry(async () => {
        const response = await fetch(GOOGLE_CHAT_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        logger.info({ leadName: `${data.first_name} ${data.last_name}` }, "Successfully sent notification to Google Chat");

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Google Chat API error (${response.status}): ${errorText}`);
        }

        return response.json();
    });
}