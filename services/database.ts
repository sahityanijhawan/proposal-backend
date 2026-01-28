import { pool } from "../config/db.js";
import type { ProposalFormPayload } from "../utils/validate.js";
import logger from "../utils/logger.js";

export async function saveToDatabase(
    data: ProposalFormPayload,
    usageLinks: string[],
    discountLinks: string[]
) {
    const query = `INSERT INTO leads (
        first_name, last_name, phone, email, address, address_lat, address_lng, energy_consultant, consultant_phone, consultant_email, utility_provider, rate_type, average_bill, system_addon, system_removal, usage_info_files, discount_type, discount_proof_files, proposal_notes, created_at, map_link, status
    ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, NOW(), $22, $23
    )`;

    const mapLink = data.address_lat ? `https://www.google.com/maps?q=${data.address_lat},${data.address_lng}` : null;

    const values = [
        data.first_name,
        data.last_name,
        data.phone,
        data.email,
        data.address,
        data.address_lat,
        data.address_lng,
        data.energy_consultant,
        data.consultant_phone,
        data.consultant_email,
        data.utility_provider,
        data.rate_type,
        data.average_bill,
        data.system_addon || 'No',
        data.system_removal || 'No',
        JSON.stringify(data.usage_info),
        data.discount_type,
        JSON.stringify(data.discount_proof),
        data.proposal_notes,
        mapLink,
        'pending'
    ];

    try {
        const res = await pool.query(query, values);
        logger.info({ leadId: res.rows[0].id }, "Lead saved to database successfully");
        return res.rows[0].id;
    } catch (err) {
        logger.error({err}, "Database Insert Error");
        throw err;
    }
}