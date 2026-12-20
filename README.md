# Red Soil website and lead CRM

Built from `Red_Soil_PRD.md`. Next.js 16, TypeScript, Tailwind 4, Postgres.

## Run it

```powershell
npm install
```

```powershell
npm run dev
```

- Website: http://localhost:3000
- Staff dashboard: http://localhost:3000/admin

The first Super Admin is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local`
(see `.env.example`). Change the password under **My account** after signing in.

With no `DATABASE_URL`, data is stored in `./data` on this computer. Back up that folder.

## Project workflow (from heybuddy_workflow_prd.md, milestone 1)

1. **Homeowner** sends a brief at /free-consultation: service, property, location, budget, styles,
   lifestyle needs, area, and optional floor plans or photos. They get a private project page
   (/my/...) by link, shown after sending and emailed. No account or OTP.
2. **Red Soil staff** (Admin → Leads) shortlist studios and press **Send brief**. Studios get the
   brief and files but never the customer's name, phone or email.
3. **Studio** signs in at /designer/login (Admin → Users: role "Partner studio", linked to a
   partner), accepts or declines, and sends an itemised proposal. Totals are in paise; each send
   is a new version.
4. **Homeowner** compares proposals side by side, shortlists, shares contact details with chosen
   studios, requests a consultation, and chooses a studio. Studios confirm or suggest a time.
5. Studios apply at /for-designers; applications become private draft partners in Admin.

Private files are only served through links that expire after 15 minutes. `npm test` checks the
quote arithmetic.

Not built from that PRD yet: city/locality SEO pages, homeowner accounts with OTP (needs an SMS
provider), studio self-service profile editing, reviews, messaging, cost calculator, AI design,
quote-document comparison.

## Leads in Google Sheets

Each new lead (website form or added by staff in Admin) is also added as a row on the **Leads** tab
of a Google Sheet. It is optional and never blocks an enquiry.

1. In the sheet, open **Extensions → Apps Script** and paste `scripts/google-sheet-webhook.gs`.
2. **Project Settings → Script properties**: add `SECRET` with a long random string.
3. **Deploy → New deployment → Web app**, execute as **Me**, access **Anyone**. Copy the web app URL.
4. Set `SHEETS_WEBHOOK_URL` (that URL) and `SHEETS_WEBHOOK_SECRET` (the same string) in `.env.local`
   and on your host.

Rows are added once per reference. Later status changes in the admin are not written back.

## A still site

Nothing on the public site animates or scrolls smoothly: links jump straight to their target.
The 3D views are drawn once from a fixed angle.

## 3D rooms

The Interiors, Renovation and Real Estate pages show finished rooms built in code with three.js
(`src/components/three`). The 3BHK cutaway on the home page is `three/plan.ts` with
`src/components/PlanOrbit.tsx`.

## Fill in before launch (Admin → Settings)

Phone, WhatsApp, email, office address, social links, confirmed service areas, response-time
promise, new-lead alert email, Google Analytics ID, working hours, and the disclosure wording.
Anything left empty is not shown on the site.

## Partners

No partners are preloaded. A profile can be published only when its agreement is **Signed** and
brand-display permission is ticked. **Verified** appears only when the identity, references,
capability, coverage and agreement checks are recorded.

## Going live

For a new Vercel project: import this GitHub repo (Next.js preset), copy `.env.vercel.example` to
`.env.vercel.local`, fill it in, and import it under Settings → Environment Variables before the first build.

1. **Database.** Set `DATABASE_URL` to a hosted Postgres (Supabase: use the *Session pooler*
   string). Tables are created on first start. A serverless host such as Vercel **requires** this,
   because its local disk is not kept.
2. **Environment.** Set `NEXT_PUBLIC_SITE_URL` to the real `https://` address (before building),
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and the `SMTP_*` values for email.
3. **Build and start.** `npm run build`, then `npm start`.
4. **Check.** `npm run smoke -- https://your-domain`
5. **Legal.** Have the Privacy Policy, Terms and consent wording reviewed, then tick the
   legal-review box in Settings to remove the draft notice.

## Not built yet

- WhatsApp Business API and SMS messages (the site has WhatsApp links; email is supported).
- Scheduled reminders. Follow-ups due are listed on the dashboard.
- Editing page text from the admin (it lives in `src/app/(site)`).
- Database backups and error monitoring (set these up on the host).
- Rate limiting is per server process; use a shared store if you run several.
- Real photography. Partner photos are uploaded in the admin.

## Layout

| Path | What is there |
|---|---|
| `src/app/(site)` | Public pages |
| `src/app/admin` | Staff dashboard and its server actions |
| `src/components` | Enquiry form, hero house, comparison, header and footer |
| `src/lib` | Options lists, validation, database, auth, leads, settings |
| `scripts/brand-assets.mjs` | Rebuilds the logo and icons from `assets/logo-original.jpg` |
