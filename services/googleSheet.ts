import { sheets } from '../config/googleAuth.js';
import type { ProposalFormPayload } from '../utils/validate.js';
import { withRetry } from '../utils/retry.js';
import logger from '../utils/logger.js';

const SHEET_ID = process.env.GOOGLE_SHEET_ID;

/**
 * Ensures the "Leads" sheet exists. If not, creates it with bold headers.
 */
async function ensureSheetExists(spreadsheetId: string, sheetName: string) {
	const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
	const sheet = spreadsheet.data.sheets?.find(s => s.properties?.title === sheetName);

	if (!sheet) {
		const headers = [
			"Timestamp", "First Name", "Last Name", "Phone", "Email", "Address",
			"Latitude", "Longitude", "Map Link", "Consultant Name", "Consultant Phone",
			"Consultant Email", "Utility Provider", "Rate Type", "Average Bill",
			"System Add-on", "System Removal", "Discount Type", "Proposal Notes",
			"Usage Files", "Discount Proofs"
		];

		// 1. Create the new sheet
		const response = await sheets.spreadsheets.batchUpdate({
			spreadsheetId,
			requestBody: {
				requests: [{ addSheet: { properties: { title: sheetName } } }]
			}
		});

		// FIX: Extract sheetId with fallback to handle undefined
		const newSheetId = response.data.replies?.[0]?.addSheet?.properties?.sheetId ?? null;

		if (newSheetId === null) {
			throw new Error("Failed to create new sheet or retrieve sheetId");
		}

		// 2. Bold headers and set values
		// FIX: Casting the range object ensures it matches 'Schema$GridRange'
		await sheets.spreadsheets.batchUpdate({
			spreadsheetId,
			requestBody: {
				requests: [
					{
						repeatCell: {
							range: {
								sheetId: newSheetId,
								startRowIndex: 0,
								endRowIndex: 1,
								startColumnIndex: 0,
								endColumnIndex: headers.length
							},
							cell: {
								userEnteredFormat: {
									textFormat: { bold: true }
								}
							},
							fields: 'userEnteredFormat.textFormat.bold'
						}
					}
				]
			}
		});

		await sheets.spreadsheets.values.update({
			spreadsheetId,
			range: `${sheetName}!A1`,
			valueInputOption: 'USER_ENTERED',
			requestBody: {
				values: [headers]
			}
		});
	}
}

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
			const sheetName = "Leads";

			// Ensure the sheet exists before appending
			await ensureSheetExists(SHEET_ID, sheetName);

			const mapLink = data.address_lat ? `https://www.google.com/maps?q=${data.address_lat},${data.address_lng}` : "";

			const rowValue = [
				new Date().toISOString(),
				data.first_name || "",
				data.last_name || "",
				data.phone || "",
				data.email || "",
				data.address || "",
				data.address_lat || "",
				data.address_lng || "",
				mapLink,
				data.energy_consultant || "",
				data.consultant_phone || "",
				data.consultant_email || "",
				data.utility_provider || "",
				data.rate_type || "",
				data.average_bill || "",
				data.system_addon || "No",
				data.system_removal || "No",
				data.discount_type || "",
				data.proposal_notes || "",
				usageLinks.join("\n"),
				discountLinks.join("\n")
			];

			await sheets.spreadsheets.values.append({
				spreadsheetId: SHEET_ID,
				range: `${sheetName}!A1`, // Updated for 21 columns
				valueInputOption: 'USER_ENTERED',
				insertDataOption: 'INSERT_ROWS',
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