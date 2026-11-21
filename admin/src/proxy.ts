import { NextResponse, type NextRequest } from "next/server";

/** Cheap gate: no session cookie → sign-in. The real check (DB session, roles) runs in every page and action. */
export function proxy(req: NextRequest) {
  if (req.cookies.get("pypr_admin_session")) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Sign in" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/signin";
  url.search = req.nextUrl.pathname === "/" ? "" : `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!signin|_next|favicon.ico|icon.svg).*)"] };
