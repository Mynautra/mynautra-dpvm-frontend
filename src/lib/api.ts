/** One place that talks to the API. Every call goes through the same-origin /api/v1 proxy. */
const BASE = "/api/v1";

export type ApiResult<T> = {
  ok: boolean;
  status: number;
  message: string;
  data: T | null;
  /** Field name -> message, from the API's validation errors. */
  fieldErrors: Record<string, string>;
  /** File problems from the document upload: one entry per rejected file. */
  fileProblems: { code: string; message: string }[];
  /** List pages: the API's pagination block. */
  pagination: { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean } | null;
};

type Options = { token?: string | null; body?: unknown; form?: FormData };

export async function api<T>(method: string, path: string, opts: Options = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (opts.token) headers["X-DPVM-Token"] = opts.token;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, body, credentials: "same-origin", cache: "no-store" });
  } catch {
    return failure(0, "We could not reach the server. Check your connection and try again.");
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* not JSON */
  }
  const fieldErrors: Record<string, string> = {};
  const fileProblems: { code: string; message: string }[] = [];
  const error = json?.error;
  for (const e of error?.details?.errors ?? []) {
    const key = Array.isArray(e.path) ? String(e.path[0] ?? "") : "";
    if (key && !fieldErrors[key]) fieldErrors[key] = e.message;
  }
  if (Array.isArray(error)) for (const e of error) if (e?.code && e?.message) fileProblems.push(e);

  return {
    ok: res.ok,
    status: res.status,
    message: json?.message ?? (res.ok ? "" : "Something went wrong. Please try again."),
    data: (json?.data ?? null) as T | null,
    fieldErrors,
    fileProblems,
    pagination: json?.pagination ?? null,
  };
}

function failure<T>(status: number, message: string): ApiResult<T> {
  return { ok: false, status, message, data: null, fieldErrors: {}, fileProblems: [], pagination: null };
}

/** What a dead link looks like, the same for pay, edit and submit. */
export type LinkProblem = "invalid" | "expired" | "closed" | "done" | "unavailable";

export function linkProblem(r: { status: number; message?: string }): LinkProblem | null {
  if (r.status === 404) return "invalid";
  // A pay or edit link whose month has stopped taking bookings: the link is fine, the month is not
  if (r.status === 410 && /booking for this month has closed/i.test(r.message ?? "")) return "closed";
  if (r.status === 410) return "expired";
  if (r.status === 409) return "done";
  if (r.status >= 500 || r.status === 0 || r.status === 429) return "unavailable";
  return null;
}

export async function downloadFilledForm(token: string): Promise<ApiResult<null>> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/dpvm/submit/form`, { headers: { "X-DPVM-Token": token }, cache: "no-store" });
  } catch {
    return failure(0, "We could not reach the server. Check your connection and try again.");
  }
  if (!res.ok) {
    let message = "We could not prepare your form. Please try again.";
    try {
      message = (await res.json()).message ?? message;
    } catch {
      /* keep default */
    }
    return failure(res.status, message);
  }
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: "DPVM_Registration_Form.pdf" });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { ok: true, status: 200, message: "", data: null, fieldErrors: {}, fileProblems: [], pagination: null };
}
