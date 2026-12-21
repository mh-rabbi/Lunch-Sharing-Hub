import type { Metadata } from "next";
import { AuthSplit } from "@/components/auth/AuthSplit";
import { LoginForm } from "@/components/auth/LoginForm";
import { MealTicket } from "@/components/brand/MealTicket";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthSplit
      note="No public sign-up. Ask an admin for access."
      aside={
        <>
          <MealTicket
            variant="dark"
            className="max-w-[320px]"
            owner={{ enrollId: "1011", name: "Your Enroll ID" }}
            status="AVAILABLE"
            meta="is your sign-in"
            badge={null}
          />
          <h2 className="mt-[26px] max-w-[440px] text-[38px] font-extrabold">
            Sign in with the ID on your lunch pass.
          </h2>
        </>
      }
    >
      <LoginForm />
    </AuthSplit>
  );
}
