import type { NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:4101";

/**
 * Admin sign-in, sign-out and token refresh, forwarded to the API like every other /api/v1 call.
 * They have their own route because of one header: the API marks its session cookies
 * SameSite=None, which browsers only accept with Secure, so on plain-http local development the
 * browser would silently drop them. Over http only, the cookies are re-marked SameSite=Lax (safe
 * here: the browser only ever calls this same origin). Over https they pass through untouched.
 */
export async function forwardAuth(req: NextRequest, path: string): Promise<Response> {
  const headers = new Headers();
  for (const name of ["content-type", "cookie", "user-agent", "accept"]) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  // The API logs the student's or admin's address; pass on what the browser connected from
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) headers.set("x-forwarded-for", forwarded);

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/auth/${path}`, {
      method: "POST",
      headers,
      body: await req.text(),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return Response.json({ status: "error", code: 502, message: "We could not reach the server. Please try again." }, { status: 502 });
  }

  const out = new Headers();
  const type = res.headers.get("content-type");
  if (type) out.set("content-type", type);
  out.set("cache-control", "no-store");
  const plainHttp = req.nextUrl.protocol === "http:";
  for (const cookie of res.headers.getSetCookie()) {
    out.append("set-cookie", plainHttp ? cookie.replace(/;\s*SameSite=None/i, "; SameSite=Lax").replace(/;\s*Secure/i, "") : cookie);
  }
  return new Response(res.body, { status: res.status, headers: out });
}
