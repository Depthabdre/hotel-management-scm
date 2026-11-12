import { z } from "zod"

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

export const editProfileSchema = z.object({
  firstName: z
    .string()
    .min(2, "First name must be at least 2 characters")
    .max(100, "First name is too long"),
  lastName: z
    .string()
    .min(2, "Last name must be at least 2 characters")
    .max(100, "Last name is too long"),
  telegramUsername: telegramValidation,
})

export type EditProfileFormData = z.infer<typeof editProfileSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain an uppercase letter")
      .regex(/[a-z]/, "Must contain a lowercase letter")
      .regex(/\d/, "Must contain a number")
      .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, "Must contain a symbol"),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>
