import Link from "next/link";
import { State } from "@/components/ui";

export default function NotFound() {
  return <State kind="empty" title="Not found">That page or record does not exist here. <Link className="underline" href="/">Back to the overview</Link></State>;
}
