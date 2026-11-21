"use client";

import { useActionState } from "react";
import { signInAction } from "./actions";

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInAction, { error: null });
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-1">
        <label htmlFor="email" className="text-[12px] text-muted">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus className="input" />
      </div>
      <div className="space-y-1">
        <label htmlFor="password" className="text-[12px] text-muted">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state.error && <p role="alert" className="text-[12px] text-danger">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary h-9 w-full justify-center">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
