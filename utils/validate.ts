import { z } from "zod";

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

  // ✅ Google Drive URLs (NEW)
  usage_info_urls: z.array(z.string().url()).optional(),
  discount_proof_urls: z.array(z.string().url()).optional()
})
.refine(
  (data) => {
    if (data.discount_type !== "none") {
      return (
        data.discount_proof_urls &&
        data.discount_proof_urls.length > 0
      );
    }
    return true;
  },
  {
    message: "Proof of discount is required when a discount is selected",
    path: ["discount_proof_urls"]
  }
);

export type ProposalFormPayload = z.infer<typeof proposalFormSchema>;
