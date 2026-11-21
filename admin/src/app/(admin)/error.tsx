"use client";

import { State } from "@/components/ui";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <State kind="error">
      This page failed to load{error.digest ? <> (ref <span className="font-mono">{error.digest}</span>)</> : null}. <button className="underline" onClick={reset}>Try again</button>
    </State>
  );
}
