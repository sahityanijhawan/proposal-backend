import { Buffer } from "node:buffer";
import { z } from "zod";

export const uploadedFileSchema = z.object({
    fieldname: z.string(),
    originalFilename: z.string(),
    mimetype: z.string(),
    buffer: z.instanceof(Buffer),
    size: z.number()
});

export const proposalFormSchema = z.object({
    first_name: z.string().min(2),
    last_name: z.string().min(2),

    phone: z.string().min(10),
    email: z.string().email(),

    address: z.string().min(5),
    address_lat: z.string().min(1),
    address_lng: z.string().min(1),

    energy_consultant: z.string().min(1),
    consultant_phone: z.string().min(10),
    consultant_email: z.string().email(),

    utility_provider: z.string().min(1),
    rate_type: z.enum(["CARE", "NON-CARE"]),
    average_bill: z.string().min(1),

    system_addon: z.enum(["Yes", "No"]),
    system_removal: z.enum(["Yes", "No"]),

    proposal_notes: z.string().min(1),

    discount_type: z.enum([
        "none",
        "military",
        "first_responder",
        "referral",
        "other"
    ]),

    // Files (parsed separately)
    usage_info: z.array(uploadedFileSchema).optional(),
    discount_proof: z.array(uploadedFileSchema).optional(),
    status: z.string().optional()
}).refine(
    (data) => {
        if (data.discount_type !== "none") {
            return data.discount_proof && data.discount_proof.length > 0;
        }
        return true;
    },
    {
        message: "Proof of discount is required when a discount is selected",
        path: ["discount_proof"]
    }
);

export type ProposalFormPayload = z.infer<typeof proposalFormSchema>;