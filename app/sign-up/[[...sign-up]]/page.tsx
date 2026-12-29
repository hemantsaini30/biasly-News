import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { AuthPage } from "@/components/layout/auth-page";

export const metadata: Metadata = { title: "Sign up | biasly News" };

export default function SignUpPage() {
  return (
    <AuthPage>
      <SignUp />
    </AuthPage>
  );
}
