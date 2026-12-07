# Vercel enquiry forms — current deployment option

The project now includes native Node API functions in `api/` for `/api/enquiries`, `/api/health`, `/api/config` and protected admin login, logout, overview and enquiry status updates. The frontend stays on the existing Vercel project; no API rewrite to Render is needed for these functions. See [Vercel Node function documentation](https://vercel.com/docs/functions/runtimes/node-js).

Set these server-side variables in the existing Vercel project's Production environment, then redeploy the updated repository:

| Variable | Value |
| --- | --- |
| MONGODB_URI | Atlas replica-set connection string from the existing secret configuration |
| MONGODB_DB_NAME | The intended production database name |
| ADMIN_TOKEN | A private random token of at least 32 characters; never a VITE_ variable |
| APP_ORIGINS | `https://www.ekatvabharatfoundation.com,https://ekatvabharatfoundation.com,https://ekatvabharat.vercel.app` |
| CONTACT_EMAIL | `info@ekatvabharatfoundation.com` |

Use Node 22.x or a supported newer runtime. Build command remains `npm run build`, output `dist`. Do not add a catch-all rewrite to index.html that intercepts `/api`. Keep credentials out of Git and client bundles. Confirm Atlas permits the deployment's network connections and its database user has the required permissions. The supplied Atlas connection failed TLS negotiation from the development machine on 7 December 2026; the exact network/account cause was not established. TLS verification has not been disabled.

After redeploying, `/api/health` must return HTTP 200 with `{"ok":true}`. Verify the form against a designated test database before accepting real enquiries; inspect saved enquiries from `/admin` with the admin token. Account access is required to verify or change Vercel environment variables; the local .env is not automatically deployed.

This deployment option saves enquiries and queues notification records. It does **not** run the existing email/payment background worker. Staff can review enquiries in the admin dashboard. Automated mail requires separately configured delivery and a durable worker; adding SMTP variables alone does not start a worker in Vercel. Online payments remain disabled in this form-only Vercel adapter. The always-running service option below remains appropriate for payments, reconciliation and email retries.

## Local form development

The cloud .env is preserved. Run these in separate terminals:

```sh
npm run db:local
npm run dev:api:local
npm run dev:web
```

Local mode uses `ekatvabharat_local` on the local replica set, localhost origins and port 4001. It disables outbound email and payments. `node --test tests/api/vercel.test.mjs` exercises the Vercel handlers against a disposable local database, including real persistence, duplicate prevention, invalid inputs, origin restrictions and admin authentication. A browser submission through the actual local Vite proxy was also verified and its test records removed.

---

# Deploying the upgraded website

## Runtime

Use Node.js 22.12+ with an always-running Node web service and MongoDB Atlas (or a managed MongoDB replica set). The backend requires MongoDB transactions; a standalone MongoDB server is rejected at startup. Keep one app/worker instance until mail delivery has a distributed claim mechanism; multiple workers could deliver the same queued email concurrently.

`npm run build` builds the frontend. `npm start` serves frontend and API together, using the hosting `PORT` (or `API_PORT`, default 4001) and binding to `0.0.0.0` in production. Put the service behind HTTPS. Local development binds to localhost. No production records are written to the website's filesystem.

## MongoDB Atlas setup

1. Create an Atlas project and cluster for the foundation. Choose an appropriate region and backup-enabled tier for production data.
2. Create an application database user with read/write access to the `ekatvabharat` database. Add the hosting server's outbound IP addresses to Atlas Network Access.
3. Copy the Node.js driver connection string from Atlas Connect. Set `MONGODB_URI` in the hosting service's secret environment settings. URL-encode special characters in the username/password. Never expose this string in `VITE_` variables or commit it.
4. Set `MONGODB_DB_NAME=ekatvabharat`, `NODE_ENV=production`, `APP_ORIGINS=https://YOUR_DOMAIN` and a strong `ADMIN_TOKEN`. Use a separate database and credentials for staging. The API creates required collections and unique indexes on startup.
5. Set `TRUST_PROXY=1` only behind a single trusted proxy which replaces forwarded headers. Configure build `npm ci && npm run build`, start `npm start`, and health check `/api/health`.
6. Configure Atlas backups and retention appropriate for donor records; test restoration to a separate database before launch. An Atlas connection alone does not guarantee that backups are enabled on the selected tier.
7. Sign in at `/admin` using the server's admin token. Enquiries, donation records, follow-up status, pending email counts and CSV export read from MongoDB. Refresh records to fetch newly submitted details.

Collections: `enquiries`, `donations`, `outbox`, `payment_events`, `admin_sessions`, `metrics`. No card numbers or UPI PINs are stored. Donation updates and receipt queueing are transactional. Enquiry storage and notification queueing are transactional. Request IDs and payment IDs have unique indexes.

Sources: [Atlas application connections](https://www.mongodb.com/docs/atlas/driver-connection/), [Node driver transactions](https://www.mongodb.com/docs/drivers/node/current/crud/transactions/).

### Importing the existing local SQLite data

Pause application writes. Keep the source SQLite file and its WAL files intact. Point the migration environment at the intended MongoDB target, then run:

```sh
npm run db:migrate -- /absolute/path/to/ebf.sqlite
```

The import reads SQLite consistently and writes all imported collections in one MongoDB transaction. Existing IDs are skipped, never overwritten; unique-key conflicts abort the transaction. It is suitable for the small legacy database in this project. Large migrations need batching and a dedicated migration window. Administrators sign in again after import. Compare counts and records in the admin panel before enabling public traffic. Retain the source securely for rollback; do not import development test data into production.

### Current verification status

MongoDB integration has been exercised against a local replica set and the supplied Atlas cluster in an isolated test database. The public frontend is deployed; the production API is not connected yet. See docs/UAT-REPORT.md for acceptance results and outstanding deployment checks.

## Razorpay test setup

1. Complete the foundation’s merchant onboarding and obtain test credentials through its account. Confirm donation eligibility and enabled methods with Razorpay.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and a separate `RAZORPAY_WEBHOOK_SECRET` in server-only environment variables. Do not use a `VITE_` prefix for secrets.
3. Use a separate staging database and HTTPS staging origin. Test and live donation records are labelled; do not reuse a staging database for production.
4. Configure automatic capture and a webhook URL at `https://YOUR_DOMAIN/api/payments/webhook` for `payment.captured`, `order.paid` and `refund.processed`.
5. Test success, declined/failed payment, dismissed checkout, delayed capture, closed browser, duplicate webhooks, refunds and lost callback delivery. The server confirms only matching captured payments. Authorised-only payments remain pending.
6. A provider-order timeout is stored as `order_error`, not blindly retried. Check the merchant dashboard and the application record before taking manual action. Pending known orders are reconciled by the background worker and can be reconciled from `/admin`.

Implementation sources: [Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), [webhook validation and ordering](https://razorpay.com/docs/webhooks/validate-test/).

## Email and operations

Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and SMTP_FROM. Use a verified sender domain. `CONTACT_EMAIL` receives enquiry notifications. Messages are durably queued and retried with backoff. SMTP delivery is at-least-once: a crash after provider acceptance can cause a duplicate delivery despite the stable message ID. No email is sent in the automated test suite.

Run `npm run admin:setup` to generate an ignored local token; use a secret manager for production. Protect access to it, rotate it on staff changes, and restrict the admin route at the proxy where appropriate. Monitor email backlog, pending donations, order errors and API health. Application capture status is not bank settlement status; reconcile settlements and approved refunds against Razorpay’s dashboard. Refunds are initiated by authorised staff in that dashboard, not by the public website.

The admin dashboard provides transaction references, refund status, enquiry follow-up and restricted CSV export. It is a single-team access-token system, not a multi-user finance system with individual audit trails.

## Before live collection

- Supply approved live merchant credentials and a production webhook secret.
- Confirm domestic donation eligibility, current foundation documents and approved donation/refund wording. Disable international acceptance in merchant configuration; a donor checkbox is not legal eligibility verification.
- Obtain foundation/accountant review of privacy, retention, tax-document collection and receipt requirements. Payment acknowledgements are not statutory donation certificates. The website does not collect PAN/Aadhaar through its general forms.
- Supply publishable redacted current certificates and financial reports. Do not publish private source attachments.
- Configure email delivery, HTTPS, durable backups and monitoring.
- After the above, set `DONATIONS_LIVE_APPROVED=true` on the production service. Live keys alone do not enable checkout.
- Perform an explicitly authorised small live payment and refund; confirm receipt email, webhook processing and merchant settlement visibility.

No live payment or refund was performed during implementation. Monthly subscriptions and foreign-source contributions remain separate future work requiring account eligibility, mandate/cancellation handling and appropriate approval.

## Vercel frontend + always-running API

`render.yaml` is a ready-to-review Render Blueprint for the API. It uses a **paid Starter** instance, keeps exactly one worker instance, and generates a fresh admin token. No hosting service or subscription is created by committing this file. Review the current price in Render before creating it. A sleeping/free service is unsuitable for dependable background mail delivery and payment reconciliation.

1. Import this repository as a Render Blueprint. Add the Atlas URI through Render's secret field; never commit it. Rotate any credentials previously pasted into chat. Ensure Atlas Network Access allows the service's outbound addresses.
2. The blueprint sets both public website origins, `SERVE_FRONTEND=false`, health check `/api/health`, and `CONTACT_EMAIL=info@ekatvabharatfoundation.com`. Its backend-only build does not need the Vite frontend bundle. Keep `NODE_ENV=production` and one instance.
3. After Render is healthy, run `npm run deploy:connect-api -- https://YOUR-API.onrender.com`. This checks `/api/health` before writing the exact Vercel rewrite. Commit `vercel.json` and redeploy the frontend. This keeps forms and admin cookies on the website origin. Do not change frontend requests to a cross-origin URL.
4. Add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and SMTP_FROM to Render for notifications. Add Razorpay test credentials first. Keep live donations disabled until genuine gateway UAT and merchant setup are complete. Configure the webhook at the public website's `/api/payments/webhook` endpoint after the proxy is active.
5. Verify the public domain's `/api/health` and `/api/config`, then perform a labelled enquiry UAT with a controlled email address, confirm the admin record and email delivery, and close the test record. Verify admin HTTPS cookies and logout through the Vercel proxy. Record genuine provider test-mode success/failure/webhook results separately from mocked API tests.

### Repeatable UAT

`npm run build` then `npm run test:uat` starts a temporary local production frontend/API server with a real isolated MongoDB database and local SMTP capture. It exercises all four contact topics, the get-involved form, persistence, duplicate submission protection, origin rejection, email failure/retry, admin follow-up and payment-disabled behavior. No external recipient is emailed and no real payment is made. Set TEST_MONGODB_URI only to an authorised replica-set/Atlas test connection and CHROME_PATH if needed. Test records are removed afterward. The test intentionally uses local HTTP; deployed HTTPS/proxy behavior still needs production acceptance testing.
