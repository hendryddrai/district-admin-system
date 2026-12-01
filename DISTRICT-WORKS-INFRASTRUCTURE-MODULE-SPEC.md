# District Works & Technical Services Module

## 1. Purpose, scope, and design principles

This specification defines a District Works & Technical Services module for a District Management System (DMS). It connects parish/sub-county infrastructure committees, field engineering assistants, road overseers, water technicians, contractors, technical section heads, the District Engineer's Office, and district executives.

The module covers road and bridge assets, road maintenance, rural water and sanitation assets, capital works, building approvals, fleet/workshop operations, sector budgets/partner coordination, dashboards, security, and interoperability. It is not a replacement for statutory procurement, financial management, land administration, building control, environmental permitting, or national sector reporting systems unless the competent authority approves that use.

The requested Uganda context includes District/Urban/Community Access Roads, Uganda Road Fund (URF), MoWT and MWE. Confirm which road authorities, grant rules, water policies, procurement rules, physical planning law/bylaws, engineering standards, and national identifiers apply to the specific district before production configuration.

### 1.1 System principles

1. **Authoritative asset register:** roads, road sections, bridges, water points, sanitation facilities, buildings, projects, and equipment receive stable internal identifiers and, where available, approved national IDs.
2. **Linear referencing and geospatial provenance:** road assets are modelled as networks/segments, not only pins; point locations and lines carry coordinate system, accuracy, source, capture time, and verification state.
3. **Evidence-driven works:** work completion, measured quantities, quality tests, variations and payment certificates are separate records linked to approved baselines and approvals.
4. **No payment based on unverified field media alone:** photos/GPS support inspection but do not alone prove quantity, quality, authorization, or eligibility for payment.
5. **Offline-first field work:** field officers can capture assigned inspections without connectivity; “captured offline” is never shown as “verified/approved.”
6. **Separation of duties:** contractor submissions, technical verification, measurement, IPC certification, financial approval, and payment are attributable and separated by role where required.
7. **Policy and standards are versioned:** specifications, condition scales, BoQ codes, grant categories, inspection checklists, and thresholds have versions/effective dates.
8. **Configurable law and business rules:** applicable legal and engineering requirements are approved by district/national authorities rather than inferred by software defaults.
9. **Privacy and safety by design:** restrict private building plans, land/ownership references, security-sensitive infrastructure, contractor banking details, and personal contacts to authorized purposes.

### 1.2 Decisions to confirm before production

| Topic | Baseline assumption | Required local decision |
|---|---|---|
| Road network | District, urban, and community access roads, bridges and drainage crossings | Confirm legal road authority, network hierarchy, official road IDs, road reserve data, measurement standards and handover boundaries. |
| Geospatial reference | WGS84 capture with authoritative projected CRS for engineering calculations | Confirm approved CRS, accuracy standards, boundary/road datasets, map provider, data licensing and offline tile policy. |
| Engineering standards | Configurable national/district specifications and condition scales | Approve material specs, sampling/test frequencies, design criteria, measurement rules, defect thresholds and accepted evidence. |
| Procurement/contracts | Approved procurement plan, contract, BoQ and delegated authority | Confirm procurement system of record, contract forms, guarantee/insurance controls, variation limits and approval matrix. |
| Payment | IPC records support, but do not directly execute, payment | Confirm finance/procurement portal, certification authority, tax/retention/advance recovery rules, payment references and segregation. |
| Water/sanitation | DWO asset and functionality tracking | Confirm water-source types, functionality assessment, water-quality testing standards, safe-water definitions, WUC/HPM governance and national registry. |
| Building control | Plan submission, physical planning checks, inspections and permits | Confirm statutory authority, zoning/land information source, fee rules, required professionals, public notice and appeals process. |
| Fleet/workshop | Operational asset and fuel/maintenance controls | Confirm fuel authorization, odometer/hour meter policies, calibration rules, procurement/spares system and retention. |
| Data governance | District controller with national oversight where required | Confirm lawful basis, privacy/security rules, retention, records schedules, information classification and data-sharing agreements. |

## 2. Shared roles, scopes, and access

Access is granted through roles and constrained by assigned geography, asset, project, section, contractor, and purpose. Authorization must be enforced at the service/data layer. Users can hold multiple roles but cannot exceed assigned scope.

| Role | Scope | Typical permissions |
|---|---|---|
| Parish/Sub-county Infrastructure Committee | Assigned administrative unit | Submit needs/observations and review published works; no edit to engineering measurements, contractor certificates, or private plan files. |
| Sub-County Chief | Assigned sub-county | Validate community requests, recommend priorities, coordinate access, view local schedules and approved project summaries. |
| Road Overseer / Field Engineering Assistant | Assigned roads, work orders and projects | Capture condition surveys, work progress, quantities, coordinates, photos and field logs; cannot approve own measurement or IPC. |
| Borehole Maintenance Technician / HPM | Assigned water assets | Record inspection, repair, parts, functionality and water committee activity; cannot certify payment or change asset ownership. |
| Contractor / Contractor Representative | Own awarded contracts only | View contract/BoQ, submit method statements, progress claims, evidence and requests for clarification; cannot alter approved baselines or approve own claims. |
| Site Supervisor / Clerk of Works | Assigned contracts/sites | Record independent site inspections, measurements, tests, non-conformities, instructions, and progress verification. |
| Senior Civil Engineer | Roads/structures/projects within assignment | Review designs, work orders, measurements, tests, variations and IPC recommendations; approve technical decisions within delegation. |
| District Water Officer (DWO) | District water/sanitation portfolio | Govern water asset registry, assess functionality, review WUC/HPM, approve water work technical decisions and coverage indicators. |
| Mechanical Engineer / Workshop Manager | District fleet/equipment/workshop | Maintain equipment registry, authorize maintenance, allocate fuel, manage operator assignments, downtime and parts. |
| Physical Planner / Building Control Officer | Assigned planning jurisdictions | Review applications, zoning and stage inspections, record enforcement actions and recommend/issue permits within delegation. |
| District Engineer | District works portfolio | Set technical plans, review/approve works and IPCs within delegated authority, manage escalations and district asset performance. |
| District Finance/Procurement Officer | Approved funding/contracts/finance scope | Budget, procurement and finance controls, commitment/reconciliation, payment status; no unauthorized technical certification. |
| Chief Administrative Officer (CAO) / District Executive Committee | District executive | Approve budget/project priorities and delegated decisions; view summary/approved records, sensitive contract details only as authorized. |
| Partner focal person | Own agreement and approved geography/project | Maintain partner project footprint and aggregate progress; no access to other partners' contracts or restricted infrastructure. |
| Auditor / Internal Auditor | Authorized read-only scope | Access approved records, workflows and audit events; exports are logged and may require approval. |
| DMS administrator | Technical configuration | Manage accounts, permissions, integrations and system configuration; no routine works/plan access unless separately authorized and audited. |
| National / finance / procurement integration account | Specific API and dataset only | Machine-to-machine exchange with least privilege, credential rotation and reconciliation. |

### 2.1 Access and records controls

- Enforce project, road-section, geographic, and functional scope on queries, map layers, attachments and exports.
- Restrict unpublished designs, building plans, land/parcel references, tender evaluations, contractor pricing, payment details, critical infrastructure vulnerabilities and staff personal data.
- Every change to approved scope, BoQ, design, contract value, schedule, measurement, test result, IPC or permit decision requires a reason, actor, timestamp, and appropriate approval.
- Preserve approved and paid records. Correct through revision, reversal or addendum; do not overwrite history.
- Contractor portal accounts can only access the contractor's own contracts, correspondence and submitted claims.
- Require MFA or equivalent stronger authentication for privileged approvals, finance, procurement, building permits and system administration where the identity platform supports it.

## 3. Module specifications

### 3.1 Road Network, Bridges and GIS Asset Registry

#### Core features and business rules

- Maintain authoritative road inventory for District, Urban and Community Access Roads (CARs), with stable `road_id`, official/national code, authority, road class, names/aliases, termini, administrative units, length in kilometres, surface type, width, reserve/right-of-way reference where permitted, and status.
- Model roads as connected networks with direction, connectivity, junctions and versioned linear referencing. A road may consist of multiple `RoadSegment`s with different surface, condition, width, authority, maintenance regime or construction history.
- Support surfaces including paved/bitumen, gravel/murram and earth plus locally approved subtypes. Surface transitions must split segments or use effective-dated attributes; never apply one surface classification to an entire mixed road without recording the segment logic.
- Store geometry, coordinate reference system, capture source, accuracy, capture date, verification method, and authoritative source. Track changed alignments as versions rather than silently moving a road.
- Register bridges, culverts, drifts, causeways and major drainage structures with type, dimensions/capacity, condition, inspection history, hazard/weight restrictions, maintenance responsibility, location/chainage and evidence.
- Record condition ratings (Good/Fair/Poor) with versioned rubric, assessment date, assessor and attributes such as drainage, surface defects, passability and seasonal risk. Condition is time-bound; stale ratings are displayed as stale, not current.
- Record bottlenecks (washouts, steep gradients, narrow crossings, flood points, landslide risk, traffic constraints), affected chainage/location, severity, seasonality, evidence and action status.
- Link roads/segments to markets, schools, health facilities, trading centres, water points and other public services by network proximity, route or configured catchment. Straight-line distance is not labelled as travel distance.
- Calculate road length geodesically or using approved projected CRS. Store method, geometry version and calculated length; surveyed/official length remains a separately sourced value.
- Detect duplicate/overlapping road geometries using name/code, endpoints, topology, proximity and authority. Require a registry steward to link, split, merge or reject a candidate.
- Preserve road authority changes, reclassification, transfer, closure and abandonment as effective-dated status history.

#### User roles and permissions

- Road Overseer: view assigned network, propose edits, complete condition surveys and bottleneck reports.
- Sub-county Chief/committee: submit road needs, verify local names/location and view approved local map.
- Senior Civil Engineer: review geometry, classifications, condition scale and road links.
- District Engineer: approve authoritative network version, classification, official length and transfer/closure.
- Planner/GIS steward: manage boundary/map dataset versions and connectivity/catchment analysis.
- Partner: see approved road network and assigned partner-funded segments only.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Road` | Stable ID, official code, name, class/authority, termini, operational state, effective dates; parent of segments and structures. |
| `RoadSegment` | Road, sequence, geometry/chainage, surface, length, width, condition, maintenance class, version/effective dates. |
| `RoadGeometryVersion` | Road/segment, geometry, CRS, source, capture method, accuracy, captured/verified by and date. |
| `RoadConditionSurvey` | Segment, rubric version, date, scores, observed defects, passability, assessor, evidence, status. |
| `RoadBottleneck` | Segment/location/chainage, type, severity, seasonality, access impact, photo/reference, status and action. |
| `Structure` | Bridge/culvert/drift identifier, type, dimensions, material, load/capacity restrictions, condition and lifecycle. |
| `StructureInspection` | Structure, checklist/version, inspection date, defects, risk, action and evidence. |
| `AdministrativeUnit` | Code, type, parent, boundary geometry/version and effective dates. |
| `RoadAdminAssignment` | Road/segment, administrative unit, relationship type and effective dates. |
| `ServiceDestination` | School/health facility/market/trading centre/water asset ID, type, location and source. |
| `RoadDestinationLink` | Road segment, destination, connection/proximity method, network distance, version and date. |
| `RoadAuthorityHistory` | Road, authority/class change, effective date, approving authority and evidence. |

#### Primary screens and workflows

1. **Road GIS and inventory:** filter by authority, class, surface, condition, sub-county, bottleneck, maintenance status; toggle bridges and public services.
2. **Road/segment profile:** geometry, official length, condition history, structures, work orders, projects, partner funding and connections.
3. **Field condition survey:** assigned route, chainage/location capture, rubric, photos, offline status and review submission.
4. **Bridge/culvert register:** structure attributes, load restrictions, inspection plan, defect and repair history.
5. **Network stewardship queue:** duplicate/topology/geometry changes, evidence comparison, approval and publication of map version.
6. **Connectivity planner:** road access to schools, health facilities and markets; show distance method, known gaps and seasonality.

### 3.2 Routine and Periodic Road Maintenance Management

#### Core features and business rules

- Develop annual/seasonal maintenance plans from road condition, traffic/access criticality, drainage, climate risk, service access, available budget and community input. Store prioritization criteria/version and official override reasons.
- Support labour-based and machine-based works: grading, gravelling, bush clearing, drainage desilting, pothole patching, culvert cleaning, spot improvement, periodic reseal/rehabilitation and emergency response.
- A work order defines road/segment/chainage, work type, scope, method, planned quantities/units, standards, crew/equipment, schedule, funding source, safety/environment controls, supervisor and cost estimate.
- Distinguish planned, issued, started, suspended, completed awaiting verification, verified, accepted, closed and cancelled. A contractor/crew marking work complete does not certify it.
- Maintain road gang/overseer rosters and machine/operator allocation, working days, attendance totals and outputs. Record personal attendance only under approved policy.
- Track planned vs actual quantity with measurement method, chainage, location, date, measured by, verifier, evidence and approval. Payment uses accepted measured work under contract rules.
- Prevent duplicate work orders for the same segment/scope/time window unless the later order is explicitly linked as follow-on/emergency/variation.
- Prevent overlapping work plans from double-counting the same length or funds; use station limits/chainage and versioned scope geometry.
- Emergency works require reason, urgency, delegated authorization, post-facto review deadline, and evidence. Emergencies do not bypass audit or technical verification.
- Preventive maintenance schedules are generated using configurable recurrence and condition/seasonal triggers; overdue actions appear in work queues.
- Health, safety, labour, environmental, traffic management and community notification requirements are checklist-controlled and may block mobilization/completion where mandated.

#### User roles and permissions

- Road Overseer: draft/monitor assigned work orders, capture progress and measurements; cannot verify own work.
- Sub-county committee/chief: submit prioritized needs and confirm access/community coordination, not technical quantities.
- Senior Civil Engineer: approve technical scope and verify measurements/quality.
- District Engineer: approve annual program, emergency work and delegated completion/variations.
- Contractor: submit method statements, schedule and progress claim for own contract; cannot edit baseline scope.
- Finance/Procurement: verify commitment/funding and contract controls; cannot certify physical quantities.
- Auditor: review plan, work-order and measurement trail read-only.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `MaintenancePlan` | Period, road authority, funding envelope, prioritization version, approver, status. |
| `MaintenancePlanItem` | Plan, segment/chainage, work type, priority, estimate, planned timing and justification. |
| `WorkOrder` | Road/segment, scope geometry/chainage, work type, method, baseline quantities, schedule, funding, safety controls and state. |
| `WorkOrderLine` | Work order, approved activity/BoQ code, quantity/unit/rate reference, specification version. |
| `WorkProgressLog` | Work order, date, status, progress %, weather/access, crew/equipment and evidence. |
| `MeasurementRecord` | Work order line, location/chainage, quantity, unit, method, measured by, verifier and approval. |
| `RoadGang` / `CrewAssignment` | Crew/roster, work order, roles, dates, attendance/output summary and supervisor. |
| `EquipmentAssignment` | Equipment, work order, operator, hours/odometer, dates, availability and fuel linkage. |
| `MaintenanceSchedule` | Segment/asset, work type, recurrence/trigger, due date, policy version and completion. |
| `SafetyEnvironmentalChecklist` | Work order, checklist version, hazard controls, incidents and sign-off. |
| `WorkOrderStatusHistory` | Work order, prior/new state, actor, date, reason, evidence and approval. |

#### Primary screens and workflows

1. **Maintenance program planner:** map-based candidate list, condition/access indicators, budgets, priorities and annual/seasonal approval.
2. **Work-order builder:** select road/chainage, work method, quantity/BoQ, crew/equipment, timeline, safety, estimate and funding.
3. **Crew/overseer dashboard:** roster, daily plan, offline progress, outputs, issues, equipment and safety checks.
4. **Measurement and verification:** submit quantity → independent measurement/check → accept/reject with reason → link to claim.
5. **Preventive/emergency queue:** due inspections, rainfall/flood/incident reports, emergency authorization and post-review.
6. **Completion review:** inspect work, close defects, verify quantities and quality, accept work, close only after all conditions met.

### 3.3 Rural Water Supply and Sanitation Asset Management (DWO)

#### Core features and business rules

- Maintain water-source registry for deep boreholes, shallow wells, protected springs, rainwater harvesting tanks, piped water schemes and other approved sources. Assign stable asset ID and any national/source code.
- Capture source type, construction/commissioning date, owner/operator, technology, depth/capacity where appropriate, pump type, service population, administrative unit, GPS accuracy/source/date, functionality, water-quality status and maintenance history.
- Functionality statuses include functional, partially functional, non-functional, abandoned and under construction. Record assessment date, reason/defect, assessor, outage start/end and verification; avoid treating stale functional status as current.
- Register piped schemes with network/zone, production/storage, service connections/standpoints, operator, service area and effective dates. Track point sources and scheme-level assets without double counting served population.
- Maintain safe-water coverage methodology/version, denominator source/date, functionality/use assumptions, population served and uncertainty. Display estimate date and coverage definition; do not infer safe drinking water from source type alone.
- Calculate distance to nearest functional water source using approved geodesic or road-network method, source date and eligibility filters; show straight-line versus network distance distinctly.
- Register public sanitation facilities and latrines with type, location, accessibility, functionality, user group, stance count, maintenance and inspection date.
- Track Water User Committees (WUCs), membership roles, term, meeting/training status, tariff/maintenance responsibility where applicable, and data-minimum contacts. Track Hand Pump Mechanics (HPMs), coverage areas, qualifications/training, response capacity and call-out work.
- Work order/repair process: report fault → triage → assign HPM/contractor → parts/labour → repair verification → functionality restored → close. A technician cannot verify own repair where separation is required.
- Water-quality sampling records identify source, sample date, parameter, method/lab reference, result/unit, threshold/standard version, reviewer and response. Sensitive community health linkage is not included by default.
- Detect candidate duplicate water assets based on type, local code, coordinates/accuracy, name/committee and commissioning record. Require asset steward review before linking/merging.
- Protect community privacy: public map may generalize vulnerable source locations or omit contact details where a security assessment requires it.

#### User roles and permissions

- Borehole technician/HPM: view assigned assets, log faults, repairs, parts and test results; cannot alter approved asset identity.
- WUC/Parish committee: submit source status/report and local service issue; view public/committee information for assigned area.
- DWO: maintain master water registry, approve status, functionality, coverage calculation and technical repair acceptance.
- District Engineer/Planner: view water asset coverage and approved project map; cannot edit water-quality data outside delegated authority.
- Contractor: access assigned water contract/work orders and submit evidence.
- Public/partner user: only approved public/assigned aggregate asset information.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `WaterAsset` | Stable ID, source type, source code, technology, owner, commissioned date, location/CRS/accuracy, status and effective history. |
| `WaterPoint` | WaterAsset subtype for borehole/well/spring/tank, construction, pump, depth/capacity and service attributes. |
| `PipedWaterScheme` | Scheme, intake/treatment/storage, network geometry/zones, operator and service connections. |
| `WaterFunctionalityAssessment` | Asset, assessment date, status, standard/checklist, defect, assessor, evidence and verification. |
| `WaterQualitySample` / `WaterQualityResult` | Source, sampling event, parameter, value/unit, method, lab, standard version and response. |
| `WaterCoverageEstimate` | Geography/period, served population, denominator/source, method/version, uncertainty and reviewer. |
| `SanitationAsset` | Facility type, location, user groups, capacity/stance count, accessibility, status and inspection. |
| `WUC` / `WUCMember` | Asset/community, committee status/term, role, minimal contacts, training and meeting history. |
| `HPMProfile` / `HPMServiceArea` | Mechanic, qualification/training, coverage areas, availability and approved contact scope. |
| `WaterRepairOrder` | Asset, defect, priority, HPM/contractor, parts/labour, schedule, status and verification. |
| `DuplicateCandidate` | Candidate asset pair, similarity evidence, reviewer decision and merge/link history. |

#### Primary screens and workflows

1. **Water and sanitation GIS:** functional status, source type, coverage estimates, service gaps, quality alerts and recent assessment date.
2. **Asset profile:** construction/source, location, WUC/HPM, functionality, repair and water-quality history.
3. **Field functionality survey:** offline checklist, GPS accuracy, photo/evidence metadata, fault severity and sync status.
4. **Repair dispatch board:** triage → assign mechanic/contractor → parts → repair → independent functionality verification.
5. **Water quality workspace:** sample plan, collection, lab results, threshold alert and corrective action.
6. **Coverage and access dashboard:** denominator, method, source freshness and distance bands; explain point vs road distance.
7. **Duplicate review:** map overlapping candidates, compare codes/photos/records, approve link/merge or retain separate.

### 3.4 Capital Projects, BoQs and Contract Supervision

#### Core features and business rules

- Manage public building and civil works project lifecycle: concept/need, feasibility, design, estimate, budget approval, procurement, contract award, mobilization, implementation, inspection, practical completion, defects period, final acceptance and closeout.
- Projects link to assets/sites, road chainages or service locations, administrative units, sector, funding source, budget line, procurement reference, contractor, supervising engineer and stakeholders.
- Store approved technical specification, drawings/document versions, engineering estimate, Bill of Quantities (BoQ) with standardized item code, unit, quantity, rate/source, taxes/contingencies and revision. Approved baseline is immutable; changes require a variation.
- Maintain contract value, milestones, schedule, guarantees/insurance references, securities and payment terms, without storing credentials or unnecessary banking information.
- Contractor work plan and progress claims are submissions; only authorized site supervision can accept measured quantities and quality.
- Site inspection logs include date/time, inspector, geolocation/accuracy, work section, weather, site diary, measurements, labour/equipment presence, instructions, non-conformance, tests and photo references.
- Geotagged photos retain original capture metadata where possible, server receipt time, uploader/device, asset/project association, hash, and whether metadata is trusted/verified. Photo metadata can be altered and is not sufficient proof by itself.
- Record material quality tests (e.g., concrete/aggregate/soil/asphalt per applicable standards), sample ID, source/chain of custody, laboratory, method, result, units, acceptance criteria/version, reviewer and disposition.
- Variations require reason (site condition/design/legal/approved scope), impact on cost/time/quality, design review, available budget, authorized approval, revised BoQ version and procurement-policy compliance before work.
- Interim Payment Certificate (IPC) lifecycle: contractor claim → completeness check → quantity verification → quality/compliance check → engineer recommendation/certification → finance/procurement checks → delegated approval → external payment reference/reconciliation. No payment is triggered by field photos or contractor-submitted quantity alone.
- Retention, advance recovery, taxes, liquidated damages and prior certified quantities are calculated only using configured contract terms and reviewed values.
- Prevent duplicate payment of BoQ quantity: cumulative certified quantity cannot exceed approved quantity plus approved variations, except explicit authorized adjustment with audit and reason.
- Non-conformances block certification of affected work until accepted remedy/waiver by authorized engineer. Safety incident/escalation can suspend work under configured authority.
- Publish public project status summaries only after privacy, procurement confidentiality and security review.

#### User roles and permissions

- Contractor: view own contract, submit work plan, progress, evidence, variation request and IPC claim.
- Site supervisor/Clerk of Works: independent logs, measurements, sampling, non-conformances and verification.
- Senior Civil Engineer: technical design/spec approval, measurement/quality review, variation and IPC recommendation.
- District Engineer: approve technical baseline, variations and certification within delegation.
- Procurement Officer: procurement compliance, contract records, amendments and award data.
- Finance Officer: funding availability, tax/retention/payment checks and reconciliation; cannot independently certify engineering quantities.
- CAO/authorized committee: approval within delegated financial/contract thresholds.
- Auditor: read-only contract/measurement/payment trail with authorized attachment access.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `CapitalProject` | Project ID, name/type, site/asset, location, funding, budget, state, sponsor and accountable officer. |
| `ProjectScopeVersion` | Scope, drawings/spec references, approved version, reviewer, effective date and change links. |
| `EngineeringEstimate` | Project, estimate version, assumptions, rates source/date, contingencies and approvals. |
| `BoQ` / `BoQLine` | Project/contract, version, item code, specification, unit, quantity, rate, amount and approval state. |
| `ProcurementProcess` | Plan/reference, method, milestones, evaluation/award restricted records and external system IDs. |
| `Contract` | Contractor, project, contract value/dates, terms, guarantees, milestones and authorized baseline. |
| `ContractMilestone` | Contract, deliverable, planned/actual dates, evidence, reviewer, payment linkage and state. |
| `SiteInspection` | Project/contract, date, inspector, geolocation, accuracy, findings, measurements, photo references and sign-off. |
| `SiteMeasurement` | BoQ line, location/chainage, measured quantity/unit, instrument/method, measurer, independent verifier and status. |
| `MaterialTest` | Sample, source/chainage, lab/method, results, criteria/version, chain of custody and disposition. |
| `NonConformance` | Project/contract, affected work, severity, notice, remedy, verifier, acceptance/waiver and closure. |
| `VariationOrder` | Contract, requested change, justification, cost/time impact, funding, approval chain, revised BoQ and version. |
| `IPC` / `IPCLine` | Contractor claim, period, claimed/verified/certified cumulative quantity, deductions, tax/retention and approval state. |
| `PaymentReconciliation` | IPC, external finance reference, amount/date/status, discrepancy and audit. |
| `EvidenceAttachment` | Object reference, hash, classification, capture/source metadata, uploader, project/site link, scan status and retention. |

#### Primary screens and workflows

1. **Project pipeline:** concept to closeout, budget/funding readiness, procurement milestones, risk and map.
2. **Technical design/BoQ workspace:** drawings/spec versions, estimate assumptions, line-item validation and approval.
3. **Contractor portal:** assigned contract, deliverables, approved BoQ, progress submission, RFIs, variation and payment claim.
4. **Site inspection app:** offline site diary, GPS/accuracy, evidence, quantities, tests, defects and signed sync receipt.
5. **Quality and non-conformance board:** tests, failed criteria, corrective action, retest, hold point release and escalation.
6. **Variation review:** technical justification, cost/time/funding impact, procurement/legal review, approval and baseline version.
7. **IPC certification:** cumulative quantity comparison, independent measurement, non-conformance clearance, deductions, separation of technical/finance approvals and external payment reconciliation.
8. **Defects/closeout:** practical completion, snag list, defects period, final inspection, as-built/asset update, final account and handover.

### 3.5 Building Plan Approvals, Physical Planning and Code Enforcement

#### Core features and business rules

- Provide digital application intake for private/commercial building and structural plans, with application reference, applicant/agent, site/location/parcel reference (where authorized), intended use, building class, documents, fee reference and status.
- Collect only data necessary for statutory processing. Treat building drawings, ownership/parcel references, applicant contact and structural details as restricted records.
- Validate submission against configurable checklist: required plans, qualified professional/signature, site plan, zoning/land-use evidence, drainage/access, building/fire/environmental referrals and applicable fee. A complete submission is not an approval.
- Workflow: draft → submitted → completeness review → technical/physical planning review → external referrals/public notice where required → approval/conditional approval/rejection/withdrawal → permit issue → construction stage inspections → occupancy/ completion certificate → archive.
- Record zoning rules/version and affected land-use layer; automated map overlays are screening aids, not legal determinations unless adopted by the authority.
- Track progressive construction inspections (setting-out/foundation, structural frame, services, completion/occupancy) using configurable stage checklist and professional sign-off requirements.
- A permit is tied to approved plan version, site and validity period. Revised plans require amendment/approval; site deviations create enforcement/revision workflow.
- Enforcement alerts for suspected unauthorized construction/encroachment require source, location accuracy, observed date, reporter, evidence and verification. An alert is not a legal finding; provide notice, response, appeal and enforcement action trail.
- Occupancy permit is issued only after required inspection and evidence. Do not equate practical completion with occupancy approval.
- Preserve application documents and decision history under approved statutory retention; restrict downloads and log access.
- Manage payments/fees via approved finance integration or receipt reference only; do not store payment credentials.

#### User roles and permissions

- Applicant/registered agent: submit and track own applications, receive notices and respond.
- Physical Planner: assess zoning/site planning and recommend decision within delegation.
- Building Control Officer/inspector: technical checklist, staged inspection, non-compliance and recommendation.
- District Engineer: structural/engineering review and delegated approval.
- DEO/CAO/authorized committee: statutory decision based on delegated authority.
- Legal/enforcement officer: notices, responses, appeal and enforcement records.
- Finance officer: fee/receipt verification only.
- Auditor: read-only case and decision history within authority.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `BuildingApplication` | Reference, applicant, site/parcel reference, building use/class, submission dates, owner, state and sensitivity. |
| `PlanVersion` | Application, drawing/document set, professional, signature/verification, version and approval link. |
| `PlanningRuleSet` | Zoning/land-use code, geography, effective dates, source and rule version. |
| `Review` / `ReferralReview` | Application, review discipline, assigned reviewer, findings, conditions, response and decision. |
| `PermitDecision` | Application/plan version, approval state, conditions, issuer, delegated authority and validity. |
| `ConstructionInspection` | Permit, stage, checklist version, date/location, findings, evidence, inspector and outcome. |
| `OccupancyPermit` | Permit/application, completion evidence, final inspection, occupancy class, issuer and validity. |
| `EnforcementAlert` | Site, suspected breach type, reporter, evidence, verification state, notice and outcome. |
| `EnforcementCase` | Alert, legal basis, notices, response, appeal, action, responsible officer and closure. |
| `FeeReceiptReference` | Application, approved fee schedule, amount, reference, payment system, verification state and date. |
| `ApplicationAuditHistory` | Case, actor, action, prior/new state, reason, timestamp and document reference. |

#### Primary screens and workflows

1. **Applicant portal:** eligibility, checklist, plan uploads, fee reference, application status, requests for information.
2. **Application intake queue:** completeness, duplicate/site checks, assignment and statutory-clock visibility.
3. **Zoning/technical review map:** authoritative land-use layers, constrained overlays, referrals and reviewer notes.
4. **Stage inspection app:** foundation/frame/services/final checklist, geo/photo evidence and correction notice.
5. **Permit and conditions register:** approved plan version, conditions, expiry, inspections and occupancy status.
6. **Enforcement case board:** verified alert → notice → response/appeal → inspection → disposition; restricted access and audit.

### 3.6 Mechanical Workshop, Fleet and Road Equipment Management

#### Core features and business rules

- Maintain registry for cars, utility vehicles, motorcycles, graders, tippers, wheel loaders, rollers, excavators and other equipment. Capture asset tag, registration/serial number, make/model/year, owner, department, location, status, meter type, acquisition and disposal history.
- Track operator assignments, licence/certification verification and effective dates. Restrict personal records; verify licences from authorized source where available.
- Manage preventive maintenance/service/calibration schedules by date, odometer or hour meter. Record service performed, parts/labour, vendor, work order, invoice reference, next due and approval.
- Record breakdown report, fault category, severity, location, downtime start/end, diagnosis, repair, return-to-service inspection, root cause and cost.
- Fuel control includes authorized allocation, issue date, litres/unit, vehicle/equipment, meter reading, supplier/receipt reference, operator, approver and reconciliation. Detect unusual consumption or meter rollback; flag for review.
- Meter readings must be monotonic unless a documented replacement/reset/exception is approved. Record meter change and old/new values.
- Spare parts inventory is batch/serial-aware where appropriate; transactions track receipt, issue, return, transfer, stocktake, adjustment, bin/location and authorization. Prevent negative inventory without approved adjustment.
- Equipment assignment to road works links working hours, operator, fuel, work order output and downtime. Separate idle, under repair, reserved, assigned and unavailable status.
- Calibration records identify instrument (e.g. survey equipment), standard, calibration certificate/source, expiry, and restriction on using expired instruments for certified measurements.
- Fleet incident/accident/insurance records have restricted scope and retention; reports to insurer/authority use approved process.

#### User roles and permissions

- Operator: submit daily meter, usage, defects and assigned work; no maintenance or fuel approval.
- Workshop technician: diagnose and record repair/parts; no approval of own procurement/repair payment where segregation applies.
- Workshop manager/Mechanical Engineer: approve service plan, work orders, operator/equipment assignment, fuel controls and return-to-service.
- District Engineer: approve major equipment allocation and capital maintenance within delegation.
- Finance/procurement: approve requisition/commitment/payment according to delegated roles.
- Auditor: review fuel, inventory, maintenance and downtime transaction history.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `FleetAsset` | Asset ID, type, registration/serial, make/model, ownership, meter type, state, location and history. |
| `Operator` / `OperatorAssignment` | User/person reference, qualification/licence status, equipment, dates and verification. |
| `MeterReading` | Asset, meter type/value, time, source, operator, anomaly state and correction history. |
| `MaintenanceSchedule` | Asset, service/calibration type, interval, due reading/date, rule version and status. |
| `WorkshopWorkOrder` | Asset, fault/service, diagnosis, assigned technician/vendor, parts, labour, cost, status and sign-off. |
| `FuelAllocation` / `FuelTransaction` | Asset/work order, litres, receipt, meter reading, supplier, operator, approver and reconciliation. |
| `SparePart` / `InventoryTransaction` | Part code, stock location, quantity, unit, receipt/issue/return/adjustment, source and actor. |
| `EquipmentAssignment` | Asset, work order/project, operator, planned/actual hours, location and dates. |
| `DowntimeEvent` | Asset, failure, start/end, cause, repair link, lost hours and review. |
| `CalibrationRecord` | Instrument, certificate/source, standard, date, expiry, result and restriction. |
| `AssetDisposal` | Asset, condition, approval, valuation/reference, disposal method, date and audit. |

#### Primary screens and workflows

1. **Fleet/equipment dashboard:** availability, maintenance due, hours, downtime, fuel variance, assigned projects.
2. **Asset profile and meter log:** specification, meter history, service and calibration, operator, incidents.
3. **Daily operator log:** assignment, start/end reading, hours, fuel, work order, defect/report.
4. **Workshop board:** fault intake → diagnosis → work order → parts → service → inspection → return-to-service.
5. **Fuel and spare-parts ledger:** authorization, receipt, issue, meter reconciliation, variance review and stock count.
6. **Maintenance planner:** due by date/meter, service provider, budget, parts and overdue risk.

### 3.7 Sector Budgeting, Road Fund and Partner Coordination

#### Core features and business rules

- Track budget year, grant/source, approved allocation, commitment, contract award, release, expenditure, certified work, payment and balance as distinct measures.
- Configure Uganda Road Fund (URF)/road maintenance grants, Water & Sanitation conditional grants, capital development budgets and other sources by official program code, restrictions, fiscal year and authority.
- Link funding to road/segment, water asset, building/site, project and work order; allocations across multiple assets must have explicit apportionment and period.
- Grant formula and eligibility rules are versioned and approved. Calculated indicative entitlement is not a confirmed allocation until official approval/source confirmation.
- Support annual work plans, procurement plans, commitment and quarterly/term reports aligned to official calendar and allowed budget line.
- Track release/disbursement and external finance reference; do not call a local planned amount “received.” Reconcile authorized finance-system statement or verified receipt.
- Contract commitments and variations must remain within approved budget or be escalated for reallocation/approval. Prevent over-commitment according to delegated policy.
- Partner register includes organization, agreement, sector, road/water/building assets, sub-county/parish footprint, intervention, dates, budget/aggregate contribution if allowed, target output, reporting contact and status.
- Map partner and district work by asset/location/time to flag potential overlap. Overlap is for coordination review, not assumed duplication or misappropriation.
- Provide partner-scoped reporting and export; prohibit access to other partners' confidential contract, evaluation, finance or personal data.
- Public reporting uses approved aggregate budget/project status and excludes procurement-sensitive and security-sensitive information.

#### User roles and permissions

- District Engineer/sector head: develop technical work plan and asset-level priorities.
- Finance Officer: maintain funding codes/budget/release/payment statuses and reconciliation.
- Procurement Officer: maintain procurement plan/contract links and commitment status.
- CAO/committee: approve budgets and reallocation within delegated authority.
- Sub-county chief/committee: submit local priorities and validate location/access, not finance certification.
- Partner focal person: manage own approved project footprint and aggregate progress.
- Auditor: review full budget/contract certification trail in approved scope.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `FundingSource` | Official code, authority, restrictions, currency, effective dates and source system. |
| `GrantProgram` | URF/water/capital program, formula/eligibility version, fiscal period and permitted use. |
| `SectorBudget` / `BudgetLine` | Fiscal year, source, section, approved ceiling, category, revision and approver. |
| `AssetAllocation` | Budget line, road/segment/water asset/project, amount, period, allocation basis and approval. |
| `Release` | Budget/allocation, amount/date, official reference, receiving account reference (masked), state and reconciliation. |
| `Commitment` | Budget line, procurement/contract/work order, committed amount, approval and remaining capacity. |
| `Expenditure` | Contract/IPC/payment reference, amount, date, category, external finance source, state and audit. |
| `PartnerOrganization` | Organization, agreement/status, scope, privacy/visibility and contact. |
| `PartnerProject` | Partner, intervention, duration, funding/outputs, contract/agreement reference. |
| `PartnerFootprint` | Project, road/water/building asset or geography, planned/actual work, dates and status. |
| `OverlapReview` | District/partner footprint intersection, reviewer, coordination result, actions and closure. |
| `BudgetRevision` | Prior/new values, reason, authority, date and source document. |

#### Primary screens and workflows

1. **Sector budget planner:** funding envelope by source/program/year, work plan, asset/site allocation, approvals and balances.
2. **Grant release tracker:** expected vs confirmed release, official reference, reconciliation and variance.
3. **Contract commitment view:** procurement plan, awarded value, variations, commitments, certified claims, payments and available balance.
4. **Asset-level expenditure map:** road/site allocation, approved work, partner contribution, public summary and data date.
5. **Partner registry and footprint map:** organization/agreement, intervention, asset/geography, time, status and potential overlap.
6. **Coordination review:** overlap flag → convene/assign → record complementary scope or resolved issue → close with rationale.

### 3.8 Analytics, Dashboards, Security and Interoperability

#### Core features and business rules

- Provide role-specific dashboards for field/sub-county, technical sections, district executive and partner users, with period, source, last updated time, denominator/method and data freshness.
- Road dashboards show network by authority/surface/condition, maintainable length, work plan and completion, bridges, bottlenecks, access to public services, seasonal closures and maintenance funding.
- Water dashboards show source functionality/age, safe-water methodology/denominator, distance to functional source, repair backlog, WUC/HPM response, sanitation and water-quality issues.
- Capital dashboards show pipeline, budget, procurement, contract, progress, test/non-conformance, variations, IPCs, schedule/cost risk and closeout.
- Building control dashboards show submission backlog/statutory clock, permits, stage inspections, occupancy and verified enforcement cases.
- Fleet dashboards show service due, availability, fuel intensity, hours/downtime, breakdown and parts.
- Enforce RBAC and attribute scopes at service/query level. Sensitive maps, contract details and private plans must not be exposed in general dashboards.
- Geospatial analytics must publish CRS, geometry version, source, accuracy, method, time, spatial resolution and caveat. Do not present uncertain crowd/field locations as surveyed positions.
- Maintain audit events for access to sensitive plans/contracts, search, data changes, approvals, exports, payments/IPC, permission changes, integrations and emergency access.
- Implement privacy/security: MFA for privileged roles, TLS, encryption at rest, managed keys, secrets management, secure attachment storage, malware scanning, rate limits, secure sessions, backup/restore, vulnerability management, incident response and records retention.
- Interoperate with MoWT, MWE, URF, finance/procurement portals and GIS/reference systems only under approved agreements and mapped identifiers.
- Machine integration uses a gateway, endpoint scopes, OAuth2/OIDC or mutual TLS as authorized, key rotation, schema validation, idempotency, correlation IDs, retries/backoff, dead-letter queue, monitoring and reconciliation.
- Field offline sync supports scoped assignments, encrypted local data, operation IDs, server receipt, conflicts, revocation and diagnostics without sensitive payloads.
- Contractors see only awarded contracts and approved documents. Bid evaluation records and unsuccessful tender data remain restricted under applicable procurement policy.
- Geotagged media is treated as evidence metadata, not conclusive proof. Preserve source, hash, capture/upload time and review state; flag missing/altered/inconsistent metadata for human review.

#### User roles and permissions

- Road overseer, field assistant, HPM/technician: assigned asset/work orders, field capture and own sync issues.
- Sub-county chief/committee: local needs and approved progress summaries.
- Senior Civil Engineer/DWO/Mechanical Engineer/Physical Planner: functional technical dashboards and approvals in their section.
- District Engineer: district works oversight and technical approvals within authority.
- CAO/Executive Committee: approved financial/project summaries and delegated decision queues.
- Finance/procurement: financial/contract dataset only within authorized function.
- Partner: own contract/program footprint and aggregate results.
- Auditor/DPO: audit/access/export review within approved authority.
- Integration service accounts: specific endpoint/dataset scopes only.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `UserAccount` | Identity-provider subject, status, authentication metadata. |
| `Role` / `Permission` | Role, action, resource and policy version. |
| `ScopeAssignment` | User/service account, district/sub-county/asset/project/contract scope, effective dates, grantor and expiry. |
| `AuditEvent` | Actor, action, resource, time, source/device, purpose/reason, outcome, correlation/integrity metadata. |
| `AccessPurpose` / `EmergencyAccessGrant` | Purpose, restricted scope, justification, approver, expiry and review. |
| `DashboardDefinition` | Role, allowed data sources, calculation/indicator versions, filters and display rules. |
| `DataQualityIssue` | Asset/project/field, rule version, severity, owner, due date, disposition and history. |
| `IntegrationEndpoint` | External system, owner, endpoint, auth method, scopes, schema/version and health. |
| `ExternalCodeMapping` | Local asset/project/funding code ↔ external code, version, effective dates and review state. |
| `DataExchangeJob` | Endpoint, dataset/version, period, counts, hash, status, rejects, retries and acknowledgement. |
| `SyncOperation` | Device/client ID, local change UUID, entity version, received/accepted/rejected/conflict status and timestamps. |
| `ExportRequest` | Actor, purpose, scope, approval, filters, generated file, expiry and access history. |

#### Primary screens and workflows

1. **Field worklist/map:** assigned inspections, due work, high-severity alerts, offline queue and last sync.
2. **District Engineer command dashboard:** road/water/project/fleet map, budget, condition, risk and approvals.
3. **Technical review queues:** design, test, variation, IPC, permit, repair and completion approvals by section.
4. **District executive dashboard:** approved budget and project summaries, service-access impacts, risks and decision records.
5. **Data-quality/geospatial workbench:** duplicates, invalid geometry, stale condition, missing evidence, ratio/outlier and reconciliation queues.
6. **Access and audit administration:** role/scope reviews, emergency access, sensitive attachment reads and export logs.
7. **Interoperability console:** endpoint health, mappings, exchange queue, errors/retries, acknowledgements and reconciliations.
8. **Contractor portal:** own contract, official baseline, notices, submissions, measurement/certification status and payment references.

## 4. System-wide ERD / data-model overview

The logical design is relational-first with a spatial extension for points, lines and polygons. Object storage holds drawings, photos, test certificates and supporting documents with access controls; the database stores immutable metadata, hashes and references.

```text
AdministrativeUnit (parent_id) ──< AssetAdminAssignment >── Road / WaterAsset / SchoolSite / BuildingSite
Road ──< RoadSegment (line geometry, chainage, surface, condition)
  ├──< Structure (bridge/culvert/drift) ──< StructureInspection
  ├──< RoadConditionSurvey / RoadBottleneck
  ├──< MaintenancePlanItem ──< WorkOrder ──< MeasurementRecord
  └──< ProjectScopeVersion / PartnerFootprint

WaterAsset ──< FunctionalityAssessment / WaterQualitySample / WaterRepairOrder
  ├──< WUC / HPM service assignment
  └──< WaterCoverageEstimate >── AdministrativeUnit
SanitationAsset ──< SanitationInspection

CapitalProject ──< ScopeVersion / Estimate / BoQ ──< BoQLine
  └── Contract ──< SiteInspection / MaterialTest / NonConformance
       ├──< VariationOrder ──> Revised BoQ
       └──< IPC ──< IPCLine ──> PaymentReconciliation

BuildingApplication ──< PlanVersion / Review / ConstructionInspection
  ├── PermitDecision ──> OccupancyPermit
  └── EnforcementAlert ── EnforcementCase

FleetAsset ──< MeterReading / MaintenanceSchedule / WorkshopWorkOrder / FuelTransaction
  ├──< EquipmentAssignment >── WorkOrder/Project
  └──< InventoryTransaction >── SparePart

FundingSource ──< GrantProgram ──< BudgetLine ──< AssetAllocation
PartnerOrganization ──< PartnerProject ──< PartnerFootprint >── Asset/AdministrativeUnit

UserAccount ──< ScopeAssignment >── Role/Permission
UserAccount ──< AuditEvent / ExportRequest
IntegrationEndpoint ──< DataExchangeJob ──< ExternalCodeMapping
Device ──< SyncOperation
EvidenceAttachment ──> Inspection/Project/Permit/Asset/IPC with hash and classification
```

### 4.1 Common schema conventions

- Use immutable opaque primary keys (UUID or equivalent); store official road, water-point, permit, contract, grant and national asset codes separately with issuer/source.
- Use effective dates and version history for road classification/geometry, ownership, authority, standards, BoQ, grants, zoning, contract, permits, condition, maintenance policy and external mappings.
- Store UTC timestamps; use local legal/financial date and timezone explicitly for reporting periods.
- Include `created_at`, `created_by`, `updated_at`, `updated_by`, `source_system`, `record_version`, status and approval references on mutable business records.
- Store geometry with explicit CRS, geometry type, coordinate accuracy, source, capture/verification date, and geometry version. Engineering length/area calculations identify CRS/method.
- Use controlled vocabularies with code, definition, standard/version and effective dates; retain code version used historically.
- Distinguish unknown, not assessed, not applicable, zero, non-functional, abandoned and pending verification.
- Approved baselines, measurements, tests, variations, IPCs, payment reconciliations and permits use append-only revisions/reversals; no silent overwrite.
- Evidence attachments are encrypted, access-controlled, malware-scanned, hash-verified where possible, retention-governed and separated from general public map data.
- Enforce uniqueness/idempotency for asset codes, water-source candidates after review, work-order scope, BoQ line/cumulative measurement, IPC references, permit/application references, fuel transactions and integrations.
- Use soft-void/reversal with reason and approval for accountable records. Physical deletion follows applicable records/privacy schedule and must retain mandated audit metadata.

## 5. Offline field inspection and geospatial validation strategy

### 5.1 Offline field operation

1. **Encrypted local store:** cache only assigned assets, work orders, checklists, map excerpts, reference codes and minimum relevant contract information. Encrypt at rest using platform-secure key storage and device access controls.
2. **Scope-limited downloads:** field users receive only assigned roads, sites, structures and projects for a bounded offline period. Restrict private plans, contractor commercial information, tender data and finance details.
3. **Capture envelope:** every local record has client-generated UUID, device/user ID, local timestamp/timezone, schema/checklist version, assignment ID, base record version, location/accuracy, dependency references and pending/sending/accepted/rejected/conflict status.
4. **Evidence preservation:** keep original photo file when policy permits; record cryptographic hash, device/capture time, upload time, coordinates/accuracy source, associated asset/project/inspection, uploader and metadata-verification state. Do not strip required metadata during upload.
5. **Outbox sync:** prioritize urgent safety/road closure alerts, then measurements, inspection reports and routine updates. Use resumable, bounded batches, compression, exponential backoff and idempotent operation IDs.
6. **Server receipt:** acknowledge each operation with server ID/version, accepted/rejected/conflict outcome, validation result and server receipt time. “Captured offline” is not “submitted”, “verified” or “certified.”
7. **Conflict resolution:** append-only inspection submissions and measurements are not last-write-wins. Asset geometry conflicts show field and master versions; assigned steward resolves with reason. Contractor and district submissions remain separately attributable.
8. **Permission expiry/revocation:** use bounded offline authorization leases, re-check on sync and revoke device credentials/cache access when device is lost or assignment ends.
9. **Quality prompts:** require reason for poor GPS accuracy, blocked access, missing photo, changed asset location, exceptional quantity, and suspected duplicate; allow documented alternative evidence/verification.
10. **Operational visibility:** show last successful sync, pending/rejected/conflicting item count, photo upload progress, map/data age and retry action. Diagnostics must not export sensitive contract/plan content.

### 5.2 Geospatial validation and evidence controls

- **Coordinate validation:** enforce valid latitude/longitude ranges; verify geometry type, CRS, coordinate order, plausible accuracy, duplicate coordinates and distance from expected assignment/site.
- **Assignment geofence:** compare field observation to assigned road corridor/site with configurable buffer reflecting GPS accuracy and road width. Out-of-area results are flagged, not automatically discarded; authorized override records reason.
- **Road topology:** validate line endpoints/connectivity, self-intersections, duplicate overlaps, segment order, chainage continuity, geometry validity, length changes and boundary crossings.
- **Water-point duplicate check:** compare source type, local/national code, coordinates/accuracy radius, name/community, commissioning year, WUC and photo similarity/reference. Present candidate pairs to a water asset steward; do not auto-merge.
- **Photo proximity/time review:** compare capture metadata with inspection date and site coordinates; flag absent/mismatched/edited metadata, repeated identical hashes, image reuse and timestamps outside assignment. Metadata is a signal only because it can be altered.
- **Temporal evidence:** record capture time and server receipt separately; do not infer sequence solely from device clock. Detect clock skew and request supervisor disposition.
- **Measurement validation:** compare quantity to approved BoQ line, segment/chainage, prior cumulative certified quantity, method/instrument and tolerance. Overruns, gaps, negative or duplicate quantities require review.
- **Payment gate:** IPC progression checks approved contract/BoQ/variation versions, independent field measurement, required tests, non-conformance clearance, verified site inspection and contract-specific approvals. Photos/GPS alone can never satisfy all gates.
- **Quality/material tests:** sample IDs are unique, chain-of-custody complete, instrument calibration valid, standard version known, and failed test has a linked non-conformance and disposition.
- **Water functionality validation:** assessment includes date, method, source identity and required checklist. A source previously marked functional is not assumed functional indefinitely.
- **Building plan validation:** coordinates/parcel overlay use approved land-use dataset version, accuracy and jurisdiction; automated conflict is a review flag, not a legal decision.
- **Ratio/plausibility checks:** coverage and distance calculations include population denominator source/date; asset condition and functionality have stale-data indicators; impossible geometry/length/count combinations block certification where material.
- **Audit and exception:** every override, location correction, evidence exception, approval override and payment-gate exception requires authorized role, structured reason, reviewer and audit trail.
- **Privacy and security:** use approved media classification, redact personal/vehicle identifiers where not needed, prohibit public map exposure of sensitive assets, and apply retention/deletion policy.
- **Testing:** test offline duplicates, out-of-order sync, GPS error, photo mismatch/reuse, meter rollback, changed geometry, BoQ variation, cumulative IPC limits, network outage and restore/reconciliation.

## 6. Interoperability contract

### 6.1 Integration principles

- Maintain a system-of-record matrix for road/water assets, district boundaries, procurement, contract, finance/payments, building plans, fleet and national reporting.
- Each integration requires a named data owner, purpose/data-sharing agreement, legal authority, minimum dataset, endpoint owner, retention, security contact and incident process.
- Use versioned API schemas or approved file exchange with stable identifiers, CRS declaration, idempotency, pagination, correlation IDs, retry semantics, acknowledgement and reconciliation.
- Stage imported official road/water codes, standards and geographies for review before activating them as master data.
- Treat finance/procurement integration status as authoritative only after external acknowledgement/reconciliation; local record state is not proof of payment/contract award.
- Use scoped machine accounts, key rotation, mutual TLS/OAuth2 as approved, audit of inbound/outbound payload metadata, and a test/sandbox environment.

### 6.2 Candidate interfaces

| Interface | Minimum behavior |
|---|---|
| MoWT road reporting | Road authority/class/length/condition/maintenance outputs mapped to official IDs, standards and reporting period; validate and reconcile submitted totals. |
| MWE water reporting | Source registry/functionality/coverage and sanitation indicators mapped to approved definitions; include denominator/method and data freshness. |
| Uganda Road Fund / grant reporting | Work plan, eligible road segments, grant allocation/use, maintenance outputs and supporting references under approved schema. |
| Finance system/portal | Budget, commitment, payment reference/status and reconciliation; no credentials; preserve the finance system as authoritative for disbursement. |
| Procurement portal | Procurement plan, tender/contract identifiers, award and amendments; respect restricted procurement data and approval policy. |
| GIS/land administration | Versioned boundaries, parcel/zoning references and CRS; staged import, conflict report and legal-authority review. |
| Contractor/engineering systems | Contract scope, submittals, tests, progress and IPC references with signed/attributable submissions; no external system directly approves DMS records. |
| Messaging/incident gateway | Minimal alert content, recipient authorization, delivery/retry state and fallback escalation; no unnecessary personal/contract data. |

## 7. Non-functional and operational requirements

| Area | Production requirement |
|---|---|
| Availability | Define service-level objectives by deployment; field capture queues safely during outages; publish planned maintenance and service status. |
| Performance | Spatial indexes for geometry, pagination for project/asset lists, generalized map layers by zoom, cached district indicators and bounded photo uploads. Set targets using expected asset count/field concurrency. |
| Security | Enforce service-layer authorization, MFA for privileged functions, TLS, encryption at rest, secrets/keys, secure upload, malware scanning, patching, backups and incident response. |
| Privacy/confidentiality | Classify plans/contracts/land references, restrict personal and commercial data, control exports, define legal retention and data-sharing agreements. |
| Geospatial integrity | CRS registry, geometry validation, source/accuracy metadata, spatial QA, versioned boundaries, map tile licensing and clear uncertainty display. |
| Evidence integrity | Hash and timestamp metadata, immutable approval history, restricted object access, file scanning, retention/hold policy and provenance. |
| Accessibility | Responsive interface, keyboard operation, accessible contrast/labels, field usability in sunlight, low-bandwidth support and local-language readiness. |
| Localization | Separate labels from codes; support local calendar, date, units, currency and language without changing canonical values. |
| Observability | Monitor sync backlog, attachment failures, map service/CRS errors, integration rejects, approvals, unusual export/download, backup health and reconciliation. |
| Recovery | Define/test RPO/RTO, encrypted backup, restore, evidence-object recovery, offline backlog replay, key recovery and continuity process. |
| Change management | Version engineering standards, checklists, BoQs, grant rules, map layers, API mappings and approvals; migration impact and rollback per change. |
| Support | Define sub-county focal persons, district technical support, contractor onboarding, field device support, severity levels and escalation contacts. |
| Device operations | Approved device enrollment, secure updates, lost device revocation, offline cache expiry, camera/GPS permission handling and field testing. |

## 8. Phased implementation roadmap

### Phase 0 — Governance, engineering standards and readiness

- Confirm legal authorities, road classification/IDs, condition rubric, CRS, boundaries, water asset definitions, engineering standards, procurement/IPC rules, building approval workflow, URF/MWE grant rules, records/privacy policy and reporting interfaces.
- Reconcile existing road, water, project, building, fleet and grant registers; identify authoritative source and owner for each.
- Conduct field connectivity/GPS/photo/device assessment, contractor workflow discovery, threat/privacy assessment and infrastructure data-quality baseline.
- Deliver: signed data dictionary, geometry/CRS standard, role/scope matrix, evidence policy, contract/IPC matrix, integration inventory, pilot selection, migration/reconciliation plan, training and acceptance criteria.

### Phase 1 — Asset registry and geospatial foundation

- Implement identity/RBAC, administrative geography, road/segment/structure register, water/sanitation asset register, coordinates/provenance, map layers, condition/functionality surveys and duplicate-review queue.
- Pilot across urban, rural and community roads, bridges/culverts and multiple water-source types.
- Exit criteria: asset IDs and geometry reconciled, CRS/accuracy recorded, duplicate candidates adjudicated, role tests pass and field map matches accepted inventory.

### Phase 2 — Maintenance and water service operations

- Add road maintenance planning, work orders, road gang/overseer schedules, equipment links, water fault/repair dispatch, WUC/HPM and functionality follow-up.
- Add offline field capture, priority synchronization, audit, photo provenance and sync conflict workflow.
- Exit criteria: field reports sync without loss/duplication; work scopes map to asset/chainage; repairs receive independent verification; operational status reflects assessment date.

### Phase 3 — Capital projects, contract supervision and IPC controls

- Add project pipeline, estimates/BoQs, contracts, contractor portal, inspection logs, measurements, quality tests, non-conformance, variations, IPC review and external finance reference.
- Implement evidence integrity and payment gate checks before permitting IPC certification.
- Exit criteria: approved baseline immutable; cumulative quantity/variation checks pass; technical and financial approvals are separated; sample IPCs reconcile with contract/finance source.

### Phase 4 — Building control, fleet and workshop

- Add building plan submission/review/permits/stage inspection/enforcement and occupancy workflow under approved legal rules.
- Add fleet/equipment, meter, fuel, spare-parts, maintenance, calibration and downtime.
- Exit criteria: private plans are access-restricted; permit decisions follow delegated authority; fuel/meter and inventory ledgers reconcile; expired calibration flags prevent unauthorized certification.

### Phase 5 — Sector budgeting, partners and national exchange

- Add URF/water/capital budgets, asset-level allocations, releases, commitments, expenditure and partner footprints/overlap review.
- Productionize approved MoWT/MWE/finance/procurement/GIS interfaces with monitoring, mapping version, retry, acknowledgement and reconciliation.
- Exit criteria: allocations/commitments/releases are not conflated; partner segregation passes; external submissions reconcile; public outputs pass confidentiality review.

### Phase 6 — District-wide rollout and continuous improvement

- Roll out by sub-county and technical function; scale maps, storage, offline device management, contractor onboarding, training, service desk, performance and disaster recovery.
- Improve risk-based maintenance, coverage and project analytics only after data-quality governance and stakeholder validation.
- Measure asset completeness, condition freshness, maintenance completion, water functionality, construction quality, IPC exceptions, fleet availability, data timeliness, sync failures and user adoption.
- Exit criteria: service-level and recovery targets met, field-to-HQ workflows accepted, integration owners sign off, audit and access reviews complete, and DEO/district executive acceptance recorded.

### 8.1 Release gates for every phase

1. Accountable engineering/sector authority approves standards, asset definitions and workflow version.
2. Authorization, procurement segregation, privacy and security tests pass, including negative access cases.
3. Asset migration, geometry, length and external identifiers reconcile with source owners.
4. Offline and geospatial workflows are tested in representative field conditions, including GPS errors and intermittent connectivity.
5. Contractor, field staff, sub-county committees, technical heads, finance/procurement and executives complete role-appropriate user acceptance.
6. Evidence handling, payment/permit approval, training, support, backup, rollback and incident procedures are operational.
7. Post-release review records data quality, sync, evidence, safety, financial and user outcomes before scaling.
