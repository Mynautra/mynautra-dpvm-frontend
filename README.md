# MyNautra DPVM registration

Frontend for the DPVM course. Students book a month in eight short steps, pay, edit their details, download the filled
registration form and upload the signed form with the CoC and passport. Super admins run everything from the console at
`/admin`. Next.js (App Router), Tailwind v4 and a small set of components in `src/components/ui`, in a light theme:
Bricolage Grotesque for headings, Figtree for text, navy with the MyNautra cyan accent, lucide icons.

The backend is `../mynautra` (see `docs/dpvm-frontend-notes.md` there for every route and message).

## Run

```
cp .env.example .env.local     # first time only
npm install
npm run dev                    # http://localhost:3100
```

`/api/v1/*` is forwarded to `API_URL` (default `http://localhost:4101`, the staging test stack started by
`node tools/dpvm-test-ui/start.mjs` in the backend repo). The browser only talks to this app, so no CORS setup is needed.

## Pages

| Path                    | What                                                      |
| ----------------------- | --------------------------------------------------------- |
| `/dpvm/register`        | Booking wizard: month, you, certificate, passport, address, next of kin, sponsor, review |
| `/dpvm/pay`             | Opened from the payment email (`#token=...`)              |
| `/dpvm/edit`            | Opened from the payment email, until payment              |
| `/dpvm/submit`          | Download the filled form, then upload the three documents |
| `/dpvm/payment/success` | Stripe or Paystack return page, polls the payment status  |
| `/dpvm/payment/cancel`  | Generic "not completed" page                              |
| `/admin/login`          | Super-admin sign-in                                       |
| `/admin`                | Overview: counts, income, pipeline, needs attention, latest bookings |
| `/admin/bookings`       | Bookings table (status, month, search) and each booking's page with every action |
| `/admin/payments`       | Payment attempts and refunds                              |
| `/admin/intakes`        | Course months: create, edit, open and close               |
| `/admin/gateways`       | Course fee per gateway and whether students are offered it |
| `/admin/attention`      | What the system could not finish, with a fix on each row  |

Link tokens arrive in the URL fragment, are kept for the tab only (`sessionStorage`) and removed from the address bar.
Pages never log or send them anywhere except the `X-DPVM-Token` header.

## Settings

`API_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SUPPORT_EMAIL`. The backend's `DPVM_FRONTEND_URL` must be this
app's public address so email links open here.

Admin sign-in uses the API's cookie session. `/api/v1/auth/{login,logout,refresh-token}` have their own small route
(`src/lib/server/auth-proxy.ts`): on plain-http local development it re-marks the API's `SameSite=None` cookies as
`Lax`, because browsers drop `SameSite=None` cookies that are not `Secure`. Over https they pass through unchanged.

The booking wizard keeps everything in memory only (nothing in `localStorage`) and asks before the page is left.
