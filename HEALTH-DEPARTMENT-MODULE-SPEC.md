# District Health Department Module

## 1. Purpose and scope

This specification defines a district health module that connects community health workers and VHTs, public and private health facilities, and the District Health Office (DHO). It is designed for a Uganda-like district context because it uses HC II–HC IV, VHT, PHC, and DHIS2 terminology. The national reporting calendar, indicator definitions, disease case definitions, staffing norms, medicine catalogue, retention rules, and interoperability profiles must be configurable and approved by the Ministry of Health and district governance before production use.

The module supports operational management, routine reporting, surveillance, commodity management, workforce oversight, grants/partner coordination, community services, and district analytics. It does not replace a facility EMR, the national HMIS, laboratory information systems, or legally mandated paper records unless the relevant authority explicitly approves that use.

### 1.1 System principles

1. **One district master registry:** facilities, administrative geography, cadres, indicators, reporting periods, and commodity catalogues use governed identifiers and effective dates.
2. **Collect once, reuse carefully:** capture once at the appropriate source, then aggregate or exchange only authorized data for each purpose.
3. **Minimum necessary data:** routine HMIS and management views are aggregated; personally identifiable or clinically sensitive data is limited to care, surveillance, and legally authorized workflows.
4. **Offline-capable by design:** authorized users can complete assigned work without connectivity, with visible sync status and safe conflict handling.
5. **Explicit provenance:** every submission records its source, author/device, reporting period, version, validation state, and approval history.
6. **Configurable standards:** indicator definitions and external mappings are versioned, not embedded as unchangeable application assumptions.
7. **Human accountability:** alerts and validation results support, but do not replace, clinical judgment, verification, or mandated notification.

### 1.2 Assumptions and decisions to confirm

| Topic | Baseline assumption | Required local decision |
|---|---|---|
| Geography | District → sub-county/town council → parish/ward → village/community | Confirm authoritative administrative boundaries, codes, and change process. |
| Facility scope | Government HC II, HC III, HC IV, General Hospital; PNFP and private facilities | Confirm licensed facility list, ownership categories, accreditation authority, and inclusion criteria. |
| Routine reporting | Weekly and monthly reporting with reporting period and submission deadlines | Configure official forms, indicators, calendars, late windows, and DHIS2 datasets. |
| Disease surveillance | Case-based and aggregate weekly reporting | Configure current notifiable conditions, case definitions, reporting timelines, thresholds, and escalation contacts. |
| Finance and HR | Operational tracking, not a substitute for official accounting or payroll systems | Define authoritative source systems, approval authority, and what financial/HR data may be stored. |
| Data governance | District data controller with national oversight where applicable | Confirm lawful basis, consent/notice requirements, data sharing agreements, retention, residency, and breach processes. |

## 2. Shared roles, access, and scope

Access is granted through roles and constrained by a user's assigned geography, facility, program, and purpose. A user may hold more than one role, but the effective permissions are the intersection of role permissions and assigned scope. Privileged actions require an attributable account; shared credentials are prohibited.

| Role | Typical scope | Core permissions |
|---|---|---|
| VHT / Community Health Worker | Assigned village or household list | View assigned household/minimum care data; record visits, referrals, follow-up, and community events; work offline; no access to district-wide identifiable data. |
| Parish/community supervisor | Assigned parish or community team | Review VHT submissions, assign follow-ups, see scoped summaries, correct/return records with reason; no facility-wide clinical record access by default. |
| Facility records clerk / HMIS focal person | One facility | Draft routine reports, view facility aggregates, resolve validation issues, submit and track reports; no approval of own final submission where separation of duties is configured. |
| Facility In-Charge | One facility | Approve facility reports, review service/stock/workforce summaries, manage facility users and local rosters within delegated authority. |
| Clinician / surveillance focal person | One or more assigned facilities | Record or verify case-based surveillance/referrals and authorized clinical data; manage follow-up within scope. |
| Facility pharmacist / storekeeper | One facility | Maintain stock cards, receipts, issues, adjustments, counts, requisitions, and expiry/stock alerts. |
| DHO / District Health Officer | District | District oversight, approvals/escalations, facility registry governance, response coordination, and district dashboards; identifiable access only where operationally required. |
| District Biostatistician / HMIS officer | District | Review, validate, return, approve/configure submissions as delegated, export aggregates, monitor completeness and timeliness, manage indicator mappings. |
| District Surveillance Officer | District | Configure/monitor surveillance alerts, verify notifications, assign investigations, record response actions, and close events. |
| District Pharmacist | District | Review stock status and requisitions, manage district warehouse transactions, approve allocations/transfers, monitor expiry and stockout risk. |
| District HR focal person | District | Maintain authorized workforce and staffing-norm data, assignments, vacancies, transfers, and roster summaries. |
| District Finance Officer | District | Manage PHC allocations, releases, facility plans/expenditures, reconciliation, and financial reports. |
| Partner / Implementing Partner focal person | Assigned organization and programs/geographies | Submit/update own program footprint and approved aggregate activity reports; no access to other partners' restricted data or identifiable client records. |
| DMS administrator | Technical configuration scope | Manage accounts, permissions, system settings, integrations, and audit support; no routine clinical access unless separately authorized and audited. |
| National / external integration account | Specific API and dataset scope | Machine-to-machine exchange for explicitly approved endpoints and datasets only. |

**Permission controls:** enforce least privilege, facility/geography scope, purpose-based access to identifiable records, separation of submitter and approver where feasible, time-limited emergency access with reason and review, periodic access recertification, and immutable audit events for reads/exports of sensitive data as well as writes.

## 3. Module specifications

### 3.1 Health Facility Registry and GIS Mapping

#### Core features and business rules

- Maintain a district master facility list with a stable facility identifier, official/national code where available, facility name and aliases, facility level, operational status, ownership, managing organization, accreditation/licence status, and effective dates.
- Represent facility categories including HC II, HC III, HC IV, General Hospital, PNFP, and private clinic. Facility level and ownership are separate attributes; a PNFP hospital must not be forced into a single mutually exclusive category.
- Record service packages and capabilities (for example outpatient, inpatient, maternity, theatre, laboratory, immunization, HIV, TB, emergency, ambulance, cold chain) with start/end dates and source of verification.
- Maintain facility contacts, operating hours, referral relationships, catchment population estimates, linked sub-counties/parishes/villages, and service availability schedules.
- Store geospatial point coordinates and optional service/catchment polygons, coordinate precision/source/date, and boundary dataset version. Map facility coverage, referral paths, partner presence, outbreaks, and service gaps using role-appropriate layers.
- Keep an auditable lifecycle: proposed → verified → active → suspended/closed. Only designated DHO registry managers can approve identity/ownership/level changes; deactivation never deletes historical reporting records.
- Permit controlled duplicate detection using normalized name, code, location, and ownership; require a human decision to merge or link duplicate candidates.
- A facility's reporting assignment must be effective-dated. Historical submissions remain attached to the facility identity and its then-current administrative assignment.

#### User roles and permissions

- Facility In-Charge: view own facility; submit correction requests and service package updates.
- DHO / designated registry manager: create, verify, approve, merge/link, suspend, or close facilities; maintain catchments and referral links.
- Biostatistician: view/export registry attributes needed for reporting; propose reporting-unit mappings.
- District pharmacist / HR / finance: read approved facility identity and relevant attributes; cannot alter registry master data.
- Partner focal person: view approved facility and geography reference lists; cannot see restricted facility contact details unless assigned.
- DMS administrator: technical access; registry changes still require business approval.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Facility` | `facility_id`, official code, name, aliases, level, ownership type, managing organization, status, coordinates, contact; parent of reports, stock locations, workforce assignments, and facility plans. |
| `FacilityStatusHistory` | Facility, status, effective start/end, reason, approver; preserves lifecycle. |
| `FacilityService` | Facility, service/package code, availability, capacity/notes, verified source, effective dates. |
| `FacilityAccreditation` | Facility, licence/accreditation type, issuer, number, status, validity dates, verification evidence reference. |
| `AdministrativeUnit` | Stable code, type, name, parent unit, geometry reference, effective dates; forms the district-to-village hierarchy. |
| `FacilityCatchment` | Facility, administrative unit or geometry, estimated population, method/source, effective dates. Many-to-many between facilities and administrative units. |
| `FacilityReferralLink` | Origin facility, receiving facility, service/reason, effective dates, escalation/contact details. |
| `GeoDatasetVersion` | Source, version, coordinate reference system, effective date, import metadata. |

#### Primary screens and workflows

1. **Facility directory/map:** filter by level, ownership, operating status, service, and geography; show map/list, coverage gaps, and last verification date.
2. **Facility profile:** identity, licence, services, contacts, catchment, reporting assignment, stock location, staffing and referral links, each with provenance.
3. **Register/update facility:** draft → duplicate check → evidence/coordinates → DHO verification → approval → publish to reference lists.
4. **Catchment editor:** select administrative units or draw/import approved geometry; validate overlap/gaps and record population estimate source.
5. **Change review queue:** compare proposed/current values, show impact on reporting, require change reason and approver.

### 3.2 Routine Health Information and Service Delivery (HMIS)

#### Core features and business rules

- Support versioned weekly and monthly reporting packages, configurable by facility level, ownership, service availability, and national reporting requirements.
- Cover outpatient department (OPD), inpatient, ANC, deliveries, PNC, immunization, family planning, and additional approved service indicators. A form is generated only for applicable services/reporting units.
- Capture aggregate counts at the defined reporting grain (facility × period × indicator, with optional dimensions only where authorized and required); do not store patient names in aggregate HMIS forms.
- Support draft, submitted, returned-for-correction, resubmitted, approved, and locked states. Approval and late submission require recorded actor/time; reopening requires an authorized user and reason.
- Configure a single reporting calendar with period start/end, due date, grace window, and late status. Completeness is measured against expected active reporting units; timeliness against approved timestamp and due date.
- Show missing, not applicable, zero, and not reported as distinct states. A zero is an explicit reported value, not a blank.
- Validation rules are versioned with the form version and include required fields, non-negative integer checks, range/outlier flags, period-over-period changes, service-volume plausibility, and logical consistency checks (for example ANC first visits ≤ total ANC visits where definitions support that comparison; deliveries and outcome totals reconcile according to approved indicator definitions).
- Hard errors block submission; warnings require acknowledgement/comment or review; statistical outliers flag for verification but do not automatically alter data.
- Apply indicator-specific numerator/denominator definitions, units, disaggregation, and aggregation rules from the approved metadata dictionary. Never sum percentages or rates; compute them from supported numerator/denominator values.
- Preserve submitted snapshots and correction history. Approved data is immutable; corrections create a new version and retain the prior version.
- District dashboards report completeness, timeliness, validation status, revision frequency, facility trends, and indicator values with drill-down limited by access scope.

#### User roles and permissions

- Facility HMIS focal person: enter/edit drafts, run validation, submit, respond to returns.
- Facility In-Charge: review/approve or return facility reports; view own facility history.
- Biostatistician: configure periods and approved metadata, monitor district submissions, validate/return/approve where delegated, publish aggregate extracts.
- DHO: view district performance and escalations; approve designated late/reopened reports.
- Other facility roles: read relevant facility summaries; no report approval unless explicitly assigned.
- Integration account: submit/read only mapped dataset and period after authentication and reconciliation.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `ReportingPeriod` | Period ID, frequency, start/end, due date, status, calendar version. |
| `IndicatorDefinition` | Stable indicator code, name, definition, unit, value type, numerator/denominator, disaggregation, validation metadata, effective dates, national mapping. |
| `FormDefinition` / `FormVersion` | Reporting package, applicable facility/service scope, version, indicator set, validation rule version, effective dates. |
| `FacilityReport` | Facility, period, form version, status, submitter, submitted/approved timestamps, current revision. Unique per facility/period/package unless explicitly split by reporting unit. |
| `IndicatorValue` | Report/revision, indicator, optional allowed disaggregation, value/state, source note; unique by report revision + indicator + disaggregation. |
| `ReportRevision` | Report, revision number, values snapshot/reference, change reason, actor, timestamp. |
| `ValidationRule` / `ValidationResult` | Rule definition/version and evaluated result tied to report revision; severity, message, value evidence, disposition. |
| `ReportReview` | Report revision, decision, reviewer, comment, timestamp. |
| `DataQualityIssue` | Report/indicator, issue type, assigned owner, resolution, status, history. |
| `ExternalDatasetMapping` | Indicator/form/period mapping to DHIS2 or another endpoint, transformation version, exchange status. |

#### Primary screens and workflows

1. **Facility reporting workspace:** due/overdue reports, expected forms, drafts, validation status, submission history.
2. **Guided reporting form:** sections by service, save draft offline, clear zero/not-applicable states, source notes, autosave indicator.
3. **Validation review:** errors and warnings beside affected fields; explain rule and expected correction; allow documented warning acknowledgement.
4. **Facility approval inbox:** compare current submission with prior period and flags; approve or return with actionable comments.
5. **District completeness/timeliness dashboard:** denominator of expected facilities, drill-down to missing/late/returned reports and trend by period.
6. **Correction workflow:** facility responds to review, submits revision, approver records decision; prior versions remain visible.

### 3.3 Integrated Disease Surveillance and Response (IDSR)

#### Core features and business rules

- Support both individual case/event notification and aggregate weekly surveillance reporting for approved epidemic-prone and notifiable conditions.
- Keep the case definition, reporting deadline, minimum dataset, alert threshold, escalation tree, and investigation checklist versioned and effective-dated per condition and district/national policy.
- Collect only the approved case data: unique local case/event ID, condition, onset and notification dates, classification/status, facility/geography, age band or approved demographics, outcome, reporter, and required investigation fields. Avoid unnecessary identifiers in aggregate views.
- Enforce immediate alerting for conditions requiring immediate notification, independently of weekly summary submission. Show explicit confirmation and escalation status; never represent a queued offline notification as delivered.
- Generate threshold alerts using configured rules (counts, rates, geographic clusters, or unusual event signals). Threshold breach creates an alert and event workflow; it does not automatically declare an outbreak.
- Workflow: detected → notified → acknowledged → verification/investigation → response assigned → monitoring → closed. Record decisions, evidence, response actions, owner, due dates, and closure rationale.
- Support deduplication/linking of suspected duplicate case notifications without silently deleting reports. One case may be linked to a facility and relevant event/cluster.
- Track timeliness from onset/first detection to notification, acknowledgement, investigation, and response. Escalate overdue cases/events using configured contacts and fallback roles.
- Maintain secure case-level access; expose district-level aggregated maps/trends by default. Map precision is reduced or suppressed at small counts where re-identification risk exists.
- Ensure that offline case reporting is clearly marked pending transmission, triggers a priority sync queue, and displays the actual server receipt time after successful delivery.

#### User roles and permissions

- Facility surveillance focal person/authorized clinician: create and update cases in own facility; notify; record investigation follow-up.
- Facility In-Charge: oversee and verify facility notifications and reports.
- District Surveillance Officer / DHO: review district cases, assign investigations and response, configure escalation within authority, close events.
- Biostatistician: view approved aggregates and weekly completeness; case-level access only if specifically authorized.
- VHT: submit an approved community alert/referral using the minimum dataset; cannot classify or close a clinical case.
- Partner: see only assigned program aggregates or explicitly shared response tasks.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `ConditionDefinition` | Code, name, case definition version, category, notification SLA, required fields, effective dates. |
| `SurveillanceReport` | Facility, period, condition, aggregate count/value, submission status; link to reporting period. |
| `CaseNotification` | Local case ID, condition version, reporting facility/community, dates, classification, minimum required attributes, reporter, sensitivity classification. |
| `SurveillanceEvent` | Event/cluster ID, condition(s), geographic scope, detection source, threshold rule, state, lead, opened/closed dates. |
| `EventCaseLink` | Event to case notification relationship, confidence/relationship type. |
| `ThresholdRule` | Condition/indicator, geographic level, baseline/window, threshold, effective dates, rule version. |
| `Alert` | Trigger, severity, recipients, delivery/acknowledgement state, timestamps, escalation history. |
| `Investigation` / `ResponseAction` | Event/case, checklist version, owner, action, due date, result, evidence reference, state. |
| `CaseStatusHistory` | Case, prior/new state, actor, timestamp, reason. |

#### Primary screens and workflows

1. **Surveillance inbox:** immediate notifications, weekly reports, threshold alerts, acknowledgement SLA, offline/pending-sync status.
2. **Case notification form:** condition-guided minimum dataset, case definition reference, location, timeline, save-and-notify.
3. **Alert/event map and line list:** filter by condition/time/geography; restrict precise location and identifiable fields by role.
4. **Investigation workspace:** assign lead/team, use approved checklist, record response actions, milestones, verification and closure.
5. **Weekly surveillance report:** enter zero-report explicitly, validate against case notifications, submit/reconcile.
6. **Escalation console:** review overdue acknowledgement/action, notify configured fallback contacts, record handoff.

### 3.4 Supply Chain and Essential Medicines Logistics

#### Core features and business rules

- Maintain a governed catalogue of medicines, vaccines, diagnostics, and other commodities with generic name, strength, dosage form, unit of measure, pack conversion, programme, tracer status, and approved source.
- Track stock by facility/store/location, item, batch/lot, expiry, transaction, and quantity. Receipts, issues, transfers, adjustments, losses, and physical counts use signed transactions; do not overwrite a stock balance without a transaction.
- Calculate stock-on-hand from posted transactions; cache balances for performance and reconcile them against a ledger. Support quarantined, expired, damaged, and usable quantities as separate states.
- Calculate average monthly consumption (AMC) from configurable eligible issue periods; display method, missing periods, and seasonality caveat. Forecast months of stock as usable stock ÷ AMC only when AMC is valid and positive.
- Configure minimum/maximum stock levels, emergency buffer, lead time, resupply interval, and facility-specific service package. Trigger stockout, low-stock, overstock, and near-expiry alerts; alert thresholds are configurable and explain their calculation.
- Requisitions have facility → district review/allocation → dispatch → receipt/verification lifecycle. A dispatch is not considered facility stock until receipt is confirmed; discrepancies require reason and resolution.
- Prevent negative on-hand quantities except authorized correction transactions with reason and approver. Reject transactions with invalid unit conversion, expired batch receipt, or quantity outside policy.
- Apply FEFO (first-expiry-first-out) picking guidance where applicable. Expiry risk reports use configurable windows and support redistribution workflows before expiry.
- Permit offline transaction capture with device-generated transaction IDs and idempotent sync; conflict resolution is ledger-based, not last-write-wins.
- Preserve source documents/waybill references as secured attachments or references. No sensitive patient-level dispensing data is required for basic logistics.

#### User roles and permissions

- Facility storekeeper/pharmacist: record receipts/issues/counts, track batch and expiry, submit requisitions, acknowledge deliveries.
- Facility In-Charge: approve facility requisitions/adjustments where delegated; review facility stock and alerts.
- District Pharmacist: manage district warehouse, approve allocations/transfers, maintain authorized catalogue/thresholds, resolve discrepancies, monitor district stock.
- DHO: read district logistics summaries and authorize exceptional decisions per policy.
- Biostatistician: read approved aggregate logistics indicators.
- DMS administrator: technical configuration only; no routine stock transaction approval.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Commodity` | Code, generic name, strength/form, base unit, pack conversion, programme, tracer flag, effective dates. |
| `StockLocation` | Facility/warehouse, location type, status, responsible custodian. |
| `StockBatch` | Commodity, batch/lot, expiry date, supplier/source, quarantine status. |
| `StockTransaction` | Location, commodity, batch, transaction type, signed quantity, unit, timestamp, actor, source document, idempotency key. |
| `StockBalance` | Derived/cache by location + commodity + batch + stock state; reconciled to ledger. |
| `ConsumptionSummary` | Location, commodity, period, eligible issues, AMC method/value, missing-period flags. |
| `StockPolicy` | Item/location/service level, min/max/buffer/lead time/resupply interval, effective dates. |
| `StockAlert` | Rule, location/item/batch, calculated status, opened/cleared timestamps, acknowledgement. |
| `Requisition` / `RequisitionLine` | Requesting facility, period, status, requested/approved quantity, allocation source. |
| `Shipment` / `ShipmentLine` | Dispatch location, receiving location, quantities/batches, carrier/reference, dispatch/receipt state, discrepancy. |
| `PhysicalCount` | Location, count session, counted quantities, variance, reviewer, adjustment transaction link. |

#### Primary screens and workflows

1. **Facility stock dashboard:** on-hand, months of stock, stockout/overstock/expiry alerts, last stock update.
2. **Stock card:** item/batch transaction history, balance derivation, expiry, source documents.
3. **Requisition builder:** recommended quantities from policy and consumption, manual justification, submission.
4. **District allocation queue:** compare requests, stock availability, allocation decision and reason, generate dispatch.
5. **Receipt confirmation:** scan/select shipment and batch, enter received quantity, report discrepancy, post receipt.
6. **Expiry and redistribution board:** identify at-risk stock, proposed transfer, approval, dispatch/receipt closure.
7. **Physical inventory:** count, variance review, approved adjustment transaction.

### 3.5 Health Workforce and Human Resources (HRIS)

#### Core features and business rules

- Maintain a minimum operational workforce register sufficient for staffing and deployment planning; do not duplicate payroll or sensitive personnel files unless explicitly approved.
- Standardize cadre codes and maintain effective-dated approved staffing norms by facility level, service package, and policy version. Compare approved establishment, funded posts if available, filled positions, active deployment, and vacancy separately.
- Track staff identifier, cadre, grade, facility assignment, employment/deployment status, start/end dates, supervision link, and optional credential verification status. Keep personal contact and national identifiers restricted and optional unless necessary.
- Support assignments across facilities only with explicit FTE/time allocation; avoid counting one person as a full post at multiple sites.
- Maintain transfer/secondment history; effective-dated transfers must not rewrite prior period deployment.
- Allow facility duty rosters by service/unit, shift, date/time, role, and assigned staff. Flag uncovered shifts and rest/overlap issues according to configured policy; do not infer clinical competence solely from job title.
- Record attendance/absence at operational level only where lawful and approved. Distinguish rostered, present, excused absence, unexcused absence, leave, and unknown; provide correction and review workflow. Avoid covert tracking.
- Maintain a separate VHT/community worker registry: unique identifier, community/geographic assignment, supervisor, training/competency status, active status, contact preference, and consent/notice status where required. Restrict exact household assignments to authorized community workflows.
- Report aggregated vacancy, cadre distribution, workload proxies, roster coverage, and VHT supervision/training without exposing unnecessary personal details.

#### User roles and permissions

- Facility In-Charge / authorized facility HR focal person: view assigned facility staff, submit roster/attendance/deployment updates, request transfer corrections.
- District HR focal person: manage workforce master data, norms, transfers, deployment, approved attendance oversight, and VHT supervisory structure.
- DHO: approve designated establishment/deployment decisions and view district staffing summaries.
- VHT supervisor: manage assigned community worker list and supervision/training records; limited personal details.
- Biostatistician: aggregate workforce indicators only by default.
- Staff member: optionally view own profile/roster and submit corrections if self-service is enabled.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Person` | Internal person ID, limited identity/contact fields, sensitivity classification; avoid use as universal identifier beyond authorized systems. |
| `Cadre` | Stable code, title, clinical/non-clinical classification, effective dates. |
| `StaffAssignment` | Person, facility, cadre, FTE, start/end dates, assignment type, status, source/approver. |
| `StaffCredential` | Person, credential type, issuer, status, expiry, verification metadata; access restricted. |
| `StaffingNorm` | Facility level/service, cadre, required count/FTE, policy version, effective dates. |
| `Roster` / `RosterShift` | Facility/unit, date range, shift, required role, assigned staff, state and revision. |
| `AttendanceRecord` | Staff assignment, shift/date, attendance state, recorder, review/correction history. |
| `Transfer` | Person, prior/new assignment, effective date, approvals, reason/reference. |
| `VHTProfile` | Person/community worker, assigned geography, supervisor, training/status, limited contacts. |
| `TrainingRecord` / `SupervisionVisit` | VHT/staff, topic/checklist, date, assessor/supervisor, completion/evidence. |

#### Primary screens and workflows

1. **Workforce establishment dashboard:** norms vs approved/filled/deployed FTE, vacancies by cadre, facility and service.
2. **Facility roster:** calendar/list view, shift coverage, assigned cadre, review and correction.
3. **Deployment profile:** effective-dated assignment, facility history, transfer request and approval.
4. **Attendance review:** expected vs recorded shifts, exception review, reason and correction audit.
5. **VHT directory/map:** active workers by community, supervisor, training and last supervision; restrict personal contacts.
6. **VHT onboarding and supervision:** register → assign community/supervisor → record training → routine supervision → deactivate/transfer with history.

### 3.6 Finance, Grants, and Partner Tracking

#### Core features and business rules

- Track PHC fund allocations and releases from district to facility by financial year, funding source, grant/program, budget line, and approved facility plan.
- Separate budget/ceiling, allocation, release/disbursement, commitment, expenditure, and balance. A release is not expenditure; an entered expenditure is not considered reconciled until reviewed against required source evidence.
- Record planned and actual expenditure with amount, currency, date, category, facility, funding source, activity, payee/reference as authorized, evidence reference, submitter, reviewer, and reconciliation state.
- Support facility-level budget submission, district review, approval, release schedule, expenditure reporting, return for correction, and closeout. Apply configurable budget-line constraints, allowed dates, and thresholds.
- Maintain an implementing partner registry and program footprint by organization, program, sub-county/parish, facility/community, service area, intervention, start/end date, target group, planned coverage, and reporting contact.
- Flag geographic/program overlap for coordination; do not treat overlap as automatically invalid. Let DHO/partners record complementarity, referral arrangement, or resolution.
- Permit partner reporting only for that partner's approved projects and aggregate indicators. Prohibit access to patient-level and unrelated facility financial records.
- Support transparency: track modification/approval history and export official summaries, but do not represent the module as statutory accounting or procurement without an approved control design.

#### User roles and permissions

- Facility In-Charge / facility finance focal person: prepare facility plan and expenditure reports, attach evidence references, respond to review.
- District Finance Officer: configure allocations, review/approve budgets and reports, record releases, reconcile and close periods.
- DHO: approve delegated program/facility decisions and review district execution.
- Partner focal person: maintain own approved footprint and submit own aggregate progress reports.
- Biostatistician / planner: read approved program coverage and aggregate financial performance.
- Auditor: read-only access to authorized financial records and history, with export logging.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `FundingSource` | Code, source type, restriction, currency, effective dates. |
| `GrantProgram` | Program, grant reference, funder, objectives, period, permitted budget categories. |
| `FacilityBudget` / `BudgetLine` | Facility, fiscal year, program/source, approved ceiling, line category, approved plan/version. |
| `Disbursement` | Approved budget, amount, release date, transaction/reference, status and evidence reference. |
| `Expenditure` | Facility, budget line, amount/currency, date, category, activity, submitter, review/reconciliation state, evidence reference. |
| `FinancialReview` | Record/version, reviewer decision, variance, comment, timestamp. |
| `PartnerOrganization` | Legal/display name, contact, active status, agreement reference, approved scope. |
| `PartnerProgram` | Organization, program/intervention, dates, objectives, indicators, agreement status. |
| `ProgramFootprint` | Partner program, administrative unit/facility/community, service, target population, coverage dates, planned/actual status. |
| `PartnerActivityReport` | Program, reporting period, aggregate activities/indicators, submission and review history. |
| `OverlapReview` | Intersecting footprints/programs, review result, coordination action, owner and status. |

#### Primary screens and workflows

1. **PHC allocation dashboard:** district/facility allocations, releases, utilization, outstanding reports, by fiscal year and source.
2. **Facility plan and expenditure form:** budget lines, workplan/activity linkage, supporting references, validation and submission.
3. **District finance review queue:** variance/required-field checks, approve/return, release and reconciliation status.
4. **Partner and program register:** organization, intervention, agreements, reporting contacts, active dates.
5. **Program footprint map:** partner activities by geography/service/time with overlap and underserved-area filters.
6. **Coordination workflow:** identify potential overlap → discuss/assign → record complementary coverage/action → review closure.

### 3.7 Community Health and Vital Events

#### Core features and business rules

- Provide a mobile-first, low-bandwidth workflow for authorized VHTs/CHWs to manage assigned household visits, referrals, follow-ups, approved maternal/child health indicators, nutrition screening, and community health activities.
- Use an offline household/community identifier and only collect names/contact details where required for safe follow-up and legally approved. Household membership and sensitive health information require strict role/geography scope.
- Record visit date, assigned worker, household/member reference, service/activity codes, screening outcome, counseling/referral, consent/notice status where required, next action, and sync state.
- Maternal tracking uses approved minimum milestones and referral follow-up, not a substitute for ANC/clinical records. Define pregnancy status and follow-up lifecycle carefully; allow correction and confidential handling.
- Malnutrition tracking records the approved screening method, measurement units, age band, classification/result, referral, follow-up, and assessor. Validate measurement plausibility and never infer diagnosis outside an approved protocol.
- Sanitation inspections use a configurable checklist, location, observation, risk classification, corrective action, owner, and follow-up. Household-level views are limited to assigned workers/supervisors; public dashboards use aggregates.
- Register birth/death events with source, event date/place, reported date, geography, verification status, and referral/registration status. A district health record is not a civil registration certificate.
- Maternal and perinatal death reporting (MDSR) must support immediate confidential notification, review committee access, case review, contributing-factor/action tracking, and anonymized learning outputs. Never expose names or identifiable narrative outside the authorized review group.
- Ensure VHT submissions are reviewable by a supervisor; correction creates an attributable revision rather than silently editing a submitted record.
- Protect children and vulnerable persons: restrict access, avoid unnecessary sensitive notes, and apply approved safeguarding/referral procedures.

#### User roles and permissions

- VHT/CHW: access assigned household/community records; record visits, screening, referral, and event notification; cannot view other parishes or close MDSR reviews.
- Parish supervisor: review assigned VHT submissions, assign follow-up, support corrections and supervision.
- Facility clinician/focal person: receive and update authorized referral status; see minimum data required for care.
- Facility In-Charge: view facility referrals and authorized aggregate community indicators.
- DHO/community health focal person: monitor district summaries and assignments; access identifiable records only where required for follow-up and authorized.
- MDSR review committee member: restricted access to relevant death review records; access and export audited.
- Biostatistician: anonymized/aggregated community and vital-event indicators by default.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Household` | Local household ID, administrative unit, coarse location/optional coordinates, active status, sensitivity; no broad public listing. |
| `HouseholdMember` | Household, minimal identity/demographic fields, relationship, active dates, restricted health flags only where necessary. |
| `CommunityVisit` | Household/member reference, VHT, date, service/activity, observations coded to approved options, outcome, source device, revision. |
| `MaternalEpisode` | Restricted person reference, dates/milestones, status, referrals, facility linkage, follow-up plan; minimal data and effective access. |
| `NutritionScreening` | Member/episode, method, measurement values/units, classification, assessor, referral/follow-up. |
| `SanitationInspection` | Household/community/location, checklist version/results, risk, action, responsible party, follow-up status. |
| `Referral` | Source/community/facility, reason code, urgency, receiving facility, referral date, acknowledgement/completion status, feedback. |
| `VitalEvent` | Birth/death event type, date/place, source/reporter, verification/registration status; sensitive event controls. |
| `MDSRCase` | Restricted maternal/perinatal death reference, notification/review state, committee assignment, contributing factors, actions, closure. |
| `CommunityAssignment` | VHT, geography/household scope, supervisor, effective dates, approval history. |
| `ConsentOrNoticeRecord` | Person/household reference, notice/consent type, version, date, status, recorder where required by policy. |

#### Primary screens and workflows

1. **VHT home/offline task list:** assigned households, due visits, referrals needing follow-up, sync status and priority.
2. **Household visit:** verify household, record coded activities and screening, create referral/follow-up, save locally.
3. **Referral tracking:** issue referral slip/identifier, facility acknowledges arrival, records allowed outcome, community worker receives minimum follow-up status.
4. **Nutrition and maternal follow-up:** approved workflow, warning checks, escalation/referral, privacy-sensitive display.
5. **Sanitation inspection:** checklist, risk/action assignment, revisit schedule, closure evidence.
6. **Vital event notification:** report event → supervisor/facility verification → authorized district review; distinguish reported from verified/registered.
7. **MDSR confidential review:** secure case assignment → committee review → contributing factors → actions and owners → closure → de-identified learning summary.

### 3.8 Analytics, Dashboards, Security, and Interoperability

#### Core features and business rules

- Provide role-specific dashboards for VHT/community, facility, and DHO users. Default to the minimum data needed for each role; dashboards must show reporting period, source, refresh/last sync time, and caveats.
- Facility dashboards combine approved HMIS trends, surveillance workload, stock status, workforce/roster coverage, referrals, and approved finance summaries. District dashboards compare facilities and geographies using consistent definitions and versions.
- Provide configurable indicators and thresholds; distinguish observed value, target, estimate, missing data, and alert. Never silently impute missing data or mix incompatible indicator versions.
- Support drill-down from district aggregate to facility aggregate only as authorized. Small-cell suppression or coarsening is configurable for sensitive conditions and vulnerable populations.
- Implement RBAC with scope claims for district, facility, administrative unit, partner, and program; enforce authorization at the API/service and database query layer, not only in the user interface.
- Use strong authentication, secure session management, TLS in transit, encryption at rest, managed keys, secrets management, rate limiting, input validation, dependency/security patching, and backup/restore testing appropriate to deployment.
- Maintain tamper-evident audit events for authentication, access to sensitive records, data create/update/delete/void, approvals, exports, permission changes, integrations, sync conflicts, and emergency access. Record actor, subject, action, timestamp, source/device, reason, correlation ID, and before/after reference as policy permits.
- Support privacy-by-design: data classification, purpose limitation, minimization, retention/deletion schedule, data subject/request process where applicable, breach response, and approved data-sharing agreements. Audit logs themselves must not copy unnecessary clinical payloads.
- Interoperate with DHIS2 and national HMIS through versioned, documented APIs or approved exchange formats. Use stable codes, period mapping, organizational-unit mapping, indicator mappings, validation feedback, and idempotent reconciliation; do not assume one-way mapping without a signed data-flow agreement.
- Integrate with EMRs/LIS through approved standards and profiles (for example FHIR resources where supported) or a documented adapter. Patient-level exchange requires explicit legal basis, consent/notice policy, purpose, minimum dataset, identity matching rules, and facility agreement.
- Use an integration gateway with OAuth2/OIDC or mutual TLS for machine clients, scoped service accounts, key rotation, schema validation, retry with backoff, dead-letter queue, idempotency keys, correlation IDs, monitoring, and reconciliation reports.
- Provide accessible, responsive UI, localization-ready labels, low-bandwidth payloads, and usable error states. The system must not reveal that an identifiable case exists to an unauthorized user.

#### User roles and permissions

- VHT: assigned task list, own submissions, aggregate personal workload and sync/error status.
- Facility In-Charge/HMIS focal person: facility dashboard and facility-scoped reporting/operational views.
- DHO: district aggregates, authorized operational drill-down, escalation and response view.
- Biostatistician: indicators, quality/completeness, approved aggregate exports and mappings.
- District Pharmacist / Finance Officer / HR focal person: domain dashboards and records within assigned functional scope.
- Partner focal person: own program footprint and approved aggregate outcomes only.
- Auditor/privacy officer: authorized read-only audit and access-history views; export restricted and logged.
- Integration service accounts: endpoint-specific machine access only, never interactive user access.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `UserAccount` | Identity provider subject, status, authentication metadata; linked to roles and scope assignments. |
| `Role` / `Permission` | Named role, permission codes, module/resource/action; versioned policy. |
| `ScopeAssignment` | User/service account, district/facility/geography/program scope, effective dates, grantor. |
| `AuditEvent` | Actor, action, resource ID/type, timestamp, source/device, reason, outcome, correlation ID, integrity metadata. |
| `AccessPurpose` / `EmergencyAccessGrant` | Purpose, scope, justification, approver/expiry/review; used for exceptional identifiable access. |
| `DataQualityMetric` | Definition/version, source, period, value, calculation, last refresh. |
| `DashboardDefinition` | Role, allowed data sources, metrics, filters, version. |
| `IntegrationEndpoint` | System, owner, authentication method, scope, status, health configuration. |
| `DataExchangeJob` | Endpoint, dataset/version, period, payload reference/hash, status, retries, correlation/idempotency key. |
| `ExternalCodeMapping` | Local entity/code, external system/code, mapping version, effective dates, verification state. |
| `SyncOperation` | Device/client ID, local change ID, entity/version, received/accepted/conflict state, timestamps. |
| `RetentionPolicy` | Data class, purpose, retention duration, archival/deletion action, approval/version. |

#### Primary screens and workflows

1. **Role-specific home:** concise prioritized tasks, alerts, due reports, operational status and data freshness.
2. **DHO command dashboard:** facility map and comparison, completeness/timeliness, surveillance events, stock risks, workforce gaps, finance execution, partner coverage.
3. **Data-quality workbench:** outliers, missingness, logical inconsistencies, duplicate candidates, source/version and resolution queue.
4. **Access administration:** users, role/scope assignments, approval/expiry, access recertification, emergency access review.
5. **Audit and export monitor:** searchable event history, sensitive-record access, export approvals, integration events.
6. **Interoperability console:** endpoint health, mappings, queued/failed exchanges, retries, reconciliation and error details.
7. **Privacy/data governance:** data catalogue/classification, retention, consent/notice versions, data sharing and access request workflows.

## 4. System-wide data model / ERD overview

The logical model below is relational-first. It can be implemented in a relational database with a geospatial extension; document storage may be used for offline bundles and immutable version snapshots, but core identities, approvals, inventory transactions, and reporting dimensions should retain relational constraints.

```text
AdministrativeUnit (parent_id) ──< FacilityCatchment >── Facility
                                      │                    ├──< FacilityService
                                      │                    ├──< FacilityAccreditation
                                      │                    ├──< StaffAssignment >── Person
                                      │                    ├──< StockLocation
                                      │                    ├──< FacilityReport >── ReportingPeriod
                                      │                    │         └──< ReportRevision
                                      │                    │                  └──< IndicatorValue >── IndicatorDefinition
                                      │                    ├──< CaseNotification >── ConditionDefinition
                                      │                    ├──< FacilityBudget >── GrantProgram / FundingSource
                                      │                    └──< Referral

AdministrativeUnit ──< CommunityAssignment >── VHTProfile/Person
        │                                      ├──< Household ──< HouseholdMember
        │                                      │         ├──< CommunityVisit
        │                                      │         ├──< MaternalEpisode
        │                                      │         ├──< NutritionScreening
        │                                      │         ├──< VitalEvent
        │                                      │         └──< Referral
        │                                      └──< SanitationInspection

StockLocation ──< StockTransaction >── Commodity ──< StockBatch
     └──< Requisition ──< RequisitionLine ──< Shipment ──< ShipmentLine

ConditionDefinition ──< CaseNotification >──< EventCaseLink >── SurveillanceEvent
SurveillanceEvent ──< Alert / Investigation / ResponseAction

PartnerOrganization ──< PartnerProgram ──< ProgramFootprint >── AdministrativeUnit/Facility
                                      └──< PartnerActivityReport

UserAccount ──< ScopeAssignment >── Role/Permission
UserAccount ──< AuditEvent
IntegrationEndpoint ──< DataExchangeJob ──< ExternalCodeMapping
```

### 4.1 Common schema conventions

- Use opaque immutable primary keys (UUID or equivalent) and stable human/external codes separately.
- Include `created_at`, `created_by`, `updated_at`, `updated_by`, `record_version`, and `source_system` on mutable business records where appropriate.
- Use UTC timestamps for instants; store reporting dates/periods as local calendar dates with explicit district timezone and calendar definition.
- Represent effective-dated attributes with `valid_from` / `valid_to`; do not overwrite history for facility status, assignments, norms, mappings, service availability, or policy definitions.
- Use controlled vocabularies with code, display label, definition, and effective dates. Preserve the code/version used at capture.
- Use explicit status enums and transition rules; avoid free-text status fields for workflow state.
- Store narrative attachments separately with access control, malware scanning, encryption, retention policy, and immutable reference metadata.
- Use soft-void/reversal for approved or posted records. Physical deletion is limited to policy-approved retention/data-subject processes and must preserve required audit evidence without retaining prohibited payloads.
- Define unique constraints and idempotency keys for reports, transactions, cases, sync operations, and external exchanges.
- Separate aggregate indicators from identifiable person/case records. Avoid materializing identifiable data into analytics marts unless approved.

## 5. Offline-first synchronization and data-quality strategy

### 5.1 Offline architecture and behavior

1. **Local data store:** use encrypted on-device storage for assigned work queues and minimum permitted reference data. Protect keys with platform secure storage; apply device lock and remote revoke/wipe policy where supported.
2. **Scoped download:** download only assigned facilities, geographies, household task lists, form versions, indicator definitions, and reference codes. Use expiry/refresh policy and never cache unrestricted district data on VHT devices.
3. **Local work queue:** every local create/update receives a client-generated UUID, device ID, user ID, local timestamp, entity type, schema version, and dependency references. Store an explicit unsent/sending/accepted/rejected/conflict status.
4. **Outbox synchronization:** send changes in dependency order (master references → parent records → child records); prioritize time-critical surveillance notifications and referrals; use bounded batches, compression, resumable upload, exponential backoff with jitter, and idempotency keys.
5. **Server receipt:** return accepted/rejected/conflict per operation with authoritative server ID/version, validation feedback, and server receipt timestamp. A local “saved” state must not be labeled “submitted/received.”
6. **Conflict policy:** immutable submissions and append-only transactions are reconciled by version/ledger rules. For editable forms, use optimistic concurrency; show a field-level comparison and require user resolution for conflicting edits. Never apply last-write-wins to clinical, finance, stock, approval, or case-state changes.
7. **Deletion and revocation:** represent offline deletion as a tombstone request, subject to authorization and retention rules. Permission revocation invalidates cached scope at next contact; high-risk access may require short offline authorization leases.
8. **Operational visibility:** display last successful sync, pending operations, errors requiring action, and data age. Provide a safe retry and export/support diagnostic that excludes clinical payloads.
9. **Device lifecycle:** enroll devices, bind user/device, support lost/stolen reporting, revoke credentials, expire local cache, and periodically re-authenticate. Shared device workflows must require individual sign-in and local session protection.
10. **Data resilience:** server backups, point-in-time recovery where available, restore testing, and reconciliation of offline submissions after disaster recovery.

### 5.2 Data quality controls

- **At capture:** requiredness, type/range, allowed codes, date ordering, unit conversion, duplicate warnings, reporting period, facility scope, and explicit unknown/not applicable/zero states.
- **Cross-field logic:** versioned rules such as subtotal reconciliation, impossible date sequences, service-package applicability, and case notification deadline checks. Rules must cite the applicable definition and support documented exceptions.
- **Outlier detection:** configurable absolute ranges and robust statistical comparisons against facility history/peer group; outlier flags prompt verification, not automatic rejection or correction. Account for small denominators, seasonality, service expansion, and emergencies.
- **Cross-source reconciliation:** compare HMIS aggregate counts with case notifications, stock issues/consumption, and EMR extracts only when definitions and period coverage are aligned. Explain non-comparability rather than force equality.
- **Workflow controls:** separate drafting/submission/approval as configured, require return reason, record review disposition, lock approved snapshots, and log any reopening or revision.
- **Ongoing monitoring:** completeness, timeliness, validity, consistency, uniqueness, and plausibility metrics by period/facility; show denominator and excluded units. Track repeat issues and resolutions.
- **Data governance:** named owner and steward per dataset; approved metadata dictionary; validation-rule test cases; change impact assessment and effective date; trained users; routine quality review meeting.
- **Privacy protections:** data classification and minimization, access recertification, logged exports, encryption, retention schedule, controlled de-identification, small-cell suppression, and documented incident response.
- **Testing:** unit tests for rule definitions, integration tests for period/mapping behavior, end-to-end offline conflict tests, permission-scope tests, export reconciliation, recovery exercises, and user acceptance with facility/VHT representatives.

## 6. Interoperability contract

### 6.1 Integration principles

- Maintain a system-of-record matrix identifying authority for facility identity, geography, staff, reports, case notifications, stock, finance, and patient records.
- Use versioned API contracts, documented schemas, stable codes, paging/filtering, timestamps, idempotency, correlation IDs, and explicit error/retry semantics.
- Exchange only approved data elements under a signed purpose and data-sharing agreement. Record the legal basis, controller/processor roles, retention, security contact, permitted users, and incident obligations.
- Map organizational units and indicators explicitly to national HMIS/DHIS2 identifiers; test changes before publishing. Record exchange batch, payload digest, counts, rejects, and reconciliation status.
- Use FHIR or another approved EMR/LIS profile where available; identify the exact supported resources, profiles, terminology, identity matching, and trust boundary before implementation. Do not equate facility aggregate reporting with patient-level interoperability.
- Provide a sandbox/test endpoint, integration monitoring, conformance tests, key rotation, and a rollback plan for every production connector.

### 6.2 Minimum interface capabilities

| Interface | Minimum behavior |
|---|---|
| DHIS2 / national HMIS outbound | Publish approved aggregate values by mapped org unit, data element/indicator, period, and category option; validate mapping; idempotent retry; receipt and reconciliation report. |
| DHIS2 / national HMIS inbound (if authorized) | Import reference lists/configuration with source/version; stage and review before activation; detect retired or changed codes. |
| EMR inbound/outbound | Explicitly scoped patient/referral/encounter data, supported profile and terminology, purpose and access checks, identity matching/merge workflow, consent/notice handling where applicable. |
| LIS / laboratory | Authorized test order/result or surveillance data exchange; match patient/case carefully; preserve source and result timestamps; handle corrections. |
| National facility registry / geography | Import as staged reference data with code matching, effective dates, conflict report, and authorized publish. |
| SMS/notification gateway | Send minimum content (no unnecessary health details), delivery state, consent/recipient preferences, retry controls, and fallback escalation. |

## 7. Non-functional and operational requirements

| Area | Production requirement |
|---|---|
| Availability | Define service-level objectives by deployment; provide graceful read-only/queued behavior during outages and published maintenance windows. |
| Performance | Optimize common facility and period queries; paginate line lists; pre-aggregate district dashboards; avoid unbounded client downloads. Set targets through load testing using expected facility/user volumes. |
| Security | Enforce server-side authorization, secure authentication, transport/storage encryption, secrets/key management, vulnerability management, logging, backups, and incident response. |
| Privacy | Classify data, minimize collection, restrict identifiable access, document lawful purpose/sharing, configure retention, and audit sensitive reads/exports. |
| Accessibility | Responsive layouts, keyboard operation, clear contrast and labels, screen-reader support for critical workflows, and local-language readiness. |
| Localization | Separate labels/content from codes; support local date, time, number, currency, and language formats without changing stored canonical values. |
| Observability | Central logs/metrics/traces without unnecessary sensitive payloads; alerts for sync backlog, API failures, integration rejects, storage/backup issues, and threshold notification delays. |
| Recovery | Document RPO/RTO targets with district/national stakeholders; encrypt backups; test restore and access recovery periodically. |
| Change management | Version forms, indicators, thresholds, role policies, and mappings; release notes, migration plan, backfill rules, training, and rollback for each release. |
| Support | Define help desk tiers, facility focal persons, escalation roster, issue severity, user training, and feedback mechanism. |

## 8. Phased implementation roadmap

### Phase 0 — Governance, discovery, and readiness

- Confirm country/district standards, facility inventory, administrative boundaries, indicator catalogue, reporting calendar, IDSR conditions/thresholds, commodity catalogue, staffing norms, finance controls, and legal/privacy requirements.
- Map current paper, HMIS, EMR, logistics, HR, finance, partner, and community workflows; identify system-of-record ownership and data-sharing agreements.
- Conduct field connectivity/device assessment, user research with VHTs and facilities, threat/privacy assessment, and baseline data-quality review.
- Deliver: approved requirements, data dictionary, role/scope matrix, integration inventory, pilot plan, migration/cleanup plan, and measurable acceptance criteria.

### Phase 1 — MVP district foundations and routine reporting

- Establish authentication/RBAC, district geography, facility registry, facility profiles, audit foundation, reporting periods, versioned indicator dictionary, and monthly/weekly HMIS forms for agreed priority services.
- Deliver facility draft/submit and In-Charge review, completeness/timeliness dashboard, basic validation, data export, and initial DHIS2 mapping in sandbox.
- Pilot with a representative set of HC II/III/IV, General Hospital, PNFP, and private facilities, ensuring ownership/level and connectivity diversity.
- Exit criteria: registry verified for pilot; users trained; reports submitted and reviewed end-to-end; data reconciles with current official process; no unresolved critical permission/privacy defects.

### Phase 2 — IDSR and community workflows

- Add approved case-based notifications, weekly surveillance, alert escalation, investigation/action workflow, referral tracking, VHT roster/assignments, household visit MVP, and offline outbox/sync.
- Add role-scoped case access, minimum-data community workflows, supervisor review, and escalation tests under intermittent connectivity.
- Exit criteria: time-critical alert receipt is measurable; offline state is unambiguous; cases/referrals can be followed across community and facility with authorization and audit; no duplicate/lost submissions in tested sync scenarios.

### Phase 3 — Supply chain and workforce operations

- Add commodity catalogue, stock ledger, facility stock cards, batches/expiry, requisitions, district allocations, dispatch/receipt, and alerts.
- Add cadre/staffing norms, deployment, transfer history, roster coverage, and limited attendance workflow; import only approved HR data.
- Exit criteria: transaction-ledger balances reconcile; dispatch is distinct from receipt; stock adjustments are authorized; staffing counts use effective-dated FTE and validated norms.

### Phase 4 — Finance and partner coordination

- Add PHC allocations/releases, facility plans/expenditures, review/reconciliation, partner register, program footprints, overlap coordination, and aggregate partner reporting.
- Validate financial access separation, evidence handling, audit/export controls, and partner segregation.
- Exit criteria: sample budget lifecycle reconciles to authoritative finance source; access tests prevent cross-partner and unauthorized financial views; overlap is actionable and not misrepresented as duplicate funding.

### Phase 5 — Interoperability, analytics, scale, and continuous improvement

- Productionize DHIS2/national HMIS and approved EMR/LIS connectors; add monitoring, retry/reconciliation, code-map governance, and change process.
- Expand district dashboards, trend and quality analytics, privacy-safe maps, performance/scale testing, backup/restore exercises, and operational service desk.
- Roll out in waves, measure adoption and data quality, remediate before scaling, and review access/retention/security on a recurring schedule.
- Exit criteria: production integration conformance accepted by system owners; operational SLAs and incident response tested; performance and recovery targets met; district stakeholders accept the release.

### 8.1 Release gates for every phase

1. Requirements and indicator definitions signed off by the accountable clinical/HMIS owner.
2. Role/scope and privacy review passed, including negative authorization tests.
3. Migration and integration reconciliation signed off by source-system owners.
4. Offline and low-connectivity workflows tested on target devices and real field conditions.
5. User acceptance completed by facility, VHT/community, and district representatives.
6. Training, support, monitoring, backup, rollback, and incident procedures ready before production enablement.
7. Post-release review records defects, data-quality outcomes, security/privacy incidents, and approved improvement actions.
