import { z } from "zod";

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable(),
  quantity: z.number().int().min(1).max(99),
}).strict();

export const cartItemsSchema = z.array(cartItemSchema).min(1).max(50);

export const checkoutSchema = z.object({
  items: cartItemsSchema,
  trackingToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  fullName: z.string().trim().min(2).max(160),
  primaryPhone: z.string().regex(/^(?:\+213[567]\d{8}|0[567]\d{8})$/),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).optional(),
  wilayaId: z.string().uuid(),
  municipalityId: z.string().uuid(),
  deliveryMethod: z.enum(["HOME", "YALIDINE_OFFICE"]),
  pickupLocationId: z.string().uuid().nullable(),
  detailedAddress: z.string().trim().max(500).nullable(),
  customerNotes: z.string().trim().max(1000).nullable().optional(),
}).strict().superRefine((data, context) => {
  if (data.deliveryMethod === "HOME") {
    if (!data.detailedAddress || data.detailedAddress.length < 5 || data.pickupLocationId !== null) {
      context.addIssue({ code: "custom", path: ["detailedAddress"], message: "A home address is required." });
    }
  } else if (data.pickupLocationId === null || data.detailedAddress !== null) {
    context.addIssue({ code: "custom", path: ["pickupLocationId"], message: "Select an office pickup location." });
  }
});

export type CartItemInput = z.infer<typeof cartItemSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;