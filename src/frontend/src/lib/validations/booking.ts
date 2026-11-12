import { z } from "zod"


export const newGuestSchema = z
  .object({
    fullName: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name is too long"),
    phone: z
      .string()
      .min(7, "Phone number must be at least 7 digits")
      .regex(
        /^(\+251|0)\d{9}$/,
        "Enter a valid phone number (e.g. +251911234567 or 0911234567)"
      ),
    email: z
      .string()
      .max(100, "Email is too long")
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("")),
    idType: z.enum(["FAYDA", "PASSPORT"] as const).optional(),
    idCode: z.string().max(50, "ID Code is too long").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.idType && !data.idCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "ID Code is required when ID Type is selected",
        path: ["idCode"],
      })
    }
    if (data.idCode && !data.idType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "ID Type is required when ID Code is entered",
        path: ["idType"],
      })
    }
    if (data.idType === "FAYDA" && data.idCode) {
      if (!/^\d{16}$/.test(data.idCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Fayda ID must be exactly 16 digits",
          path: ["idCode"],
        })
      }
    }
    if (data.idType === "PASSPORT" && data.idCode) {
      if (!/^[A-Za-z0-9]{9}$/.test(data.idCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Passport ID must be exactly 9 alphanumeric characters",
          path: ["idCode"],
        })
      }
    }
  })

export type NewGuestFormData = z.infer<typeof newGuestSchema>

export const datesSchema = z
  .object({
    checkIn: z.date({ required_error: "Select a check-in date" }).refine(
      (d) => {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        return d >= today
      },
      "Check-in must be today or later"
    ),
    checkOut: z.date({ required_error: "Select a check-out date" }),
  })
  .refine((d) => d.checkOut > d.checkIn, {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })

export type DatesFormData = z.infer<typeof datesSchema>

export const occupancySchema = z.object({
  adults: z.number().int().min(1, "At least 1 adult required"),
  children: z
    .number()
    .int()
    .min(0)
    .max(10, "Maximum 10 children allowed"),
})

export type OccupancyFormData = z.infer<typeof occupancySchema>

export const editReservationSchema = z
  .object({
    checkIn: z.date({ required_error: "Select a check-in date" }),
    checkOut: z.date({ required_error: "Select a check-out date" }),
    roomId: z.coerce.number({ required_error: "Select a room" }).min(1, "Select a valid room"),
    adults: z.coerce.number({ invalid_type_error: "Enter valid adults count" }).int().min(1, "At least 1 adult required"),
    children: z
      .union([z.coerce.number().int().min(0, "Children count cannot be negative"), z.literal(""), z.nan()])
      .transform((val) => (typeof val === "number" && !isNaN(val) ? val : 0))
      .optional(),
    notes: z.string().max(500, "Notes cannot exceed 500 characters").optional().or(z.literal("")),
  })
  .refine((d) => d.checkOut > d.checkIn, {
    message: "Check-out must be after check-in date",
    path: ["checkOut"],
  });

export type EditReservationFormData = z.infer<typeof editReservationSchema>;

export const prepaymentSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Please enter a valid amount" })
    .gt(0, "Deposit amount must be greater than 0"),
  method: z.enum(["CASH", "CARD_POS", "TELEBIRR", "BANK_TRANSFER", "CHAPA"] as const, {
    required_error: "Please select a payment method",
  }),
  reference: z.string().max(100, "Reference cannot exceed 100 characters").optional().or(z.literal("")),
});

export const createPrepaymentSchema = (maxAmount: number) =>
  z.object({
    amount: z.coerce
      .number({ invalid_type_error: "Please enter a valid amount" })
      .gt(0, "Deposit amount must be greater than 0")
      .refine((val) => maxAmount <= 0 || val <= maxAmount, {
        message: `Deposit cannot exceed ${maxAmount.toLocaleString()} ETB`,
      }),
    method: z.enum(["CASH", "CARD_POS", "TELEBIRR", "BANK_TRANSFER", "CHAPA"] as const, {
      required_error: "Please select a payment method",
    }),
    reference: z.string().max(100, "Reference cannot exceed 100 characters").optional().or(z.literal("")),
  });

export type PrepaymentFormData = z.infer<typeof prepaymentSchema>;


