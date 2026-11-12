import { z } from "zod"

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const phoneRegex = /^(09|07)\d{8}$/

const phoneValidation = z
  .string()
  .regex(phoneRegex, "Phone must start with 09 or 07 and have 10 digits")
  .optional()
  .or(z.literal(""))

const telegramUsernameRegex = /^[a-zA-Z0-9_]{5,32}$/

const telegramValidation = z
  .string()
  .transform((val) => val.trim().replace(/^@/, ''))
  .refine(
    (val) => val === '' || telegramUsernameRegex.test(val),
    'Telegram username must be 5 to 32 characters (letters, numbers, underscores only)'
  )
  .optional()
  .or(z.literal(''))

export const createStaffSchema = z.object({
  firstName: z
    .string()
    .min(2, "First name must be at least 2 characters")
    .max(100, "First name is too long"),
  middleName: z
    .string()
    .max(100, "Middle name is too long")
    .optional()
    .or(z.literal("")),
  lastName: z
    .string()
    .min(2, "Last name must be at least 2 characters")
    .max(100, "Last name is too long"),
  email: z
    .string()
    .min(1, "Email is required")
    .regex(emailRegex, "Enter a valid email address"),
  phone: phoneValidation,
  telegramUsername: telegramValidation,
  role: z.enum(["ADMIN", "MANAGER", "FRONT_DESK", "HOUSE_KEEPING", "ACCOUNTANT"] as const, {
    required_error: "Role is required",
  }),
})

export const editStaffSchema = z.object({
  firstName: z
    .string()
    .min(2, "First name must be at least 2 characters")
    .max(100, "First name is too long"),
  middleName: z
    .string()
    .max(100, "Middle name is too long")
    .optional()
    .or(z.literal("")),
  lastName: z
    .string()
    .min(2, "Last name must be at least 2 characters")
    .max(100, "Last name is too long"),
  email: z
    .string()
    .min(1, "Email is required")
    .regex(emailRegex, "Enter a valid email address"),
  phone: phoneValidation,
  telegramUsername: telegramValidation,
  role: z.enum(["OWNER", "ADMIN", "MANAGER", "FRONT_DESK", "HOUSE_KEEPING", "ACCOUNTANT"] as const, {
    required_error: "Role is required",
  }),
})

export type CreateStaffFormData = z.infer<typeof createStaffSchema>
export type EditStaffFormData = z.infer<typeof editStaffSchema>
