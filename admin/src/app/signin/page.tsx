import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth.ts";
import { environment, ENV_LABEL } from "@/lib/env.ts";
import { Mark } from "@/components/Mark";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };

/** Internal sign-in. There is no registration: admins are provisioned with scripts/create-admin.ts. */
export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getSession()) redirect("/");
  const { next = "/" } = await searchParams;
  const env = environment();
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]"><Mark className="h-5 w-auto" />pypr admin
          <span className={`ml-auto rounded border px-1.5 font-mono text-[11px] font-normal leading-[18px] ${env === "production" ? "border-prod text-prod" : "border-border text-muted"}`}>{ENV_LABEL[env]}</span>
        </div>
        <div className="rounded-lg border border-border bg-surface p-5">
          <h1 className="mb-1 text-[16px] font-semibold">Sign in</h1>
          <p className="mb-4 text-muted">For Pypr administrators. Accounts are created by an administrator; there is no sign-up.</p>
          <SignInForm next={next} />
        </div>
        <p className="mt-4 text-center text-[12px] text-faint">Sign-ins and failed attempts are recorded.</p>
      </div>
    </main>
  );
}
