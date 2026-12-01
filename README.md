# district-admin-system
A web-based District Administration Management System (DAMS) for managing staff records, departments, and administrative workflows.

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
