import { sheets } from '../config/googleAuth.js';
import type { ProposalFormPayload } from '../utils/validate.js';
import { withRetry } from '../utils/retry.js';
import logger from '../utils/logger.js';

const SHEET_ID = process.env.GOOGLE_SHEET_ID;

export async function appendToGoogleSheets(
	data: ProposalFormPayload,
	usageLinks: string[],
	discountLinks: string[]
) {
	if (!SHEET_ID) {
		throw new Error("GOOGLE_SHEET_ID is not defined");
	}

	return withRetry(async () => {
		try {
			const rowValue = [
				new Date().toLocaleString(),
				data.first_name,
				data.last_name,
				data.phone,
				data.email,
				data.address,
				data.energy_consultant,
				data.utility_provider,
				data.rate_type,
				data.average_bill,
				data.system_addon,
				data.system_removal,
				usageLinks.join(', '),
				discountLinks.join(', '),
				data.proposal_notes
			];

			await sheets.spreadsheets.values.append({
				spreadsheetId: SHEET_ID,
				range: 'Sheet1!A:O',
				valueInputOption: 'USER_ENTERED',
				requestBody: {
					values: [rowValue],
				},
			});

			logger.info({ email: data.email }, "Lead successfully logged to Google Sheets");
		} catch (error) {
			logger.error({ error }, "Failed to append to Google Sheets");
			throw error;
		}
	});
}