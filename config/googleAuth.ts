import { google } from 'googleapis';

const SCOPES = [ 'https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/spreadsheets' ];

// Use type casting (as string) to satisfy strict null checks
const auth = new google.auth.JWT({
	email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL as string,
	key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n') as string,
	scopes: SCOPES,
	// subject: 'shivams@skysun.pro'
});

export const drive = google.drive({ version: 'v3', auth });
export const sheets = google.sheets({ version: 'v4', auth });