import { z } from "zod";

// Mirrors backend validation (backend_api_reference.md §5).

export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
export const ENROLL_ID_REGEX = /^[A-Za-z0-9_-]{1,20}$/;

const enrollId = z
  .string()
  .trim()
  .min(1, "Enter the Enroll ID.")
  .regex(ENROLL_ID_REGEX, "Use up to 20 letters, numbers, - or _.");

export const loginSchema = z.object({
  enrollId: z.string().trim().min(1, "Enter your Enroll ID.").max(50),
  password: z.string().min(1, "Enter your password.").max(128),
  remember: z.boolean(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .regex(
        PASSWORD_REGEX,
        "Use 8–64 characters with upper, lower, number and symbol.",
      ),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match.",
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const employeeSchema = z.object({
  name: z.string().trim().min(1, "Enter the employee name.").max(100),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email("Enter a valid email.")),
  enrollId,
});
export type EmployeeInput = z.infer<typeof employeeSchema>;

export const cancelReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Enter at least 3 characters.")
    .max(500, "Keep it under 500 characters."),
});
export type CancelReasonInput = z.infer<typeof cancelReasonSchema>;

/** Strength meter score 0–4: length ≥ 8, mixed case, digit, symbol (design §10). */
export function passwordStrength(value: string): number {
  return [
    value.length >= 8,
    /[a-z]/.test(value) && /[A-Z]/.test(value),
    /\d/.test(value),
    /[^A-Za-z0-9]/.test(value),
  ].filter(Boolean).length;
}
export const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"] as const;
