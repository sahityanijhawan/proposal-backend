import { google } from "googleapis";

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
    
    // Handle OPTIONS preflight
    if (req.method === "OPTIONS") return res.status(200).end();
    
    if (req.method !== "POST") return res.status(405).end();

    const { filename } = req.body;

    if (!filename) {
        return res.status(400).json({ error: "Filename required" });
    }

    const auth = new google.auth.GoogleAuth({
        credentials: {
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
            private_key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
        },
        scopes: ["https://www.googleapis.com/auth/drive"],
    });

    try {
        const drive = google.drive({ version: "v3", auth });

        // Escape single quotes in filename for the query
        const escapedFilename = filename.replace(/'/g, "\\'");

        console.log(`Searching for file: ${filename}`);

        const response = await drive.files.list({
            q: `name='${escapedFilename}' and '${process.env.GOOGLE_DRIVE_FOLDER_ID}' in parents and trashed=false`,
            fields: 'files(id, name, createdTime)',
            orderBy: 'createdTime desc',
            pageSize: 1,
            supportsAllDrives: true,
            includeItemsFromAllDrives: true,
        });

        const files = response.data.files;
        
        if (!files || files.length === 0) {
            console.error("File not found:", filename);
            return res.status(404).json({ 
                error: "File not found after upload",
                filename,
            });
        }

        const fileId = files[0]?.id;
        if (!fileId) {
            console.error("File found but missing id:", files[0]);
            return res.status(500).json({ 
                error: "File found but missing id",
                filename,
            });
        }
        console.log(`Found file: ${fileId}`);

        return res.status(200).json({ fileId });
    } catch (error) {
        console.error("Error finding uploaded file:", error);
        return res.status(500).json({ 
            error: "Failed to find file",
            details: error instanceof Error ? error.message : String(error)
        });
    }
}