# district-admin-system
A web-based District Administration Management System (DAMS) for managing staff records, departments, and administrative workflows.

## Public portal entry

The root `index.html` is the public landing page. Staff can sign in or request an account through `login.html`; new account requests remain pending until an administrator reviews them. Department workspaces continue to require an approved account.

## Public landing page slideshow

Administrators can add and remove captioned district photos in the **Public landing page slideshow** panel on the Admin Dashboard. Images are compressed in the browser to at most 600 KB, stored in the public Supabase Storage bucket `Uploads`, and described by rows in Neon PostgreSQL's `public.landing_slides` table. The public landing page reads the metadata through a Supabase Edge Function and displays each caption as both visible text and the image description. The gallery is limited to five photos; uploads accept JPEG, PNG, and WebP files up to 5 MB before compression.

To enable the slideshow:

1. Set the Supabase publishable key in `assets/supabase-storage.js`. This is a public client key; never put the Supabase service-role key or Neon connection string in browser code.
2. Ensure the public Supabase Storage bucket `Uploads` exists, allows public reads, and has a 3 MB file limit with JPEG and WebP MIME types allowed. Uploads and deletes are performed by the Edge Function using its server-side service-role secret.
3. Run `supabase/migrations/20261205000000_create_landing_slides.sql` in the Neon SQL editor.
4. Configure the Edge Function secrets in Supabase: `NEON_DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_GALLERY_BUCKET`, and `FIREBASE_PROJECT_ID`. Use the Neon connection string and Supabase service-role key only as server-side secrets.
5. Link the Supabase CLI to the project, set those function secrets, and deploy with `supabase functions deploy landing-gallery`.

The function validates Firebase ID-token claims against the configured project and asks Firestore to verify the token while reading the caller's own profile. It allows uploads or deletes only when that profile has `role: admin`. Its gateway JWT check is disabled because requests use Firebase tokens; admin authorization is enforced inside the function. Public gallery changes are refreshed within 30 seconds. Existing Firestore/Firebase Storage gallery photos are not migrated automatically; re-upload them through the Admin Dashboard.

The district logo saved by an administrator is displayed on the public landing page and across district workspaces. The `settings/branding` document is publicly readable for this purpose, while only administrators can change it. Publish the updated `firestore.rules` for the landing page logo to appear.

## Profile photo storage (Supabase)

Firebase Authentication and Firestore remain in use. New registration profile photos are stored in a private Supabase Storage bucket named `profile-photos`; existing Firebase photo URLs continue to be displayed.

Before enabling profile photo uploads:

1. Configure Firebase as a third-party authentication provider in the Supabase project, following Supabase's Firebase integration instructions. The browser uses the signed-in Firebase user's ID token for Storage access.
2. Create a **private** Storage bucket named `profile-photos`, with a 5 MB file-size limit and `image/jpeg`, `image/png`, and `image/webp` allowed MIME types.
3. Add the Supabase project URL and publishable key to `assets/supabase-storage.js`.
4. Run these policies in the Supabase SQL editor. They let signed-in app users read profile photos, while each user can only create, replace, or delete their own photo:

```sql
create policy "Authenticated users can read profile photos"
on storage.objects for select to authenticated
using (bucket_id = 'profile-photos');

create policy "Users can upload their own profile photo"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
);

create policy "Users can replace their own profile photo"
on storage.objects for update to authenticated
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
)
with check (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
);

create policy "Users can delete their own profile photo"
on storage.objects for delete to authenticated
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
);
```

Photo objects use the Firebase UID as their folder name. Supabase photo URLs are short-lived signed URLs generated when staff directories render. Existing Firebase Storage objects are not copied or deleted by this change.

## Staff profile updates

Staff can use the highlighted **Edit my profile** button in the left navigation or the top bar to update their own full name, job title, and profile photo from any department workspace. Email, department assignment, role, account status, and approval remain administrator-controlled. Publish the updated `firestore.rules` before enabling profile updates; self-service writes are limited to those profile fields.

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
