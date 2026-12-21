"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, PasswordInput } from "@/components/ui/Field";
import { useSettings } from "@/hooks/public";
import { errorCode, errorMessage, messageFor } from "@/lib/api/errors";
import { homeFor, useAuth } from "@/lib/auth/AuthProvider";
import { loginSchema, type LoginInput } from "@/lib/validation";
import { AuthTitle } from "./AuthSplit";

// Shown under the password field. INVALID_CREDENTIALS is deliberately generic.
const PASSWORD_FIELD_CODES = new Set([
  "INVALID_CREDENTIALS",
  "ACCOUNT_INACTIVE",
  "TOO_MANY_REQUESTS",
]);

export function LoginForm() {
  const { status, user, login } = useAuth();
  const router = useRouter();
  // Wakes the free-tier backend while the user types (also used for deadlines later).
  useSettings();

  // Signed in (now or already): go to the right home.
  useEffect(() => {
    if (status === "authenticated" && user) router.replace(homeFor(user));
  }, [status, user, router]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { enrollId: "", password: "", remember: true },
  });

  const onSubmit = handleSubmit(async ({ enrollId, password, remember }) => {
    try {
      await login(enrollId, password, remember);
    } catch (e) {
      const code = errorCode(e);
      // A malformed ID is still just "incorrect" to the user.
      const shown = code === "VALIDATION_ERROR" ? "INVALID_CREDENTIALS" : code;
      if (shown && PASSWORD_FIELD_CODES.has(shown)) {
        setError(
          "password",
          { message: messageFor(shown) },
          { shouldFocus: true },
        );
      } else {
        toast(errorMessage(e));
      }
    }
  });

  const busy = isSubmitting || status === "authenticated";

  return (
    <form onSubmit={onSubmit} noValidate>
      <AuthTitle>Welcome back</AuthTitle>
      <p className="mb-6 text-muted">Enter your Enroll ID and password.</p>

      <Field label="Enroll ID" error={errors.enrollId?.message}>
        <Input
          inputMode="numeric"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="e.g. 1042"
          {...register("enrollId")}
        />
      </Field>
      <Field label="Password" error={errors.password?.message}>
        <PasswordInput
          autoComplete="current-password"
          {...register("password")}
        />
      </Field>
      <Checkbox
        label="Keep me signed in on this device (7 days)"
        {...register("remember")}
      />

      <Button type="submit" pending={busy} className="mt-[18px] w-full">
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
