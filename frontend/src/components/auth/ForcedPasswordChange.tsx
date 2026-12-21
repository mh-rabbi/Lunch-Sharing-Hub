"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { homeFor, useAuth } from "@/lib/auth/AuthProvider";
import { RequireAuth } from "@/lib/auth/guards";
import { AuthSplit, AuthTitle } from "./AuthSplit";
import { ChangePasswordForm } from "./ChangePasswordForm";

/** First-login password change (also reachable by anyone signed in). */
export function ForcedPasswordChange() {
  return (
    <RequireAuth allowPasswordChange>
      <Content />
    </RequireAuth>
  );
}

function Content() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const forced = !!user?.mustChangePassword;

  return (
    <AuthSplit
      note={
        forced
          ? "You're using the default password. Choose your own to continue."
          : "Other devices are signed out after you change it."
      }
      aside={
        <h2 className="max-w-[440px] text-[38px] font-extrabold">
          One quick step before lunch.
        </h2>
      }
    >
      <AuthTitle>Set a new password</AuthTitle>
      <p className="mb-6 text-muted">
        {forced
          ? "Choose your own password before you start using LunchShare."
          : "Choose a new password for your account."}
      </p>
      <ChangePasswordForm
        submitLabel="Save and continue"
        onDone={(me) => {
          toast("Password updated. Welcome to LunchShare.");
          router.replace(homeFor(me));
        }}
      />
      <button
        type="button"
        onClick={logout}
        className="mt-4 min-h-10 text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Not you? Sign out
      </button>
    </AuthSplit>
  );
}
