import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";

import BrandLogo from "@/components/brand-logo";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f8f9f8] px-4 py-12">
      <BrandLogo
        size="lg"
        priority
        className="mb-8"
      />

      <SignIn
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/dashboard"
        fallback={
          <div
            role="status"
            className="flex items-center gap-3 py-12 text-sm text-stone-500"
          >
            <span
              aria-hidden="true"
              className="h-4 w-4 rounded-full border-2 border-stone-200 border-t-[#25483e] motion-safe:animate-spin"
            />
            Loading sign in…
          </div>
        }
      />
    </main>
  );
}