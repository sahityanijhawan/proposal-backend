## Solar Proposal Serverless Backend

### Setup
1. Create Google Service Account
2. Share Google Sheet + Drive folder with service account email
3. Set env variables
4. Deploy to Vercel / Render / Lambda

### Env Vars
- GOOGLE_CHAT_WEBHOOK_URL
- GOOGLE_SERVICE_ACCOUNT_EMAIL
- GOOGLE_PRIVATE_KEY
- GOOGLE_SHEET_ID
- GOOGLE_DRIVE_FOLDER_ID
- GOHIGHLEVEL_API_KEY (optional)

### Frontend
POST JSON to `/api/submit-lead`
