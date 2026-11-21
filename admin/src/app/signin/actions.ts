"use server";

import { redirect } from "next/navigation";
import { signIn } from "@/lib/auth.ts";

export async function signInAction(_prev: { error: string | null }, form: FormData): Promise<{ error: string | null }> {
  const email = String(form.get("email") ?? ""), password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const r = await signIn(email, password);
  if (!r.ok) return { error: r.error };
  const next = String(form.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}
