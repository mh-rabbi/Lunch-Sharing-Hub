import type { Metadata } from "next";
import { ForcedPasswordChange } from "@/components/auth/ForcedPasswordChange";

export const metadata: Metadata = { title: "Set a new password" };

export default function ChangePasswordPage() {
  return <ForcedPasswordChange />;
}
