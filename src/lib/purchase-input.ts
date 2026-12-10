import { z } from "zod";

export const PURCHASE_STATUSES = ["PENDING", "VERIFIED", "FAILED"] as const;

export const PurchaseInput = z.object({
  status: z.enum(PURCHASE_STATUSES).optional(),
  orderRef: z.string().trim().max(80).nullish(),
  // Broad place only (city or region) — never a name, phone or address.
  location: z
    .string()
    .trim()
    .max(60)
    .regex(/^[\p{L}\s.,'-]*$/u, "Location can only contain a city or region name")
    .nullish(),
  note: z.string().trim().max(300).nullish(),
});
