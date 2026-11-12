import { z } from "zod"

export const seasonalPriceSchema = z
  .object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name is too long"),
    rate: z
      .string()
      .min(1, "Rate is required")
      .refine((val) => !isNaN(Number(val)), "Must be a valid number")
      .refine((val) => Number(val) > 0, "Rate must be greater than 0 ETB"),
    roomTypeId: z.union([z.string(), z.number()]).nullish(),
    type: z.string().nullish(),
    startDate: z.date({ required_error: "Select a start date" }),
    endDate: z.date({ required_error: "Select an end date" }),
  })
  .refine((d) => d.endDate > d.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  })

export type SeasonalPriceFormData = z.infer<typeof seasonalPriceSchema>
