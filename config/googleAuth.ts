import { google } from "googleapis";

const SCOPES = [
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/spreadsheets",
];

// 🔴 HARD FAIL EARLY (no silent crashes)
if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) {
  throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_EMAIL");
}

if (!process.env.GOOGLE_PRIVATE_KEY) {
  throw new Error("Missing GOOGLE_PRIVATE_KEY");
}

// ✅ Proper newline restore (Node-safe)
const privateKey = process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n");

const auth = new google.auth.JWT({
  email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: privateKey,
  scopes: SCOPES,
});

export const drive = google.drive({
  version: "v3",
  auth,
});

export const sheets = google.sheets({
  version: "v4",
  auth,
});
