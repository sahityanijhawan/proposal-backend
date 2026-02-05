// import { drive } from '../config/googleAuth.js';
// import { Readable } from 'stream';
// import type { z } from 'zod';
// import  {proposalFormSchema} from '../utils/validate.js';
// import logger from '../utils/logger.js';
// import { withRetry } from '../utils/retry.js';

// type UploadedFile = z.infer<typeof proposalFormSchema>;

// const FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;

// export async function uploadToDrive(file: UploadedFile, leadName: string): Promise<string> {
// 	return withRetry(async () => {
// 		try {
// 			const response = await drive.files.create({
// 				requestBody: {
// 					name: `${leadName}_${file.originalFilename}`,
// 					parents: FOLDER_ID ? [FOLDER_ID] : [],
// 				},
// 				media: {
// 					mimeType: file.mimetype,
// 					body: Readable.from(file.buffer),
// 				},
// 				fields: 'id, webViewLink',
// 				supportsAllDrives: true
// 			});

// 			const fileId = response.data.id;

// 			// Make the file readable by anyone with the link
// 			await drive.permissions.create({
// 				fileId: fileId!,
// 				requestBody: {
// 					role: 'reader',
// 					type: 'anyone',
// 				},
// 				supportsAllDrives: true
// 			});

// 			logger.info({ fileId }, "File uploaded to Drive and permissions set");
// 			return response.data.webViewLink!;
// 		} catch (error) {
// 			logger.error({ error }, "Drive upload failed");
// 			throw error;
// 		}
// 	});
// }