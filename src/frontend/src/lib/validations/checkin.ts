import { z } from "zod"

export const uploadIdSchema = z
  .object({
    idType: z.enum(['FAYDA', 'PASSPORT'], {
      required_error: 'Please select an ID type (Fayda or Passport)',
      invalid_type_error: 'Please select an ID type (Fayda or Passport)',
    }),
    idCode: z.string().trim().min(1, 'Please enter the ID number'),
  })
  .superRefine((data, ctx) => {
    if (data.idType === 'FAYDA') {
      if (!data.idCode || data.idCode.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Please enter the 16-digit Fayda number',
          path: ['idCode'],
        });
      } else if (!/^\d{16}$/.test(data.idCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Fayda ID must be exactly 16 digits (numbers only)',
          path: ['idCode'],
        });
      }
    } else if (data.idType === 'PASSPORT') {
      if (!data.idCode || data.idCode.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Please enter the 9-character Passport number',
          path: ['idCode'],
        });
      } else if (!/^[A-Za-z0-9]{9}$/.test(data.idCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Passport ID must be exactly 9 alphanumeric characters (e.g. EP1234567)',
          path: ['idCode'],
        });
      }
    }
  });

export type UploadIdFormData = z.infer<typeof uploadIdSchema>;

export const folioSchema = z.object({
  category: z.enum(["RESTAURANT", "MINIBAR", "LAUNDRY", "SPA", "OTHER", "EXTRA"], {
    required_error: "Category is required",
    invalid_type_error: "Category is required",
  }),
  description: z.string().trim().min(1, "Description is required"),
  unitPrice: z
    .string()
    .trim()
    .min(1, "Unit price is required")
    .refine((val) => !isNaN(Number(val)), "Must be a valid number")
    .refine((val) => Number(val) > 0, "Price must be greater than 0")
    .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), "Price cannot exceed 2 decimal places"),
  quantity: z
    .string()
    .trim()
    .min(1, "Quantity is required")
    .refine((val) => !isNaN(Number(val)), "Must be a valid number")
    .refine((val) => Number(val) >= 1, "Quantity must be at least 1")
    .refine((val) => Number.isInteger(Number(val)), "Quantity must be a whole number"),
})

export type FolioFormData = z.infer<typeof folioSchema>

export const paymentMethodModalSchema = z.object({
  method: z.enum(['CASH', 'CARD_POS', 'TELEBIRR', 'BANK_TRANSFER', 'CHAPA'], {
    required_error: 'Payment method is required',
  }),
  amount: z
    .string()
    .min(1, 'Received amount is required')
    .refine((val) => /^\d+(\.\d{1,2})?$/.test(val.trim()), {
      message: 'Amount cannot exceed 2 decimal places',
    })
    .transform((val) => Number(val))
    .refine((val) => !isNaN(val) && val > 0, {
      message: 'Received amount must be greater than 0',
    }),
  remark: z.string().optional(),
});

export type PaymentMethodModalFormData = z.infer<typeof paymentMethodModalSchema>;
