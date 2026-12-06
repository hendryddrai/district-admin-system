# district-admin-system
A web-based District Administration Management System (DAMS) for managing staff records, departments, and administrative workflows.

## Public portal entry

The root `index.html` is the public landing page. Its header search covers the public landing-page content and staff sign-in/account-request information; private staff, department, and administrator records are not included. Staff can sign in or request an account through `login.html`; new account requests remain pending until an administrator reviews them. Department workspaces continue to require an approved account.

## Public landing page slideshow

Administrators can add and remove captioned district photos in the **Public landing page slideshow** panel on the Admin Dashboard. The browser compresses images before sending them to the Cloudflare Worker, which stores the photo data and captions in Neon PostgreSQL's `public.landing_slides` table. The public landing page reads the captions and images through that Worker. The gallery is limited to five photos; uploads accept JPEG, PNG, and WebP files up to 5 MB before compression.

To enable the slideshow:

1. In Neon SQL Editor, run `database/migrations/20261205000000_create_landing_slides.sql` followed by `database/migrations/20261205010000_add_neon_media_storage.sql`. If the first migration was already run, run only the second.
2. Install Node.js 22 or newer. In PowerShell, open the `cloudflare` directory and run `npm.cmd install`, then authenticate with `npx.cmd wrangler login`.
3. From the `cloudflare` directory, set the Neon pooled connection string as a Worker secret with `npx.cmd wrangler secret put NEON_DATABASE_URL`. The CLI prompts for the value; do not put it in browser code or commit it.
4. Deploy the Worker with `npm.cmd run deploy`. Wrangler prints its `workers.dev` URL; set that URL as `mediaApiUrl` in `assets/firebase-config.js` and publish the updated app code.

The Worker verifies Firebase ID tokens and checks the caller's Firestore profile before allowing public gallery or department-photo uploads and deletes; only profiles with `role: admin` can manage these public images. Profile uploads and deletes are limited to the photo owner, and profile reads require Firebase sign-in. Public gallery changes are refreshed within 30 seconds. Cloudflare plan limits or charges may apply.

Existing gallery rows and files previously stored in Supabase are not migrated automatically. Re-upload those photos through the Admin Dashboard. The old copies are not deleted automatically.

## Public department card photos

Administrators can upload, replace, or remove a photo for each of the Health, Education, Works & Infrastructure, and Finance & Planning cards in the **Department card photos** panel. The public landing page displays each saved image and retains its default icon when no photo is configured. Uploads are compressed in the browser, then stored in Neon by the Cloudflare Worker; only authenticated administrators can change them.

Run `database/migrations/20261206000000_create_department_card_photos.sql` in Neon SQL Editor before deploying the Worker changes. The existing Worker URL and `NEON_DATABASE_URL` secret are reused; no additional Firebase rules or secrets are needed. JPEG, PNG, and WebP files up to 5 MB are accepted before compression.

## District administrator contacts

The public landing page displays district administrator names, titles, official phone numbers, email addresses, and office addresses in a contact section and the footer. Administrators can add, edit, or remove entries in the Admin Dashboard. Only the contact details an administrator chooses to publish are visible to visitors.

Publish the updated `firestore.rules` to Firebase to enable public contact reads and administrator-only contact management. From the repository root, run `firebase.cmd deploy --only firestore:rules --project dams-b3e97`. The contacts are stored in the `settings/district-administrator-contacts/contacts` Firestore subcollection; no database migration is required.

The district logo saved by an administrator is displayed on the public landing page and across district workspaces. The `settings/branding` document is publicly readable for this purpose, while only administrators can change it. Publish the updated `firestore.rules` for the landing page logo to appear.

## Profile photo storage (Neon)

Firebase Authentication and Firestore remain in use. New registration and profile-edit photos are stored in Neon PostgreSQL's `public.profile_photos` table. The Cloudflare Worker authenticates requests and limits uploads/deletes to the photo owner. Any signed-in app user can view profile photos, matching the prior storage access policy. Existing Firebase Storage photo URLs continue to be displayed.

Profile photo uploads use the same Neon migration and Cloudflare Worker deployment described above. The original upload limit is 5 MB; registration photos are compressed in the browser before upload. Existing Supabase profile-photo files are not migrated automatically, so users whose photo references point to Supabase must upload their photos again. The old copies are not deleted automatically.

Profile photos are served through authenticated Worker requests and kept in memory as browser object URLs. The Neon connection string is configured only as a Worker secret; it is never exposed to the browser.

## Staff profile updates

Staff can use the highlighted **Edit my profile** button in the left navigation or the top bar to update their own full name, job title, and profile photo from any department workspace. Profile photos appear in staff directories and beside the signed-in user's name in dashboard and workspace headers. Email, department assignment, role, account status, and approval remain administrator-controlled. Publish the updated `firestore.rules` before enabling profile updates; self-service writes are limited to those profile fields.

## Department-scoped staff access

Administrators can view all departments. Staff accounts must be activated and have department access approved in the administrator's Staff Management page; new self-registrations are pending and cannot access department data. Existing staff profiles must also be reviewed and approved by an administrator because older profiles have no verified department-approval flag. Approved staff are routed to their assigned department, and Firestore rules restrict staff, user-profile directory, service-request, and department-record reads to that department. Assignments changed by an administrator take effect on subsequent Firestore requests and sign-ins. Deploy the updated `firestore.rules` together with the client changes (the new registration flow requires the new pending-account rule); UI filtering alone is not an access control.

## Health department workspaces

The Health page includes links to separate pages for each of the eight data-entry workspaces: facility registry (`health-facilities.html`), service delivery/HMIS (`health-service-delivery.html`), surveillance (`health-surveillance.html`), supplies (`health-supplies.html`), workforce (`health-workforce.html`), finance and partners (`health-finance-partners.html`), community health (`health-community.html`), and analytics/integration tracking (`health-analytics.html`). These records are stored in the Firestore `health_records` collection; create/update actions are also written to `health_audit`. HMIS service reports capture outpatient, inpatient, ANC, delivery, PNC, immunization, and family-planning aggregates. They are linked to active facilities, validate weekly/monthly periods, prevent duplicate facility-period submissions, allow partial drafts, require explicit zeroes for complete submissions, and show calculated completeness, coverage, and timeliness where deadlines are recorded.

To enable them:

1. Publish the repository's `firestore.rules` to the Firebase project.
2. Sign in with an administrator account or a staff profile whose `department` is `health`.
3. Open `assets/css/assets/css/health.html` and select a workspace.

The current implementation is a district-level data-entry foundation, not a complete national health platform. It does not yet provide facility-scoped/VHT-specific authorization, personal clinical records, verified HMIS calendars or indicator catalogues, a full stock requisition/distribution ledger, offline mobile sync, automated notifications, or live DHIS2/EMR integrations. Do not enter directly identifying or patient-level health information. Configure and verify official reporting definitions, access governance, privacy requirements, and integrations before operational use.

## Works & Technical Services workspaces

The Works & Infrastructure page provides separate workspaces for roads/bridges/GIS, road maintenance, water and sanitation assets, capital projects/contracts, building control, fleet/workshop, budgets/partners, and analytics/interoperability. Records are stored in Firestore `works_records`, with create/update events appended to `works_audit`.

To enable them, publish `firestore.rules` to Firebase and sign in as an administrator or Works staff account (`role: staff`, `department: works`). Open `assets/css/assets/css/works.html` and select a workspace. These forms are district record-capture foundations: they do not enable national MoWT/MWE exchanges, offline field sync, GIS basemaps, procurement, permit issuance, or payment processing. Field measurements, quality checks, financial records, and statutory decisions must be verified through the appropriate authorized processes.

## Education department workspaces

The Education page links to separate workspaces for the school registry, learner enrollment aggregates, teacher staffing, inspections/governance, infrastructure/assets, grants/partners, assessments/activities, and analytics/integration tracking. Education records are stored in Firestore `education_records`; create/update actions are appended to `education_audit`.

To enable them, publish `firestore.rules` to Firebase and sign in as an administrator or Education staff account (`role: staff`, `department: education`). Open `assets/css/assets/css/education.html` to access the modules. Learner and teacher workspaces are aggregate-only; do not enter sensitive personal records. National EMIS, examination-board, payroll, biometric, and offline-sync integrations are not enabled. The current forms are district data-entry workspaces and do not replace official registers, approvals, or source systems.

## Finance & Accounting workspaces

The Finance page links to separate workspaces for revenue, budget planning, commitments, ledger controls, treasury, payables/assets, grants/transfers, and audit/compliance. Records are stored in Firestore `finance_records`; create/update actions are appended to `finance_audit`.

To enable them, publish `firestore.rules` and sign in as an administrator or Finance staff account (`role: staff`, `department: finance`). Open `assets/css/assets/css/finance.html` to access the modules. These are record-capture and workflow-tracking foundations, not an authorized statutory ledger, IFMIS, revenue gateway, bank/payment execution service, payroll, or procurement system. Do not enter bank credentials or unnecessary personal/taxpayer data. The production PFM specification is in `DISTRICT-FINANCE-ACCOUNTING-MODULE-SPEC.md`; statutory authorities, official chart of accounts, approval limits, integrations and SoD controls require local approval and implementation before operational use.
