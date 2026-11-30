"use client";

import { toast } from "sonner";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { Card, PageTitle } from "@/components/ui/Card";
import { useMe } from "@/lib/auth/AuthProvider";

export default function ProfilePage() {
  const me = useMe();
  return (
    <>
      <PageTitle>Change password</PageTitle>
      <p className="mt-2 text-muted">
        Signed in as {me.name} ·{" "}
        <span className="font-mono">ID {me.enrollId}</span>
      </p>
      <Card className="mt-5 max-w-[440px]">
        <ChangePasswordForm
          submitLabel="Update password"
          onDone={() => toast("Password updated.")}
        />
        <p className="mt-2.5 text-[13px] text-muted">
          Other devices are signed out after you change it.
        </p>
      </Card>
    </>
  );
}
