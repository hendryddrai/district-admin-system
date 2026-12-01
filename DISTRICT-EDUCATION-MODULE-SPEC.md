# District Education Department Module

## 1. Purpose, scope, and design principles

This specification defines a district education module for a District Management System (DMS), linking ECDE/nursery, primary, secondary, technical/vocational, government, private, and community-owned schools with sub-county inspectors, Centre Coordinating Tutors (CCTs), and the District Education Office (DEO).

The module supports school registry, termly and daily education operations, teacher deployment, inspection, infrastructure, grants, assessments, co-curricular activities, analytics, and authorized exchange with national systems. It is not a substitute for a student information system, payroll, national EMIS, examination-board registration portal, or statutory accounting system unless the responsible authority explicitly approves that use.

The specification uses Ugandan-style terminology (EMIS, UPE/USE, SMC/BoG, CCT) as requested. The applicable country and district policies must determine official identifiers, school classifications, academic calendar, grade names, assessment scales, reporting deadlines, disability categories, privacy rules, retention periods, and external system interfaces.

### 1.1 System principles

1. **Governed master data:** school identities, administrative boundaries, classes, subjects, school terms, teacher cadres, and indicator definitions have stable codes, named stewards, effective dates, and approval histories.
2. **Purpose-limited learner data:** use the minimum learner-level information required for education administration and authorized support. Routine district analytics use aggregates or pseudonymous identifiers.
3. **One source of truth per domain:** define the authoritative source for school identity, teacher employment/payroll, national examination results, and grant releases before integrating or reconciling records.
4. **Offline-first with attributable submissions:** drafts can be captured without connectivity; accepted/submitted states require server acknowledgement.
5. **Explicit provenance:** records carry source, author, school, academic year/term, schema version, submission/review state, and correction history.
6. **Human review for flags:** outliers and alerts prompt verification; the system does not silently rewrite enrollment, attendance, exam, or payroll data.
7. **Separation of duties:** data entry, school certification, district review, financial approval, and system administration are separate permissions where operationally feasible.
8. **Configurable compliance:** validation rules and thresholds are versioned and configurable by authorized officials, not hard-coded assumptions.

### 1.2 Decisions to confirm before production

| Topic | Baseline design assumption | Decision/authority required |
|---|---|---|
| Geography | District → sub-county/town council → parish/ward → village/community | Confirm authoritative boundary source, codes, geometry versions, and update process. |
| School universe | ECDE, primary, secondary, technical/vocational; government-aided, private, community-owned | Confirm registered school list, institution/campus distinctions, registration/licence status, and ownership/funding categories. |
| School codes | Preserve national EMIS/registration codes where available; issue an internal immutable ID | Confirm code authority, duplicate-resolution process, and policy for unregistered schools. |
| Academic calendar | Configurable academic year, terms, reporting periods, and deadlines | Confirm official calendar, holidays, census dates, and late-report windows. |
| Learner protection | Pseudonymous district learner reference; collect only required demographics | Confirm lawful basis, parent/guardian notices/consent, age rules, permitted OVC/SNE categories, access, retention, and referral protocols. |
| Teacher data | District deployment register, linked to authoritative registration/payroll identifiers where permitted | Confirm source of truth and access agreement for teacher registration and IPPS/payroll verification. |
| Finance | Track approved budgets, releases and school-reported expenditure; not statutory accounting | Confirm UPE/USE rules, allowable expenditure categories, evidence, approval matrix, and school-fee/PTA monitoring policy. |
| Examinations | Import or enter only authorized results and registration status | Confirm examination-board data-sharing agreements, candidate identifiers, result correction policy, and grading scales. |
| Biometrics | Optional future capability only | Confirm legal authority, necessity, DPIA, retention, consent/notice, alternatives, vendor controls, and security review before considering biometric data. |

## 2. Shared roles, scopes, and access model

Access is granted through roles and constrained by assigned school, cluster, sub-county, district, program, and purpose. Authorization must be enforced server-side. Users can hold multiple roles, but cannot exceed their granted scope. High-risk learner records, SNE details, OVC/vulnerability indicators, staff identifiers, finance, and examination data require explicit purpose-based access.

| Role | Scope | Typical permissions |
|---|---|---|
| Headteacher / School Director | One school or explicitly assigned campuses | Review and certify school submissions; manage local school profile, class setup, staff roster, inspection responses, and finance returns within authority. |
| School Data Clerk / EMIS Focal Person | One school | Create/edit drafts for enrollment, attendance, class aggregates, assets, assessments, and reports; submit to Headteacher; cannot certify own report when separation of duties applies. |
| Teacher / Class Teacher | Assigned classes/subjects | Record class attendance and authorized assessment summaries; see only assigned class learner data; no district-wide learner search. |
| School Bursar / Grants Focal Person | One school | Prepare grant receipt/expenditure and accountability records; no approval of own submitted expenditure where configured. |
| SNE / Safeguarding Focal Person | Assigned school/program scope | Access only minimum learner support/referral information required for safeguarding or accommodations. |
| Inspector of Schools | Assigned sub-county/cluster/schools | Schedule and conduct inspections, review school submissions, issue corrective actions, and view scoped quality indicators. |
| Centre Coordinating Tutor (CCT) | Assigned cluster/schools | Record coaching/academic support visits, teacher development, and follow-up; no unrestricted sensitive learner access. |
| District Inspector of Schools | District or assigned sub-district | Manage inspection plans and quality assurance, assign inspectors, review actions and escalate safety concerns. |
| DEO | District | District oversight, approvals/escalations, school master-list governance, policy configuration delegated to district, and district reports. |
| District Planner / EMIS Officer | District | Reporting calendars, indicator metadata, data quality, enrollment and performance analytics, approved extracts, and school reporting completeness. |
| District Sports Officer | District | Manage co-curricular calendars, event participation and aggregate outcomes; no access to unrelated learner support data. |
| District Education Finance Officer | District | Review grant allocations, releases, school budgets, expenditure reports, reconciliations, and finance summaries. |
| Partner focal person | Own organization, approved intervention and geography | Maintain own program footprint and submit permitted aggregate outputs; no learner-level data or access to other partners' records. |
| Auditor / Data Protection Officer | Approved audit scope, read-only | Inspect authorized records, access history, approvals, and exports; sensitive export is separately logged and restricted. |
| DMS administrator | Technical configuration scope | Manage accounts, permissions, infrastructure, and integration settings; no routine education-record access unless separately authorized and audited. |
| National / external service account | Endpoint-specific datasets only | Machine-to-machine exchange with least-privilege scopes, credential rotation, and reconciliation. |

### 2.1 Access and safeguarding controls

- Enforce school and geography scope for every read, search, report, export, and write, not just page navigation.
- Use pseudonymous learner IDs in district views. Direct identifiers and guardian contact details are available only to authorized school roles for a defined operational purpose.
- Restrict SNE category/detail, OVC/vulnerability, safeguarding, and referral details to explicitly authorized roles; ordinary dashboards display counts only.
- Do not collect detailed disability diagnoses unless required and authorized; prefer approved accommodation/support categories and accessible-service needs.
- No shared accounts. Require attributable accounts for approvals, financial actions, learner transfers, and examination registration changes.
- Emergency access is time-bound, reasoned, logged, and reviewed. Exports of learner, SNE, OVC, staff registration, payroll verification, or examination data are logged and may require approval.
- Regularly review active users, school assignments, role scopes, partner access, and access expiry.

## 3. Module specifications

### 3.1 School Registry and Geospatial Mapping

#### Core features and business rules

- Maintain one master school/institution directory with immutable `school_id`, national EMIS/registration codes, official and common names, aliases, school type/level, ownership, funding status, registration/licence status, operational status, and effective dates.
- Distinguish institution from campus/site. A multi-campus institution can have multiple sites, each with its own location, services, enrollment, assets, and reporting responsibilities.
- Support ECDE/nursery, primary, secondary, technical/vocational, and configurable combined schools. Preserve school level and education provider type as separate attributes.
- Model ownership (government, private, community, faith-based/other where approved), government-aided status, funding stream, day/boarding/mixed status, gender admission policy if lawfully maintained, and service packages.
- Record official EMIS/registration code, registration/licence number, issuer, status, evidence reference, and validity period. Do not equate an internally created school record with national registration.
- Maintain effective-dated grade/class/subject availability, school contacts, governance structure, academic calendar, languages of instruction where approved, and accessibility/service characteristics.
- Store geospatial point coordinates, coordinate reference system, precision, source, capture date, and optional catchment polygon. Link school sites and catchments to versioned parish/sub-county boundaries.
- Compute nearest-neighbor distance using active school sites and approved geodesic distance; display method/date and optionally filter by school level/service. It is a planning aid, not a road-travel estimate unless a road network is configured.
- Detect possible duplicates using code, normalized name, school type, ownership, and proximity. Require a registry steward to link, merge, or reject candidates; never delete school history.
- School status workflow: proposed → verification pending → active → suspended/closed. Deactivation is effective-dated and preserves historical reports, learner transfers, grants, inspections, and examination records.
- Keep catchment population and boundaries sourced/dated. Support overlap and underserved-area review without requiring catchments to be mutually exclusive.

#### User roles and permissions

- Headteacher: view own school, propose profile/campus/service corrections, request code verification.
- Inspector/CCT: view assigned directory and school map, submit verification observations; cannot alter official identifiers.
- DEO / delegated registry steward: approve identity, codes, status, ownership and level changes; resolve duplicates and boundary relationships.
- Planner: manage geographic reference versions and run coverage analysis; publish approved boundary releases.
- Partner: see approved public/operational school attributes and their assigned sites only.
- Administrator: configure technical access; no business approval by virtue of technical role.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `School` | `school_id`, official EMIS code, name, provider type, levels, ownership, government-aided/funding status, registration state, operational state; parent of campus sites and academic-year data. |
| `SchoolSite` | School, site code/name, coordinates, precision/source/date, day/boarding/mixed status, address, operational status. |
| `SchoolStatusHistory` | School/site, status, effective dates, reason, evidence, approver. |
| `SchoolRegistration` | School, authority, code/registration number, type, status, effective/expiry dates, verification record. |
| `AdministrativeUnit` | Stable code, unit type, parent ID, geometry/version, effective dates. |
| `SchoolGeographyAssignment` | Site, parish/sub-county, relationship type (located-in/catchment), effective dates. |
| `SchoolCatchment` | Site, unit or polygon, population estimate, method/source/date. |
| `SchoolService` | Site, grade/level/service, subject/program, boarding/day provision, capacity/status, effective dates. |
| `SchoolContact` | School/site, contact role, details, visibility classification, validity dates. |
| `SchoolLink` | Source and receiving school/site, relationship type (feeder, shared campus, transition), effective dates. |
| `GeoDatasetVersion` | Source authority, version/date, coordinate system, import metadata. |

#### Primary screens and workflows

1. **Master school list/map:** filter by level, ownership/funding, registration, status, sub-county, grade range and service; show last verified date and distance/coverage layers.
2. **School profile:** identity, codes, licence evidence, campuses, ownership, grades, governance, catchment, reporting assignments and history.
3. **Register/correct school:** draft → duplicate/code checks → location/evidence → inspector verification → DEO approval → publish.
4. **Map and coverage planner:** show boundaries, school sites, feeder/neighbor relationships, catchment overlap, travel-distance assumptions and underserved locations.
5. **Change/duplicate queue:** compare proposed/current values, historical data impact, evidence, approver, decision and audit trail.

### 3.2 Learner Enrollment, Attendance and Special Needs (EMIS Core)

#### Core features and business rules

- Support academic year, term, school, site, grade/class, and program dimensions with effective dates. Class/grade and enrollment definitions are versioned and configurable.
- Capture termly enrollment by class/grade, age, gender, OVC/vulnerability classification where authorized, and approved SNE/support category. The primary district report is aggregate; learner-level records are limited to school operational workflows.
- Allow age to be derived from date of birth only where lawful and necessary; do not expose exact birth dates in aggregate reporting. Prefer age bands in district extracts.
- Distinguish enrolled, active, transferred-in, transferred-out, completed, withdrawn, dropped out, repeated, deceased (only if legally required), and unknown. Each status transition requires effective date, actor, reason code, and source.
- Daily attendance records are class/date based, with present, absent, late, excused, and school-closed/not-in-session states. A school closure is not learner absence. Do not imply biometric attendance is active unless approved and integrated.
- Support class roll and bulk attendance entry, offline capture, teacher/class assignment, correction request, and Headteacher review. Corrections retain prior state.
- Detect prolonged absence and dropout risk using configurable consecutive-day/period thresholds; alerts are prompts for school follow-up, not automatic dropout classification.
- Learner transfer workflow: initiate from sending school, create transfer reference, receiving school accepts/rejects or requests clarification, district handles unresolved/closed-school cases. Never create duplicate active enrollment silently.
- Link learner SNE/support profile using minimum necessary categories, accommodation needs, accessible learning arrangements, and referral status. Restrict detail; never infer a disability from attendance or assessment data.
- OVC/vulnerability data is highly sensitive. Use approved categories, capture only with a defined lawful purpose and role, avoid unnecessary narrative, and display only aggregated counts outside authorized school support workflows.
- Termly census snapshot freezes approved enrollment counts by school/class for reporting; corrections after submission create a revision with reason, not a rewrite.
- Validate class totals against school totals; require explicit zero/not-applicable states; prevent double-counting a learner across active schools for the same period unless an authorized dual-enrollment program is defined.

#### User roles and permissions

- Class teacher: attendance and class-level assessment for assigned learners only; submit corrections through workflow.
- School data clerk: maintain enrollment, term snapshots, transfers and aggregates; access approved school learner records.
- Headteacher: certify school term reports and resolve school-level duplicates/transfers.
- SNE/safeguarding focal person: access limited support/referral fields for assigned learners and cases.
- Inspector/CCT: view school/sub-county aggregates and trends; no unrestricted identifiable learner browsing.
- Planner/DEO: view district aggregates and data-quality flags; identifiable access only under an approved purpose.
- Examination/EMIS integration: exchange only approved identifiers/fields; no bulk export beyond contract scope.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Learner` | Pseudonymous immutable learner ID, minimal identity fields, school-scoped identifiers, restricted demographics; no universal national identifier assumed. |
| `LearnerIdentityAlias` | Learner, school/local identifier, effective dates, source/verification state; supports matching without overwriting aliases. |
| `AcademicYear` / `Term` | Calendar version, year/term code, start/end dates, census date, submission deadlines. |
| `ClassGroup` | School/site, grade/class, stream, academic year, class teacher, capacity where defined. |
| `Enrollment` | Learner, school/site, class, program, start/end dates, status, transfer references; supports history and school-year snapshot. |
| `EnrollmentSnapshot` | School/class/term, disaggregation dimensions, count, source, submission/review state, revision. |
| `AttendanceSession` | School/class/date/session, school-open state, recorder, source/device. |
| `AttendanceEntry` | Session, learner, attendance state, correction history; unique per learner/session. |
| `LearnerTransfer` | Learner, sending/receiving school, request/acceptance state, dates, reason, references, approvals. |
| `LearnerSupportProfile` | Learner, approved SNE/support category, accommodation, review date and restricted scope. |
| `VulnerabilityClassification` | Learner, approved OVC category, effective dates, verification source, sensitivity label and consent/notice metadata. |
| `AttendanceAlert` | Learner/class, rule version, trigger dates, assigned follow-up, state and disposition. |
| `CensusSubmission` | School/term snapshot, revision, submitter, certification and district review. |

#### Primary screens and workflows

1. **School EMIS home:** term reporting progress, class totals, overdue submissions, data-quality flags and unresolved transfers.
2. **Enrollment/class register:** import or enter enrollment, assign grade/class, record approved categories, detect duplicates.
3. **Daily attendance:** class roll, bulk present/absent, closure/session control, late/absence patterns, offline sync status.
4. **Term census form:** aggregated class counts with disaggregation, validation against class rolls, submit → Headteacher certify → district review.
5. **Attendance follow-up queue:** explain rule/threshold, assign school follow-up, record contact/action and disposition; restrict learner identity.
6. **Transfer workspace:** initiate → validate destination → sending school release → receiving school accept → update active enrollment; audit every transition.
7. **SNE support view:** role-restricted supports and accommodations; avoid exposing sensitive profile in ordinary class reports.

### 3.3 Teacher Management, Deployment and Attendance (TMIS)

#### Core features and business rules

- Maintain cadre/qualification/subject codes and versioned approved establishment ceilings by school level, ownership, location, and policy year.
- Compare authorized establishment, funded posts (if available), deployed headcount, active FTE, vacancies and temporary/contract staff distinctly.
- Maintain minimum teacher record: internal staff ID, name/contact only as necessary, cadre, qualification/award, registration/licence status, subject specialization, school deployment, effective dates, and source verification. Restrict personal identifiers and credentials.
- Capture teacher registration numbers and payroll/IPPS verification status only where an authorized data-sharing agreement exists; store verification state, timestamp, source and masked reference, not payroll credentials or full payroll records.
- Teacher may have multiple assignments only with effective-dated FTE/time allocation. Prevent a single full-time assignment from being counted as 1.0 at multiple schools.
- Manage teacher transfers, acting assignments, leave categories and approval status with history. Leave records are restricted; district views use aggregates.
- Provide school timetable/duty roster and teacher-to-class/subject assignment; flag uncovered subjects/classes and overlapping assignments.
- Capture daily attendance as present, absent, late, approved leave, off-site duty, school closed, or unknown. Mobile check-in may record time/location only with notice, policy, and device permission; geolocation is not covert tracking.
- Biometrics are not part of MVP. Any biometric workflow requires legal authority, necessity assessment, privacy impact assessment, fallback/non-biometric process, retention and vendor/security review.
- Payroll verification is an administrative status, not proof of employment or attendance; only the payroll authority can confirm official payroll status.

#### User roles and permissions

- Headteacher / school HR focal person: maintain local staff assignment, subject/roster data and attendance; submit changes for approval.
- Teacher: view own assignments/roster and submit corrections/leave request if self-service enabled.
- Inspector/CCT: view assigned-school staffing and roster coverage; record coaching and deployment observations.
- District HR/DEO: manage norms, deployment, transfers and verification workflows; approve designated changes.
- Finance/Payroll integration account: return scoped verification status only; cannot modify education assignments.
- Planner: view aggregate staffing gaps and subject coverage.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Teacher` | Internal ID, minimal identity/contact data, cadre, active state, sensitivity classification. |
| `TeacherCredential` | Teacher, qualification, issuing body, registration reference (masked), verification status/source/date/expiry. |
| `TeacherSubject` | Teacher, subject code, qualification/competence, effective dates, verification. |
| `TeacherAssignment` | Teacher, school/site, role/cadre, FTE, start/end dates, appointment type, approval and source. |
| `TeacherEstablishmentNorm` | School category/level, cadre/subject, approved ceiling, policy version, year/effective dates. |
| `PayrollVerification` | Teacher reference, external system, masked payroll reference, status, verification timestamp, consent/legal basis metadata. |
| `TeacherTransfer` | Teacher, source/destination, requested/effective dates, approvals, reason and status history. |
| `LeaveRequest` / `LeaveRecord` | Teacher assignment, category, dates, decision, approver, limited medical detail (prefer none). |
| `TeachingAssignment` | Teacher, school, class, subject, timetable slot, academic term, revision. |
| `TeacherAttendanceSession` / `TeacherAttendanceEntry` | School/date/shift and teacher attendance state, evidence method, correction and review history. |
| `Roster` / `RosterSlot` | School, period, class/subject/shift, assigned teacher, coverage state. |

#### Primary screens and workflows

1. **School TMIS dashboard:** establishment vs deployed FTE, subject coverage, roster gaps, verification status, attendance summary.
2. **Teacher profile and assignment:** minimum profile, credentials, school history, subject codes, approval and transfer history.
3. **Establishment planner:** norms by school type/level, authorized changes and shortage reports.
4. **Timetable and roster editor:** assign teacher/class/subject; detect collisions and uncovered lessons.
5. **Attendance/leave workspace:** daily state entry and review; approved leave/off-site duty distinct from absence.
6. **Transfer and payroll verification queue:** district approval and authoritative source status; do not edit external payroll.

### 3.4 School Inspection, Quality Assurance and Governance

#### Core features and business rules

- Maintain versioned inspection templates for classroom observation, lesson planning, scheme of work, learner safety, hygiene/WASH, accessibility, school governance, and other approved standards.
- Schedule visits by inspector/CCT, assigned school/cluster, visit type, target date, purpose, and notification state. Track planned, in progress, submitted, reviewed, follow-up due, and closed.
- Capture observation scores using configured scales with rubric definitions; store evidence reference and narrative only as necessary. Do not use a numeric score without its template/version and scale.
- Classroom observations are sampled; clearly distinguish observed sample from school-wide claim. Avoid recording learner names in evidence by default.
- Record safeguarding or immediate safety concerns through a restricted escalation channel with response deadline and access logging; do not expose sensitive case details to general inspection reports.
- Generate corrective action plans with finding, severity, recommended action, owner, due date, evidence of completion, verifier, status, and overdue escalation.
- Findings may be accepted, disputed, or corrected; inspection report is signed/submitted and then immutable except through an addendum or formal revision.
- Track School Management Committee (SMC), Board of Governors (BoG), PTA leadership and meeting/oversight records, terms of service, representation and training as approved. Do not store unnecessary personal data of committee members.
- CCT coaching visits and inspector compliance visits are separate visit types, with distinct outputs and escalation rules.
- Use risk-based inspection scheduling based on configurable signals; explain inputs and retain official scheduling override reason.

#### User roles and permissions

- Inspector: schedule and conduct assigned inspections; submit findings and actions.
- CCT: record assigned academic-support visits and coaching actions; no access to restricted safeguarding case details unless delegated.
- Headteacher: view/respond to school inspection, submit evidence and action updates, challenge factual errors.
- District Inspector/DEO: approve templates, assign visits, review reports, escalate safety and verify corrective actions.
- Planner: district-level aggregate quality data and trends.
- Auditor: read-only approved inspection/audit history with restricted evidence access.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `InspectionTemplate` / `InspectionTemplateVersion` | Template type, rubric criteria, scoring scale, standards references, effective dates. |
| `InspectionSchedule` | School/site, visit type, inspector/CCT, planned date, risk reason, notification and state. |
| `InspectionVisit` | Schedule, actual dates, participants, version, status, report version and sign-off. |
| `InspectionObservation` | Visit, criterion, score/value, evidence reference, sampled scope, comments and sensitivity. |
| `Finding` | Visit, category/severity, description, evidence, response state, appeal/correction history. |
| `CorrectiveAction` | Finding, owner, deadline, action, evidence, verifier, escalation/status history. |
| `GovernanceBody` | School, type (SMC/BoG/PTA), effective dates, status, meeting schedule. |
| `GovernanceMember` | Body, role, term dates, minimal contact/representation fields, privacy scope. |
| `GovernanceMeeting` | Body, date, topics, attendance aggregate/minimum names, decisions/actions. |
| `CoachingVisit` | CCT, school/teacher cohort, focus area, observations, agreed support actions and follow-up. |

#### Primary screens and workflows

1. **Inspection planner/map:** visit calendar, assigned schools, overdue follow-ups, risk indicators and district coverage.
2. **Mobile inspection checklist:** template-versioned questions, observations, evidence upload queue, offline status, review/sign-off.
3. **School response portal:** findings, factual correction request, action owner, due date and evidence submission.
4. **Corrective-action board:** severity, ageing, owner, verification and escalation.
5. **Governance register:** SMC/BoG/PTA composition, term expiry, meeting cadence and actions.
6. **CCT coaching log:** visit purpose, coaching activity, resources, agreed support and follow-up; separate from formal compliance report.

### 3.5 Infrastructure, Textbooks and Asset Management

#### Core features and business rules

- Maintain school/site infrastructure inventory: classrooms by usable condition, laboratories, libraries, teacher housing, offices, sanitation blocks/stances by boys/girls/staff/accessibility, water source and functionality, ICT labs/devices, power, and accessibility features.
- Record counts and condition as of an inspection/inventory date, with assessor/source, evidence reference, and correction history. A count is not current indefinitely; dashboards show observation age.
- Calculate pupil-to-classroom and learner-to-desk ratios only against enrollment for the same school/site and academic period; label denominator and period. Flag impossible or policy-threshold ratios for review without changing the values.
- For latrine stance ratios, use locally approved definitions, available/functional stances, learner counts and gender/site disaggregation; distinguish staff facilities and accessible facilities.
- Track textbooks by subject/class/title/edition, quantity, condition, source, distribution date, and school site. Calculate textbook-to-pupil ratios using corresponding class enrollment and inventory period; do not combine incompatible editions or units.
- Manage assets with asset tag (where available), category, owner/funder, acquisition date/value if authorized, condition, location, maintenance history, warranty, transfer and disposal approval.
- Manage construction/maintenance projects with scope, school, location, budget/source, contractor, milestone, inspection, safety, completion evidence, defect list, retention/contract status, and approvals.
- Separate planned, committed, in-progress, completed, and accepted works. A project marked completed requires authorized verification/acceptance evidence.
- Capture water source type and functionality at the observation date; do not infer safe drinking water status from source alone.
- GIS layers may show facility condition or project coverage only at an approved disclosure level.

#### User roles and permissions

- School data clerk/headteacher: submit inventory and maintenance requests; verify school receipt and condition.
- Inspector: record observed counts/conditions during a visit; attach evidence with minimization.
- District planner/education officer: manage standards, compare ratios, approve infrastructure priorities.
- District engineer/works officer (if assigned): manage project milestones, technical inspections and acceptance.
- Finance officer: read approved project and funding status; approve only within delegated finance role.
- Partner: submit project footprint/progress for own approved activities; cannot edit school master assets.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `InfrastructureInventory` | School/site, observation date, inventory version, assessor, overall status. |
| `InfrastructureAsset` | Site, asset type, count/identifier, condition, functionality, accessibility, source/date. |
| `SanitationFacility` | Site, user group, stance count, usable count, accessibility and condition. |
| `WaterPoint` | Site, source type, functionality, test/reference date and approved quality status. |
| `TextbookStock` | Site, class, subject, title/edition, owned quantity, usable quantity, source/date. |
| `AssetRegisterItem` | Tag, site, asset type, owner/funder, acquisition/condition, movement and disposal history. |
| `MaintenanceRequest` | Asset/site, issue type/priority, requester, estimate, approval, status and work evidence. |
| `ConstructionProject` | School/site, type, funding source, budget, contractor reference, schedule, status and acceptance. |
| `ProjectMilestone` | Project, milestone, planned/actual dates, evidence, reviewer and state. |
| `InfrastructureMetric` | Metric definition/version, inventory, enrollment snapshot, formula, numerator/denominator and validation result. |

#### Primary screens and workflows

1. **School infrastructure profile:** inventory by type, condition, counts, last verified and evidence.
2. **Textbook inventory:** title/edition by grade/subject, usable quantity and calculated pupil ratio.
3. **Infrastructure inspection:** count/condition capture, functional status, accessibility and validation flags.
4. **Maintenance request:** submit → prioritize → approve/fund → assign → complete → verify/close.
5. **Project tracker/map:** site, budget, milestone, partner/contractor, risk, technical inspection and acceptance.
6. **District gap dashboard:** ratios by period and level, condition, water/WASH, ICT, accessibility, and data age.

### 3.6 Capitation Grants, School Finance and Partner Tracking

#### Core features and business rules

- Maintain financial year, term, funding source and official allocation formula version. Track eligible enrollment snapshot, calculated entitlement, approved allocation, release, receipt acknowledgement, budget, commitment, expenditure and balance separately.
- Model UPE/USE capitation grants and other approved funding streams. Calculate indicative allocations only from approved policy formula and a certified enrollment snapshot; final entitlement requires authorized approval.
- Track termly disbursement schedule, payment reference, amount, date, receiving school, bank/payment confirmation reference where permitted, discrepancies, reversals, and reconciliation.
- School-level budget/expenditure is line-item operational accountability: planned amount, approved amount, expenditure date/category, activity, amount/currency, evidence reference and review status.
- Do not store bank credentials or payment card data. Mask account identifiers and restrict access. Payment status must be sourced from an authorized financial system or verified evidence.
- PTA levies and school fees are sensitive, policy-regulated information. Record only approved aggregate fee/levy categories, published schedule, exemptions/waivers aggregate, complaint/monitoring status, and applicable policy. Do not expose individual household debt or learner payment history in district dashboards.
- School finance records have preparer, reviewer and approver workflow; a person cannot approve their own submission where segregation is required. Corrections to approved reports are revisions with reason and approval.
- Partner registry includes organization, agreement, program, intervention, geography, schools, dates, target groups, indicators and reporting contact. Partner updates are scoped to own organization/program.
- Map partner activities such as feeding, scholarships, literacy, infrastructure and teacher development by sub-county/school/time. Overlap is a coordination flag, not proof of duplication or impropriety.
- Support school/partner activity reports with aggregate results and progress against commitments; never share learner lists with partners without an approved lawful basis and agreement.
- Finance exports are versioned, permissioned, watermarked where appropriate, and logged.

#### User roles and permissions

- School bursar/finance focal person: prepare budgets, receipt acknowledgements, expenditures and evidence references.
- Headteacher: certify school reports and sign for receipt within delegated authority.
- District finance officer/DEO: configure grant rounds, validate calculations, approve allocations/releases and reconcile reports.
- Planner: read approved aggregate utilization and school coverage.
- Partner focal person: manage own program footprint and report own aggregates.
- Auditor: read-only finance transactions and approval trail in authorized scope.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `FundingSource` | Code, source type, restriction, currency, responsible authority, effective dates. |
| `GrantProgram` | Program, grant reference, rules/formula version, allowed uses, period and funding source. |
| `EnrollmentSnapshot` | Certified school/term counts and disaggregation used in entitlement calculation. |
| `GrantAllocation` | School, program, period, formula version, eligible denominator, calculated/approved amount, approver. |
| `Disbursement` | Allocation, amount/date, payment reference, receiving acknowledgement, state/reconciliation. |
| `SchoolBudget` / `BudgetLine` | School, year/term, program, activity/category, requested/approved amounts and version. |
| `SchoolExpenditure` | Budget line, date, amount/currency, activity/reference, evidence, submitter and review state. |
| `FinanceReview` | Record/version, reviewer decision, variance, comment, timestamp and approvals. |
| `FeePolicyRecord` | School, approved fee/levy category, amount/range, policy reference, period and status; aggregate/non-household. |
| `PartnerOrganization` | Organization, agreement/contact, active status, scope and privacy terms. |
| `PartnerProgram` | Organization, intervention, target group, indicators, dates, agreement and reporting cadence. |
| `ProgramFootprint` | Partner program, geography/school, activity, planned/actual coverage, dates and status. |
| `PartnerActivityReport` | Program, period, aggregate indicators, status, review and correction history. |
| `OverlapReview` | Intersecting programs/footprints, owner, coordination outcome, rationale and actions. |

#### Primary screens and workflows

1. **Grant round setup:** source, policy/formula version, eligible school list, reporting periods and approval matrix.
2. **Allocation calculator/review:** certified enrollment snapshot, calculation, exception review and DEO approval.
3. **School grant workspace:** expected allocation, release status, receipt confirmation, budget and expenditure reporting.
4. **District accountability dashboard:** releases, reports due, expenditure status, reconciliation variances and school-level drill-down.
5. **Partner registry/map:** organization, intervention, target group, geography and coverage overlap.
6. **Fee/levy monitoring:** approved aggregate schedule, policy compliance review, complaints and corrective action; no individual learner balances.

### 3.7 Assessments, Examinations and Co-Curricular Tracking

#### Core features and business rules

- Configure academic year, term, grade, subject, assessment type, grading scale, rubric/version and submission deadlines. Support termly continuous-assessment summaries separately from mocks and national examinations.
- Store learner-level marks only at school scope when operationally required; district analytics use aggregates by grade, subject, gender and approved groups. Enforce access restrictions and age-appropriate data protection.
- Support assessment entry/import with range validation, missing/not-assessed distinct from zero, moderation/review state, correction history and grade calculation based on the configured version.
- National examination registration is a controlled workflow: eligible candidate roster → school verification → authorized submission/export → examination-board receipt/status → candidate correction workflow. Do not claim successful registration before external acknowledgement.
- Capture national examination performance only from authoritative result source or a verified import. Preserve original grade/score, source, result version, correction status, and mapping to local grade scale.
- Analytics include participation, pass rates, grade/division distribution, subject performance, completion, gender parity, and year-over-year comparison. State denominators, cohort definition, missing data and grading version.
- Do not compare results across incompatible grade scales or changed examinations without an explicit crosswalk and caveat. Suppress small cells when subgroup reporting could identify learners.
- Co-curricular events include sports, music/dance/drama, debate, science fairs and other approved activities. Track event, level, host, date, school/team participation, aggregate results, awards, safety arrangements, and expenses if authorized.
- Avoid public display of learner names, images or results without documented permissions and policy.

#### User roles and permissions

- Teacher/examination focal person: enter class assessment summaries, verify candidate lists and prepare permitted registration.
- Headteacher: approve school assessment and candidate submissions.
- Inspector/CCT: review assessment quality and curriculum support aggregates.
- District planner/EMIS officer: district analysis and data-quality review.
- District sports officer: manage events, participation and results.
- Examination integration account: scoped data exchange and receipt tracking.
- Learner/guardian portal, if introduced: only own records through strong identity verification and policy-approved disclosure.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Subject` / `GradeLevel` | Stable code, curriculum/version, grade mapping and effective dates. |
| `AssessmentDefinition` | Assessment type, scale/rubric, weights, pass threshold, version and term. |
| `AssessmentResult` | Learner/class, subject, assessment, score/grade, missing state, moderator, source and revision. |
| `AssessmentAggregate` | School/class/term/subject, numerator/distribution, reporting state and calculation version. |
| `ExamSession` | Board, exam type/year, registration/results deadlines, external identifiers and status. |
| `ExamCandidate` | Learner, school, exam session, candidate reference, subjects, consent/eligibility verification and status. |
| `ExamSubmission` | Candidate batch, school certification, export version, transmission/receipt state, rejects and reconciliation. |
| `ExamResult` | Candidate/session/subject, authoritative score/grade, source version, correction and publication state. |
| `GradeScale` | Scale version, score boundaries, division/grade mapping, effective dates and authority. |
| `CoCurricularEvent` | Event type, host, level, date/location, safety plan, organizer and status. |
| `EventParticipation` | Event, school/team, activity/category, participant totals, result/award and evidence. |

#### Primary screens and workflows

1. **Term assessment setup:** select subjects/classes, assessment versions, rubric and due dates.
2. **Class assessment workspace:** enter/import marks, missing states, validate, moderate and certify.
3. **Examination registration queue:** candidate check → school certify → export/submit → external receipt → discrepancy resolution.
4. **Results dashboard:** subject and grade performance, pass/division distributions, parity and comparisons with caveats.
5. **Co-curricular calendar:** district events, school registration, participation, results, safety and follow-up.
6. **Results correction workflow:** controlled request → source verification → approval → versioned correction and audit.

### 3.8 Analytics, Dashboards, Security and Interoperability

#### Core features and business rules

- Provide role-specific dashboards for school, cluster/sub-county and district users. Show academic year/term, source, refresh time, denominator, definition version, and caveats.
- School dashboards: enrollment, attendance, class size, teacher coverage, inspection actions, infrastructure, grants, assessment completion and upcoming deadlines.
- Inspector/CCT dashboards: assigned-school reporting completeness, visit schedules, corrective actions, coaching, attendance/enrollment signals and quality trends.
- DEO/planner dashboards: district school coverage, enrollment/gender parity, teacher gaps, infrastructure ratios, grant accountability, inspection status, examinations and partner footprint.
- Do not combine incompatible academic periods, school classifications, grading scales, definitions or sources without explicit harmonization.
- Data quality measures include completeness, timeliness, validity, consistency, uniqueness, plausibility, revision frequency, and denominator/exclusion reporting.
- Enforce RBAC and attribute-based school/geography/program scope at API and data access layer. Front-end hiding alone is not authorization.
- Require secure authentication, TLS, encryption at rest, managed secrets/keys, backups, restore tests, session control, rate limits, secure dependency updates and incident response.
- Immutable/tamper-evident audit events cover sign-in, sensitive reads, search, create/update/void, approvals, exports, access changes, integration activity, sync conflict and emergency access. Record actor, resource, action, time, source/device, reason and correlation ID; avoid copying sensitive payloads into logs.
- Apply privacy-by-design: data classification, minimization, purpose limitation, notice/consent policy where applicable, retention schedule, lawful data sharing, breach process, small-cell suppression and controlled exports.
- Interoperate with national EMIS using approved identifiers, organizational-unit mappings, academic calendar, indicator definitions and versioned API or file exchange. Stage imported master data for review before publishing.
- Examination-board integration requires authorized candidate identifiers, supported interface, schema/terminology mapping, secure submission, external receipt/reject handling and reconciliation. Never equate local export with official registration.
- Payroll/IPPS integration returns only authorized verification status and masked references. Payroll is the authoritative source for payroll facts; the DMS cannot update payroll.
- Use an integration gateway with scoped service accounts, OAuth2/OIDC or mutual TLS as approved, key rotation, validation, idempotency, retries/backoff, dead-letter queue, correlation IDs, monitoring and reconciliation.
- Biometrics and geolocation are opt-in future capabilities subject to lawful authority, necessity, impact assessment, alternatives and controls.

#### User roles and permissions

- Headteacher/data clerk: school dashboard, own records and exports approved for school.
- Teacher: assigned class and subject dashboard.
- Inspector/CCT: assigned cluster/school aggregates, inspections and coaching; sensitive learner data excluded by default.
- DEO/District Inspector/Planner/Sports Officer/Finance Officer: functional district views with role-specific data domains.
- Partner: own project footprint and approved aggregate indicators.
- Auditor/DPO: authorized audit view, export monitoring and data-protection review.
- National EMIS/examination/payroll services: endpoint-scoped machine access only.
- DMS administrator: technical access; all privileged configuration actions audited.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `UserAccount` | Identity-provider subject, status, authentication metadata. |
| `Role` / `Permission` | Role code, resource/action, policy version. |
| `ScopeAssignment` | User/service account, school/cluster/geography/program scope, effective dates, grantor and expiry. |
| `AuditEvent` | Actor, action, resource ID/type, timestamp, device/source, purpose/reason, outcome, correlation/integrity metadata. |
| `DataClassification` / `RetentionPolicy` | Data category, allowed purpose, role access, retention and archival/deletion action. |
| `DashboardDefinition` | Role, approved data sources, calculation/indicator versions, filters and display rules. |
| `DataQualityMetric` | Rule/definition version, source, period, result, denominator and refresh date. |
| `IntegrationEndpoint` | External system, owner, endpoint, auth method, scopes, schema/version and health. |
| `ExternalCodeMapping` | Local school/grade/subject/period code ↔ external code, version, effective dates and verification. |
| `DataExchangeJob` | Endpoint, dataset/version, period, batch/reference, payload hash, status, errors, retries and acknowledgement. |
| `SyncOperation` | Device/client ID, local change UUID, entity/version, received/accepted/rejected/conflict status and timestamps. |
| `ExportRequest` | User, dataset, purpose, scope, approval, filters, generated file reference, expiry and access history. |

#### Primary screens and workflows

1. **Role-specific home:** prioritized tasks, reports due, alerts and sync state.
2. **School performance dashboard:** term-level indicators with drill-down limited to authorized class/school scope.
3. **Cluster/sub-county inspector dashboard:** school comparison, schedule, overdue actions and data-quality flags.
4. **District education dashboard:** map, enrollment, staffing, inspection, infrastructure, grants, partner presence and assessments.
5. **Data-quality workbench:** invalid/missing/duplicate/outlier queues with source values, rule version, owner, disposition and audit.
6. **Access administration:** role/scope assignment, approval, expiry, recertification and emergency access review.
7. **Audit/export monitor:** sensitive record access, downloads, approvals, API and sync events.
8. **Interoperability console:** endpoint health, mappings, queued/rejected submissions, acknowledgements and reconciliation.

## 4. System-wide ERD / data-model overview

The core model is relational-first, with geospatial support for school sites and boundaries. Document/object storage may hold offline bundles, evidence files, or immutable payload snapshots, but identities, assignments, approvals, enrollment states, and financial transactions should retain relational integrity.

```text
AdministrativeUnit (parent_id) ──< SchoolGeographyAssignment >── SchoolSite
                                         │                         │
                                         │                         ├──< SchoolService
                                         │                         ├──< ClassGroup ──< Enrollment >── Learner
                                         │                         │                     └──< AttendanceEntry
                                         │                         ├──< TeacherAssignment >── Teacher
                                         │                         │          └──< TeachingAssignment
                                         │                         ├──< InspectionVisit ──< Finding ──< CorrectiveAction
                                         │                         ├──< InfrastructureInventory
                                         │                         ├──< GrantAllocation ──< Disbursement
                                         │                         ├──< SchoolBudget ──< SchoolExpenditure
                                         │                         ├──< AssessmentAggregate
                                         │                         └──< ExamSubmission ──< ExamCandidate
                                         │
AcademicYear ──< Term ──< EnrollmentSnapshot / CensusSubmission / AssessmentDefinition
Learner ──< Enrollment ──< LearnerTransfer
Learner ──< AssessmentResult / ExamCandidate / LearnerSupportProfile [restricted]
Teacher ──< TeacherCredential / TeacherSubject / TeacherTransfer / LeaveRecord
SchoolSite ──< InfrastructureAsset / TextbookStock / ConstructionProject
SchoolSite ──< GovernanceBody ──< GovernanceMember / GovernanceMeeting
PartnerOrganization ──< PartnerProgram ──< ProgramFootprint >── AdministrativeUnit/SchoolSite
UserAccount ──< ScopeAssignment >── Role/Permission
UserAccount ──< AuditEvent / ExportRequest
IntegrationEndpoint ──< DataExchangeJob ──< ExternalCodeMapping
```

### 4.1 Common schema conventions

- Use immutable opaque primary keys (UUID or equivalent); store national EMIS, registration, examination, and payroll references as separate sourced identifiers.
- Effective-date school ownership, registration, status, teacher assignment, grade offering, norms, policy, boundary, and external mappings.
- Store timestamps in UTC; represent academic dates/periods according to the official local academic calendar and timezone.
- Every mutable business record should include actor/source, created/updated timestamps, record version, and review state where appropriate.
- Use controlled codes with definitions, version and effective dates; retain the exact code set used for historic records.
- Distinguish unknown, not collected, not applicable, absent, zero and school-closed; do not overload null or zero.
- Store sensitive data in segregated, role-protected records or fields. Analytics datasets use pseudonymous or aggregated data.
- Approved reports and financial transactions use append-only revisions/reversals. Do not silently overwrite certified or posted values.
- Evidence attachments require access controls, encryption, malware scanning, retention policy, and secure references; avoid images identifying learners unless explicitly authorized.
- Add uniqueness constraints for school code, active enrollment per learner/period, attendance per learner/session, school/period report, grant transaction references and idempotent integration keys.
- Soft-void with reason and approval where historical accountability is required; deletion only under approved retention and privacy policy.

## 5. Offline synchronization and data-validation strategy

### 5.1 Offline-first synchronization

1. **Encrypted local store:** cache only assigned schools, classes, academic periods, forms, code lists, and minimum learner data required for authorized tasks. Use platform secure storage for keys and device lock requirements.
2. **Scoped downloads:** data payloads are filtered server-side to the user’s school/class/cluster assignment. District-wide learner records must never be downloaded to a school or inspector device without a defined need.
3. **Local change envelope:** every operation has a client UUID, entity ID, user/device ID, local timestamp, schema version, base record version, parent references, and pending/sending/accepted/rejected/conflict state.
4. **Outbox and priorities:** sync submissions in dependency order; prioritize safeguarding/safety notifications only through approved secure workflows. Use bounded batches, compression, resumable transfer, exponential backoff and idempotency.
5. **Server receipt:** return authoritative ID/version, validation results, rejection reason and server receipt timestamp per operation. “Saved on device” is not “submitted” or “received.”
6. **Conflict resolution:** immutable attendance/report submissions and financial transactions use append-only revisions. Editable records use optimistic concurrency and field-level comparison. Never use last-write-wins for learner status, examination results, approval, grants or audit.
7. **Transfer and enrollment collision:** reconcile duplicate/overlapping enrollment against an active enrollment constraint; route conflicts to school/district review, not automatic merge.
8. **Permission expiry:** cache access with bounded offline authorization leases. Revocation invalidates offline scope at next contact; lost-device process can revoke credentials and local keys where supported.
9. **Operational status:** display last successful sync, pending operation count, rejected/conflicting records, data age and retry action. Diagnostics must omit learner payloads.
10. **Recovery:** documented backup, restore, RPO/RTO, device loss, offline backlog reconciliation and disaster recovery tests.

### 5.2 Data validation and anomaly detection

- **At entry:** required fields, controlled codes, dates within academic calendar, valid grade/class, non-negative counts, numerical precision, allowed ownership/status and school scope.
- **Enrollment consistency:** grade totals equal school totals; disaggregation totals reconcile; enrolled learners are assigned to a valid class; term snapshot is unique; active enrollment overlap is flagged.
- **Attendance quality:** attendance only on an instructional day/session; school-closed state is separate; present + absent + excused/late equals expected class roll or discrepancy flagged; duplicate learner/session blocked.
- **Dropout/repetition:** use effective-dated status and documented reason. Consecutive absence thresholds trigger follow-up alerts, not automatic dropout status.
- **Enrollment spike detection:** compare with prior term/year and school capacity; use configurable absolute and percentage thresholds with minimum-denominator guards. Large increases/decreases are warnings requiring source explanation, not hard rejection by default.
- **Pupil/classroom ratio:** calculate from a matching school/term enrollment snapshot and latest valid classroom inventory. Flag impossible ratio (for example enrollment > 0 with zero usable classrooms) as an error; flag policy-threshold excess as warning, and show both numerator/denominator dates.
- **Teacher ratios and establishment:** compare deployment FTE with approved norm; detect values above norm, missing qualification verification, simultaneous full-time assignments and roster conflicts.
- **Infrastructure plausibility:** functional count cannot exceed total count; accessible stances cannot exceed usable stances; textbook ratios require same grade/subject/edition and period; water quality cannot be inferred from source type alone.
- **Finance controls:** allocation, disbursement, expenditure and balance are distinct. Expenditure above released funds or budget creates a review warning; only policy-approved controls block submission. Prevent duplicate payment references and impossible fiscal dates.
- **Exam quality:** score bounds use versioned grade scale; missing vs zero is distinct; cohort denominator is documented; unexpected grade shifts trigger review, not automatic correction.
- **Inspection quality:** scores must reference checklist version and rubric; sampled observations are not represented as full-population facts; overdue actions are visible and escalated.
- **Outliers:** use policy thresholds and robust school/peer-group comparisons that account for school size, calendar changes, shocks, transfers, new schools and service changes. Surface explanatory context and allow disposition.
- **Cross-source comparison:** reconcile only aligned indicators, periods, organizational units and definitions; record source system, mapping version, row counts, rejects and reconciliation outcome.
- **Review and learning:** quality issues have owner, due date, correction/exception reason, disposition and resolution history. Track repeated issues for capacity-building.
- **Privacy controls:** small-cell suppression, pseudonymization, restricted SNE/OVC access, export approvals, access logging, data minimization, retention, and periodic privacy review.
- **Testing:** test indicator/form versions, academic-calendar boundaries, concurrent sync, school transfers, role-scope denials, report correction, finance approvals, export restrictions, integration reconciliation and backup restore.

## 6. Interoperability contract

### 6.1 Integration principles

- Maintain a system-of-record matrix for school identity, learner identity/status, teacher registration/payroll, national reports, examinations, grants and administrative geography.
- External exchange requires a named data owner, signed purpose/data-sharing agreement, approved dataset, legal basis, retention and incident obligations.
- Use versioned API schemas or approved file exchange with stable codes, academic-period mapping, pagination, idempotency, correlation IDs, retry semantics, acknowledgement and reconciliation.
- Stage imported school lists, boundaries, teacher verification and national examination results for mapping/duplicate review before publication.
- Never infer official registration, payroll verification, examination registration, or result publication from a local saved/exported state.
- Do not send learner-level data to partners or analytics without an approved minimum dataset, lawful purpose, protection and access policy.

### 6.2 Minimum interface capabilities

| Interface | Minimum behavior |
|---|---|
| National EMIS | Map school/site, academic year/term, grade, indicator and geographic-unit codes; stage imports; validate, transmit, acknowledge and reconcile. |
| Examination board | Candidate list and subject registration using approved identifiers; external receipt/reject statuses; verified result import; corrections and audit. |
| Payroll/IPPS | Submit authorized teacher reference for verification and receive status/masked reference only; do not sync payroll credentials or modify payroll. |
| Identity provider | OIDC/SAML as approved, MFA for privileged roles, account lifecycle, role claims and session revocation. |
| GIS/reference data | Versioned boundary and school-code imports with coordinate reference, effective dates, duplicate report and publish approval. |
| Messaging | Minimum necessary content, user/guardian preferences and policy, delivery state, retry and escalation; no sensitive learner details in unprotected SMS. |

## 7. Non-functional and operational requirements

| Area | Production requirement |
|---|---|
| Availability | Define service-level objectives by deployment; queue offline submissions; provide maintenance and outage communications. |
| Performance | Paginate learner/inspection lists, use scoped queries and pre-aggregated district dashboards; set targets through load tests based on school and user counts. |
| Security | Enforce server-side authorization, authentication, TLS, encryption at rest, key management, patching, rate limits, secure uploads, backups and incident response. |
| Privacy | Classify data, minimize collection, restrict SNE/OVC and learner records, define lawful purpose/notice/consent, retention, exports and breach handling. |
| Accessibility | Responsive layout, keyboard access, screen-reader support, contrast, accessible learner accommodations, and low-bandwidth usability. |
| Localization | Separate labels from codes; support local language, calendar, date, numeric and currency formats while retaining canonical storage. |
| Observability | Monitor sync backlog, API availability, data exchange errors, audit pipeline, backups, unusual export patterns and delayed safety escalations without logging unnecessary payloads. |
| Recovery | Define and test RPO/RTO, encrypted backup, restore, key recovery, offline backlog reconciliation and school continuity procedures. |
| Change management | Version calendars, indicator definitions, forms, grading scales, norms, validation rules and external mappings; assess impact and provide migration/rollback. |
| Support | Define school and sub-county focal persons, DEO support tiers, training, incident severity, response times and accessible feedback channels. |
| Device management | Enroll approved devices, support revocation/lost-device process, protect offline cache, update securely and test target low-cost devices. |

## 8. Phased implementation roadmap

### Phase 0 — Governance, discovery and data readiness

- Confirm country and district policy, school master list, boundaries, academic calendar, grade/subject codes, enrollment categories, SNE/OVC definitions, teacher norms, inspection rubric, grant rules and privacy requirements.
- Map current school registers, attendance, payroll, inspection, asset, finance, examinations and partner workflows; identify authoritative source systems and sharing agreements.
- Conduct field connectivity/device assessment, user research with headteachers, data clerks, teachers, inspectors, CCTs, DEO, learner-protection stakeholders and partners.
- Deliver: signed requirements, data dictionary, school/code reconciliation plan, RBAC/scope matrix, privacy/security assessment, interface agreements, pilot schools, training and measurable acceptance criteria.

### Phase 1 — MVP registry and school reporting

- Implement identity/RBAC foundation, geography, school/site registry, academic calendar, class groups, aggregate term enrollment, school reporting and review, basic data-quality rules, audit trail and district completeness dashboard.
- Import/verify pilot school master list; run enrollment reporting for a representative sample of school types and ownerships.
- Deliver read-only/import sandbox mapping to national EMIS if available.
- Exit criteria: pilot schools verified, term submissions reviewed end-to-end, denominators reconcile, scope-denial tests pass, and school/DEO acceptance is recorded.

### Phase 2 — Attendance, learner transfers and safeguarding controls

- Add class-level daily attendance, offline capture, attendance alerts, learner transfer workflow, minimum-necessary learner record and restricted SNE/support fields.
- Train teachers/data clerks and establish transfer-resolution/support procedures.
- Exit criteria: offline records reconcile without loss/duplication; absences and school closures are distinct; role tests prevent cross-school learner access; safeguarding referral path is approved.

### Phase 3 — Teacher deployment and inspection quality assurance

- Add teacher norms/deployment, subject assignments, roster coverage, non-biometric attendance/leave summaries, inspector/CCT schedules, checklists and corrective-action tracking.
- Add restricted payroll/registration status exchange only after agreement and security review.
- Exit criteria: staffing FTE calculations reconcile; inspection actions have owners and follow-up; teacher data access and external verification are approved.

### Phase 4 — Infrastructure, textbooks, grants and partners

- Add dated infrastructure/textbook inventories, ratios and maintenance projects; grant allocation/release/accountability workflows; partner registry/map and aggregate activity reports.
- Validate finance approval segregation, formula versions, receipts and evidence references with district finance leadership.
- Exit criteria: school inventories carry dates and sources; ratios show matching enrollment denominators; grant lifecycle reconciles with authoritative finance records; partners cannot access each other's restricted data.

### Phase 5 — Assessments, examination exchange and co-curricular operations

- Add versioned continuous assessment, exam candidate management and result imports with board acknowledgement/reconciliation, plus district co-curricular calendar and participation.
- Publish performance dashboards with approved denominators, grading version and privacy suppression.
- Exit criteria: official examination interface conformance accepted; local status is not confused with official receipt/result; cross-period analytics pass validation.

### Phase 6 — District-wide rollout and continuous improvement

- Expand rollout in waves by sub-county and school type; enhance analytics, integration monitoring, performance, backup/recovery, training and support.
- Introduce advanced capabilities (partner reporting, geospatial planning, payroll verification, data quality models) only after governance and pilot gates.
- Review adoption, data-quality trend, access logs, privacy incidents, device/connectivity issues and user feedback each term; maintain a public release/change calendar.
- Exit criteria: operational targets met, integrations reconciled, support and recovery tested, periodic access review completed, and DEO acceptance signed.

### 8.1 Release gates for every phase

1. Accountable education authority approves the data dictionary, indicator, calendar and workflow version.
2. Privacy, safeguarding, RBAC/scope and negative authorization tests pass.
3. Source-to-target migration and integration reconciliation are signed off by system owners.
4. Offline and low-connectivity workflows are tested on actual school devices and field networks.
5. User acceptance includes government, private/community schools, inspectors/CCTs and district users.
6. Training, support, audit, backup, rollback and incident-response procedures are ready.
7. Post-release review measures completeness, timeliness, error rates, access incidents, adoption and corrective actions before scaling.
