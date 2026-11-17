import Link from "next/link";
import { PyprLogo } from "@/components/branding/pypr-logo";

export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center" aria-label="Pypr home">
      <PyprLogo />
    </Link>
  );
}
