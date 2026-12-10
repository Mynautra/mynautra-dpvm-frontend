# MyNautra DPVM registration

Student-facing frontend for the DPVM course: book a month, pay, edit details, download the filled registration form and
upload the signed form with the CoC and passport. Built with the same system as mynautra.com: Next.js (App Router),
Tailwind v4, shadcn-style components, Heebo, the cyan brand accent, light and dark themes.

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
| `/dpvm/register`        | Booking form (all registration form details)              |
| `/dpvm/pay`             | Opened from the payment email (`#token=...`)              |
| `/dpvm/edit`            | Opened from the payment email, until payment              |
| `/dpvm/submit`          | Download the filled form, then upload the three documents |
| `/dpvm/payment/success` | Stripe or Paystack return page, polls the payment status  |
| `/dpvm/payment/cancel`  | Generic "not completed" page                              |

Link tokens arrive in the URL fragment, are kept for the tab only (`sessionStorage`) and removed from the address bar.
Pages never log or send them anywhere except the `X-DPVM-Token` header.

## Settings

`API_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SUPPORT_EMAIL`. The backend's `DPVM_FRONTEND_URL` must be this
app's public address so email links open here.

Not included: the super-admin pages.
