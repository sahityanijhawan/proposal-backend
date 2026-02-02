import { pool } from "../config/db.js";
import type { ProposalFormPayload } from "../utils/validate.js";
import logger from "../utils/logger.js";

export async function saveToDatabase(
    data: ProposalFormPayload,
    usageLinks: string[],
    discountLinks: string[]
) {
    const query = `INSERT INTO leads (
        first_name, last_name, phone, email, address, address_lat, address_lng, energy_consultant,consultant_phone, consultant_email, utility_provider, rate_type, average_bill, system_addon, system_removal, usage_info_files, discount_type, discount_proof_files, proposal_notes, created_at, map_link, status
    ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
    ) RETURNING id`;

    const mapLink = data.address_lat ? `https://www.google.com/maps?q=${data.address_lat},${data.address_lng}` : null;

    const values = [
        data.first_name,        // $1
        data.last_name,         // $2
        data.phone,             // $3
        data.email,             // $4
        data.address,           // $5
        data.address_lat,       // $6
        data.address_lng,       // $7
        data.energy_consultant, // $8
        data.consultant_phone,  // $9
        data.consultant_email,  // $10
        data.utility_provider,  // $11
        data.rate_type,         // $12
        data.average_bill,      // $13
        data.system_addon || 'No', // $14
        data.system_removal || 'No', // $15
        JSON.stringify(usageLinks), // $16 (Use the links from S3/Storage, not the raw buffer)
        data.discount_type,     // $17
        JSON.stringify(discountLinks), // $18 (Use the links from S3/Storage)
        data.proposal_notes,    // $19
        new Date(),             // $20 (created_at)
        mapLink,                // $21
        'pending'               // $22 (status)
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

export async function updateStatus(leadId: string, status: string) {
    const query = `UPDATE leads SET status = $1 WHERE id = $2 RETURNING id`;
    const values = [status, leadId];
    const res = await pool.query(query, values);
    logger.info({ leadId, status }, "Status updated successfully");
    return res.rows[0].id;
}