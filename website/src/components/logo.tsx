import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-baseline font-display text-xl font-semibold tracking-tight"
      aria-label="Pypr home"
    >
      <span aria-hidden className="mr-2 text-brand">
        &gt;
      </span>
      pypr
      <span aria-hidden className="ml-0.5 flex gap-0.5 text-brand">
        <span>.</span>
        <span className="opacity-60">.</span>
        <span className="opacity-30">.</span>
      </span>
    </Link>
  );
}
