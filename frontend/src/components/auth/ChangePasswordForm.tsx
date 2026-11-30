"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, PasswordInput } from "@/components/ui/Field";
import { api } from "@/lib/api/client";
import { errorCode, errorMessage, messageFor } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/AuthProvider";
import {
  changePasswordSchema,
  STRENGTH_LABELS,
  passwordStrength,
  type ChangePasswordInput,
} from "@/lib/validation";
import type { LoginResponse, MeResponse } from "@/types/api";
import { StrengthMeter } from "./StrengthMeter";

const RULE = "8–64 characters with upper, lower, number and symbol.";

// API error code → field it belongs to (design §10).
const FIELD_FOR: Record<string, keyof ChangePasswordInput> = {
  INVALID_CURRENT_PASSWORD: "currentPassword",
  PASSWORD_REUSE: "newPassword",
  VALIDATION_ERROR: "newPassword",
  PASSWORD_MISMATCH: "confirmPassword",
};

/**
 * Current / New / Confirm with a strength meter. Used for the forced first-login
 * change and the voluntary Password page. Replaces stored tokens on success.
 */
export function ChangePasswordForm({
  submitLabel,
  onDone,
}: {
  submitLabel: string;
  onDone: (user: MeResponse) => void;
}) {
  const { applyLogin } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const newPassword = useWatch({ control, name: "newPassword" });
  const score = newPassword ? passwordStrength(newPassword) : 0;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const res = await api<LoginResponse>("/auth/change-password", {
        method: "PATCH",
        body: values,
      });
      const me = applyLogin(res);
      reset();
      onDone(me);
    } catch (e) {
      const code = errorCode(e);
      const field = code ? FIELD_FOR[code] : undefined;
      if (field) {
        const message =
          code === "VALIDATION_ERROR" ? `Use ${RULE}` : messageFor(code!);
        setError(field, { message }, { shouldFocus: true });
      } else {
        toast(errorMessage(e));
      }
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Field label="Current password" error={errors.currentPassword?.message}>
        <PasswordInput
          autoComplete="current-password"
          {...register("currentPassword")}
        />
      </Field>
      <Field
        label="New password"
        error={errors.newPassword?.message}
        hint={
          <span aria-live="polite">
            {score ? STRENGTH_LABELS[score] : RULE}
          </span>
        }
      >
        <PasswordInput
          autoComplete="new-password"
          {...register("newPassword")}
        />
        <StrengthMeter value={newPassword ?? ""} />
      </Field>
      <Field
        label="Confirm new password"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          autoComplete="new-password"
          {...register("confirmPassword")}
        />
      </Field>
      <Button type="submit" pending={isSubmitting} className="mt-[18px] w-full">
        {isSubmitting ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
