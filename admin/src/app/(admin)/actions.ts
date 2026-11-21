"use server";

import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth.ts";

export async function signOutAction() {
  await signOut();
  redirect("/signin");
}
