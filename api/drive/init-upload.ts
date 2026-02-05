import { google } from "googleapis";
import { Readable } from "stream";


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

export default async function handler(req: any, res: any) {
    setCorsHeaders(req, res);
    if (req.method === "OPTIONS") return res.status(200).end();
    if (req.method !== "POST") return res.status(405).end();

    const { filename, mimeType } = req.body;

    const auth = new google.auth.GoogleAuth({
        credentials: {
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
            private_key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
        },
        scopes: ["https://www.googleapis.com/auth/drive"],
    });

    try {
        const authClient = await auth.getClient();

        const initResponse = await authClient.request({
            method: "POST",
            url: "https://www.googleapis.com/upload/drive/v3/files",
            params: {
                uploadType: "resumable",
                supportsAllDrives: true,
            },
            headers: {
                "X-Upload-Content-Type": mimeType,
                "Content-Type": "application/json",
            },
            data: {
                name: filename,
                mimeType,
                parents: [process.env.GOOGLE_DRIVE_FOLDER_ID!],
            },
        });

        const headers = initResponse.headers;
        
        // 🔥 Use .get() method for Headers object
        const uploadUrl = (headers as any).get('location') || (headers as any).get('Location');

        if (!uploadUrl || typeof uploadUrl !== 'string') {
            console.error("No resumable upload URL returned");
            return res.status(500).json({ 
                error: "No upload URL returned",
            });
        }

        console.log("✅ Resumable upload URL:", uploadUrl);

        return res.status(200).json({
            uploadUrl,
        });
    } catch (error) {
        console.error("Error initializing resumable upload:", error);
        return res.status(500).json({ 
            error: "Failed to initialize upload",
            details: error instanceof Error ? error.message : String(error)
        });
    }
}