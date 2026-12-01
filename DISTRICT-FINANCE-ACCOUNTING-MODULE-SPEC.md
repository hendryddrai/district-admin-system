# District Finance & Accounting Department Module

## 1. Purpose, scope, and design principles

This specification defines a district public financial management (PFM) module for a District Management System (DMS). It connects local revenue operations, sub-county and parish administration, department budget holders, procurement, internal audit, treasury, and the Chief Finance Officer (CFO) / Accounting Officer.

The design covers local revenue; annual and medium-term budgeting; commitment and expenditure control; general ledger and fund accounting; cash and bank reconciliation; payables, payroll deductions and fixed assets; grants and lower-local-government transfers; and financial controls, reporting and interoperability. The system should support a district's approved financial processes, not create new legal authority. Unless explicitly authorized and accredited, it is an operational and reconciliation layer—not the statutory accounting ledger, national treasury/IFMIS, tax authority, payroll master, procurement system, banking channel, or payment execution service.

The terminology includes Ugandan-style local government and central grant concepts. Confirm the jurisdiction and the applicable Public Finance Management Act and regulations, local government financial rules, procurement and disposal rules, tax and revenue ordinances, accounting standards, records schedules, and current national chart of accounts before implementation. This specification does not presume that a particular grant, levy, tax, approval, or financial year applies to every district.

### 1.1 System principles

1. **One authoritative financial record:** designate the system of record for budgets, ledgers, suppliers, payroll, procurement, bank statements, assets, and grant releases. Avoid competing ledgers.
2. **No silent financial mutation:** posted journals, receipts, payments, bank reconciliations, approved budgets and certified accountabilities are corrected through controlled reversal, adjustment, or amendment—not overwritten or deleted.
3. **Double-entry integrity:** every posted journal balances in the same functional currency; drafts may be incomplete but cannot affect official balances.
4. **Budget and cash are distinct controls:** an appropriation, warrant/release, commitment, accrued liability, cash balance, and payment are separate states and balances.
5. **Segregation of duties (SoD):** initiation, review, approval, posting, custody, reconciliation, and audit are assigned separately for material transactions. No user approves or pays their own request.
6. **Least privilege and scoped access:** enforce role, organization, vote, fund, bank account, location, transaction state, and amount/authority limits on the server side.
7. **Traceable lineage:** preserve source document references, actor, time, device/channel, business purpose, accounting dimensions, validation results, approvals, and integration status.
8. **Versioned policy:** chart of accounts, fiscal calendars, budget ceilings, taxes, fee schedules, grant conditions, thresholds, approval limits, and workflows are effective-dated and approved.
9. **Human accountability:** duplicate, unusual, late, or over-limit activity is flagged for review and never silently rejected, posted, or changed based only on an anomaly score.
10. **Privacy by design:** financial records contain personal and commercially sensitive data. Minimize, classify, encrypt, mask and retain data according to approved policy.

### 1.2 Decisions and authorities required before production

| Topic | Design baseline | Local decision / evidence required |
|---|---|---|
| Applicable jurisdiction | District/local government PFM | Confirm country, governing legislation, accounting standards, delegated authorities and regulator guidance. |
| System of record | DMS coordinates workflow and may exchange with statutory finance/IFMIS | Decide whether this is read-only, staging/reconciliation, or an authorized ledger. Obtain written approval and interface/data-sharing agreements. |
| Chart of accounts | Multi-dimensional, versioned account structure | Obtain the officially mandated codes, posting rules, fund classifications, mapping ownership and effective dates. Do not invent code values. |
| Fiscal calendar and currency | Configurable district financial year; one functional currency per ledger | Confirm financial year, accounting basis, currency, rounding, exchange rates, period close and opening balance process. |
| Revenue authority | Register and assess only authorized revenue streams | Confirm each legal revenue stream, taxable/chargeable event, rate, exemptions, appeal, receipt format, delegated collection authority and refund policy. |
| Budget and warrant | Approved appropriation and release control are distinct | Confirm legal budget stages, warrant/release authority, virement rules, supplementary budget process and commitments policy. |
| Procurement and payment | DMS may track references and matching evidence | Identify procurement/payment systems of record, thresholds, procurement methods, delegated authority, retention/tax rules and approved payment providers. |
| Banking and mobile money | Provider integration is disabled until contracted | Confirm participating banks/providers, legal entity/merchant accounts, settlement timing, callbacks, reconciliation files, fees, refunds and security certification. |
| Grants and transfers | Track conditions, receipts, releases, use and accountability | Confirm grant catalogue, transfer formulae, eligible recipients/expenditure, reporting deadlines, unspent-funds treatment and recovery rules. |
| Payroll and assets | Reconcile only authorized extracts/identifiers | Confirm authoritative payroll/HR and asset registers, permissible matching keys, privacy basis and capitalization/depreciation policy. |
| Retention and disclosure | Financial and audit evidence is retained under approved schedules | Confirm statutory retention, public access/FOI obligations, privacy, tax record and litigation-hold requirements. |
| Offline collection | Mobile collection may capture receipting intents and sync later | Confirm whether law permits offline receipt issuance; receipt number allocation, duplicate prevention, cash custody, device security and sync cutoffs. |

## 2. Shared roles, scopes, and access model

Authorization is the intersection of role, organization/geography, fund, vote, account, bank account, delegated limit, and transaction state. Amount limits and approval chains are configurable, effective-dated, and approved by the Accounting Officer. Access is checked on every server-side read, write, export and integration operation; hiding UI controls is not authorization. Shared accounts are prohibited. Privileged and external integrations use attributable identities, strong authentication, and managed credentials.

| Role | Scope and permitted actions | Explicit restrictions / SoD |
|---|---|---|
| Revenue Assessor | Assigned stream and location; maintain assessment evidence, draft bills and initiate authorized adjustments | Cannot approve own assessment override, collect/settle, refund, or reconcile own receipts. |
| Parish/Sub-county Revenue Collector | Assigned routes/markets/streams; record authorized collections and issue controlled receipts | Cannot alter approved tariff, void receipts without approval, reconcile own cash, or post revenue journals. |
| Collector Supervisor / Revenue Officer | Review assessments, collector allocations, receipt books, daily returns and variance explanations | Approval limit applies; cannot independently reconcile collections they handled. |
| Cashier / Treasury Clerk | Record custody, deposit and authorized disbursement staging | Cannot initiate and release the same payment; cannot reconcile own cash/bank activity. |
| Department Budget Holder | Prepare bids, plans, requisitions, forecasts and performance explanations for assigned vote/program | Cannot create appropriation authority, approve own requisition, certify own delivery, or post payments. |
| Budget Officer | Maintain ceilings, consolidate budgets, monitor execution, validate budget availability and prepare warrants | Cannot independently approve own warrant, pay suppliers, or modify posted ledger entries. |
| Procurement Officer | Manage procurement plan and procurement references, LPO/contract and evaluation records within delegation | No supplier payment release or sole certification of delivery and invoice. |
| Requesting Officer / Requisitioner | Initiate a requisition for assigned activity and submit evidence | Cannot approve own request, amend approved order unilaterally, confirm own receipt or pay. |
| Receiving / Technical Officer | Independently record goods received or works/services completed against approved order | Cannot approve own purchase/payment or modify the approved order. |
| Accounts Payable Accountant | Validate invoices, tax/retention, match evidence, prepare voucher and aging | Cannot release payment batch or approve own vendor changes. |
| General Ledger Accountant | Prepare journals, maintain approved mappings, run accounting periods and reports | Posting access limited by delegation; cannot approve own material journals or reconcile bank accounts they control. |
| Treasury / Bank Signatory | Review cash position and release approved payment batches under dual authorization | Cannot change a validated voucher or beneficiary after approval; separate from batch preparer. |
| Payroll / HR Liaison | Submit authorized payroll/deduction extracts and resolve aggregate reconciliation exceptions | Minimum necessary access; no unrestricted payroll edits or unilateral payment. |
| Asset Accountant / Custodian | Register capital assets, classify/capitalize, reconcile physical counts and disposals | Cannot approve own disposal or independently change capital policy. |
| Grant / Transfer Officer | Track grant conditions, allocations, transfers and recipient accountability | Cannot create release authority or certify own recipient expenditure. |
| CFO / Chief Finance Officer | District finance oversight; approve transactions and reports within delegated authority | Cannot bypass required independent controls; higher-risk items may require Accounting Officer/committee approval. |
| Accounting Officer / Approving Authority | Approve statutory budget, warrant, payment, close and financial statements within law | Must not originate or process the same transaction; delegation and absence rules recorded. |
| Internal Auditor | Read-only access to approved scope, logs, documents and control evidence; raise findings | Cannot initiate, approve, post, reconcile or change transactions under audit. |
| System Administrator | Manage technical configuration, users and services | No routine finance data access; privileged access is time-bound, logged and reviewed. |
| Integration Service Account | Specific APIs, accounts, operations and data contracts | No interactive login; scoped credentials, rate limits, rotation, idempotency and separate audit identity. |

### 2.1 Enforceable SoD control matrix

| Transaction/control | Initiate | Verify | Approve | Post/release | Reconcile / audit |
|---|---|---|---|---|---|
| Revenue assessment and adjustment | Assessor | Revenue supervisor | Delegated revenue authority | Authorized collector/cashier records settlement | Different officer reconciles collector and bank/mobile settlement |
| Budget and warrant | Vote holder / Budget Officer | Budget Officer / CFO review | Delegated budget authority / Accounting Officer | GL/Treasury posts only after approval | Internal Audit independently reviews |
| Purchase-to-pay | Requester | Procurement and independent receiver | Delegated approver | AP prepares; separate treasury signatory releases | Independent bank reconciler; Auditor read-only |
| Journal entry | Accountant | Independent reviewer | Delegated journal approver | Authorized GL poster | Period close reviewer / Internal Audit |
| Vendor bank details | Authorized vendor/onboarding clerk | Independent verification using approved channel | Authorized approver | System applies only after approval | Change report reviewed; no same-user payment release |
| Bank reconciliation | Reconciliation preparer | Independent reviewer | Approver for adjustments | Authorized accountant posts adjustment | Internal Audit samples and monitors exceptions |
| Grant transfer/accountability | Grant officer | Receiving entity / technical reviewer | Delegated transfer authority | Treasury disburses | Independent reconciliation and accountability review |
| Asset disposal | Custodian proposes | Independent verifier/valuer | Authorized disposal committee/approver | GL/asset accountant records approved disposal | Internal Audit / asset count reconciliation |

**Technical enforcement:** use immutable approval events rather than mutable `approved_by` fields alone; reject self-approval where policy requires; apply amount thresholds to aggregate linked commitments, not merely individual invoices; require step-up authentication for configured high-risk actions; re-check the approver's active role, delegation, scope, and limit at decision time; make approval invalid if protected transaction fields change afterward.

## 3. Module specifications

### 3.1 Local Revenue Mobilization, Assessment & Collection

#### Core features and business rules

- Maintain governed registries for taxpayers/businesses, properties, markets/stalls, licences, permits and authorized chargeable assets. Separate a person/entity identity from one or more revenue accounts and chargeable objects. Assign stable internal IDs; store official identifiers only when authorized.
- Configure revenue stream, legal basis, assessment unit, tariff/rate, frequency, exemptions, effective dates, appeal path, due dates, penalties, billing rules, collector permissions and receipt requirements. Rate changes require dated approval and never recalculate finalized bills retroactively.
- Support assessed charges, billing schedules, demand notices, payments, partial payments where legally allowed, arrears, credits, refunds and disputes. Every assessment is traceable to the chargeable object, policy version, calculation inputs and author.
- Calculate a bill using a deterministic, versioned rule and retain the result snapshot, rate version, quantity/basis, rounding, tax/fee treatment and responsible authority. Overrides require reason, evidence and independent approval.
- Record cash, bank, mobile-money or approved agent collections with unique server-controlled receipt IDs, amount, payer/revenue account where available, stream, location, collector/device, timestamp, channel, settlement reference and status. Provider confirmation is distinct from an initiated or pending payment.
- Daily collector accountability compares assigned collections, controlled receipt sequence, voids/refunds, declared cash, deposits and provider settlement. Unexplained variance becomes an exception; it cannot be cleared by editing the original receipt.
- Reconcile against bank/provider settlement records and separate gross revenue, provider fees, reversals, chargebacks and net settlement. Duplicate callbacks/imports use idempotency keys and are not posted twice.
- Track actual collections versus approved targets by stream, period, administrative unit, collector and channel. Dashboards show net/gross basis, source completeness and date of last reconciliation.
- Never store payment-card security codes or unnecessary identity documents. Restrict tax/property/person details and exports by purpose. Local tariffs and exemptions require authoritative approval.

#### User roles and permissions

Revenue assessors maintain scoped registers and draft assessments. Collectors collect and record authorized receipts only for assigned streams and places. Supervisors allocate controlled receipt ranges/devices, review voids, deposits, arrears and collector returns. Treasury/cashiers acknowledge custody and deposits but do not perform their own reconciliation. Revenue officers approve configured assessments, adjustments and refunds. Accountants post reconciled revenue journals. CFO/Accounting Officer review performance and approve within delegation. Internal Audit has read-only examination access.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `RevenueStream` | Legal authority reference, code, name, owning vote, collection method, active dates, tariff policy. Parent of tariffs and assessments. |
| `TariffVersion` | Stream, charge basis, rate/formula reference, effective interval, approval event, currency, rounding and exemption reference. Immutable after use. |
| `RevenueAccount` | Internal taxpayer/business account, entity type, authorized identifiers, status, contact reference with restricted access; may own chargeable objects. |
| `ChargeableObject` | Property/market stall/licence/permit/business/location ID, administrative unit, attributes, owner/account links, effective dates and verification status. |
| `Assessment` | Account/object, stream, period, rule/tariff version, calculated basis/amount, assessor, evidence, status and appeal. |
| `Bill` / `BillLine` | Assessment, due date, charge components, adjustments, balance, legal reference and immutable finalized snapshot. |
| `Receipt` | Unique receipt number, bill/account, gross amount, channel, collector, device, date, location, settlement status, reversal/void link. Append-only after issuance. |
| `PaymentTransaction` | Provider/bank reference, idempotency key, initiated/confirmed/settled/reversed state, gross, fees, net, currency and callback/import provenance. |
| `CollectorAssignment` | Collector, stream, geography, time interval, receipt/device allocation and supervisor. |
| `CollectorReturn` | Period, allocated receipts, cash declared, deposit evidence, settlement totals, variance, reviewer and status. |
| `RevenueReconciliation` | Source batch, control total, matched/unmatched transactions, variance, reviewer, approval and GL journal link. |
| `RefundOrAdjustment` | Original bill/receipt, reason, evidence, authorization, amount, reversal/credit transaction. |

#### Primary screens and workflows

1. **Revenue master registry:** search authorized accounts/objects; possible-duplicate queue; merge/link proposals and audited approval.
2. **Assessment workspace:** select object/stream/period, show tariff version and calculation breakdown, save draft, independent review, issue bill and record notice.
3. **Collector mobile/desk collection:** assigned route and stream, receipt sequence, permitted payment modes, duplicate/offline status, closeout and sync exceptions.
4. **Daily collection reconciliation:** receipt-to-cash/deposit/provider settlement, voids, missing sequence, variance reason, reviewer approval and revenue posting.
5. **Revenue performance dashboard:** targets vs actuals by stream, period and geography; arrears and reconciliation coverage; drill-through subject to access.
6. **Dispute/refund queue:** case evidence, service clock, independent decision, approved credit/refund and linked accounting reversal.

### 3.2 Budgeting, Vote Allocation & Multi-Year Planning

#### Core features and business rules

- Support rolling medium-term plans and annual budgets across administrative units, votes/departments, programs, activities, projects, funds, economic items and financing sources using the approved chart-of-accounts dimensions.
- Publish fiscal-year calendars, budget ceilings, circulars, templates and submission milestones with version, authority, effective dates and receipt acknowledgement. Each departmental submission retains its baseline and revisions.
- Distinguish forecast, submitted bid, recommended budget, approved appropriation, warrant/release, commitment, actual expenditure, cash paid and projection. Never label one stage as another.
- Model funding sources separately: central unconditional/conditional grants, local revenue, development/partner funds, carryovers or other legally permitted sources. Restrict eligible expenditure by fund/source and grant condition.
- Include recurrent/development estimates, payroll/operations/capital classifications, outputs, indicators, procurement plan references, cashflow phasing and multi-year cost implications.
- Consolidate department bids against ceilings; record rationale for deviations, adjustments, prioritization and approvals. An approved budget change is a new revision with effective date and authorized version—not an update to historical baseline.
- Support supplementary budgets, virement/reallocation proposals, in-year projections and budget-vs-actual variance thresholds. A forecast is not an appropriation; a reallocation cannot exceed delegated legal authority.
- Freeze approved budget versions. All execution checks link to the correct voted, funded, period-effective budget and approved amendments.
- Budget dashboards disclose data freshness, accounting basis, commitments included/excluded, source mapping and unallocated balances.

#### User roles and permissions

Department budget holders prepare bids and explain variances for their vote. Sub-county planners submit scoped plans where delegated. Budget Officers publish circulars/ceilings, consolidate, validate, prepare scenarios and propose allocations. CFO reviews consolidated plans and exceptions. Accounting Officer/council or other legally delegated body approves the budget and supplementary changes. Accountants provide actuals; Internal Audit reads versions and approval history without editing.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `FiscalCalendar` / `FiscalPeriod` | Fiscal year, periods, open/closed state, submission and close dates. |
| `BudgetCircular` | Approved instructions, ceilings, templates, calendar, policy version and publication event. |
| `BudgetVersion` | Fiscal year, scenario, state, predecessor, approval authority/event and immutable totals. |
| `BudgetLine` | Version, fund, vote, program/activity, economic item, location, project, financing source, period, amount and output. |
| `BudgetCeiling` | Fiscal year/version, scope, amount, issuing authority and effective dates. |
| `BudgetSubmission` | Department/LLG, prepared bid, supporting narrative, version, status and return/review history. |
| `Appropriation` | Approved budget line, authority, legal instrument, approved amount, effective period and amendment lineage. |
| `BudgetAmendment` | Supplementary/virement request, source/destination lines, reason, impact, approvals and resulting version. |
| `BudgetExecutionSnapshot` | Budget, commitments, accrued actuals, payments, encumbrances and as-of date; computed, not a mutable source transaction. |
| `PerformanceTarget` | Program/activity, output/indicator, baseline, target, period and responsible department. |

#### Primary screens and workflows

1. **Budget circular and ceilings:** configure calendar, publish approved ceilings and notify accountable budget holders.
2. **Department/LLG budget builder:** multi-year activity plans, recurrent/capital estimates, funding, outputs, procurement and cash phasing.
3. **Consolidation and scenario analysis:** validate dimensions, compare ceiling and policy scenarios, surface unfunded recurring costs.
4. **Review and approval:** return with reason, revise with version history, record committee/Accounting Officer decision and lock approved appropriation.
5. **Supplementary budget/virement:** linked source and destination, authority checks, impact preview, approvals and revised budget lineage.
6. **Execution dashboard:** approved budget vs warrant, commitments, actuals, payments, forecast and variance explanation, with as-of timestamp.

### 3.3 Commitment Control, Warranting & Expenditure Management

#### Core features and business rules

- Implement a configurable lifecycle: requisition → budget/fund check → commitment reservation → procurement/LPO or contract reference → receipt/completion → invoice → three-way match → voucher → approval → payment batch → bank/provider confirmation → ledger settlement.
- Separate budget availability, cash availability, procurement authority and payment approval. A successful budget check alone does not authorize procurement or payment.
- Reserve funds atomically when an authorized commitment is approved. Prevent concurrent requisitions from overspending the same available appropriation; release or adjust reservation only through a recorded cancellation, amendment or closure.
- Check budget dimensions, funding eligibility, period, warrant/release balance, encumbrances, prior commitments and delegated limits. Reject invalid transactions with reason; retain failed check evidence for audit where policy requires.
- LPOs/contracts reference an approved requisition and procurement record. Changes to quantity, price, beneficiary, scope or terms trigger review and reapproval; preserve prior version.
- Three-way match: approved order/contract, independent delivery/completion evidence, and valid invoice. Support configured tolerances; exceptions require reason, documentation and authorized exception approval; no silent bypass.
- Support partial deliveries, milestones, retention, advances/recovery, tax/withholding, credit notes, disputed invoices and contract variation only through configured rules and approvals.
- Detect duplicate invoice numbers and near-duplicate supplier/amount/date/reference combinations; detect split requisitions/commitments intended to avoid approval or procurement thresholds using linked transactions and time windows. Flag for human review and retain explainability.
- Workflow changes after approval invalidate dependent approvals if controlled fields change. Reapproval uses a new immutable decision event.
- Payment batch separates preparation from bank sign-off. Verify beneficiary against independently approved supplier master; lock payment amount and beneficiary after release authorization. Reconcile executed results; failed/rejected transactions return to a controlled queue.
- Never claim that a DMS voucher is paid until the payment system/bank confirms execution and reconciliation.

#### User roles and permissions

Requesters create requisitions; Budget Officers validate funding and reserve commitments; Procurement Officers manage procurement references and LPOs; independent receiving/technical officers confirm delivery; AP validates invoices/matches and prepares vouchers; delegated approvers authorize; separate Treasury signatories release payment batches; GL accountants post; independent bank reconciler confirms settlement; Internal Audit reads and tests controls.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Requisition` / `RequisitionLine` | Requester, department/vote, purpose, budget dimensions, fund, amount, supplier preference, need-by date and state. |
| `FundsCheck` | Requisition/commitment, budget/warrant/cash snapshots, ruleset version, result, timestamp and authorization reference. |
| `Commitment` | Requisition, approved amount, funding dimensions, reserved amount, remaining balance, release and amendment history. |
| `ProcurementReference` | Approved plan/tender/contract/LPO identifiers, method, award authority, procurement-system reference and status. |
| `PurchaseOrder` / `OrderLine` | Supplier, requisition/contract, quantities, prices, tax, fund, delivery milestones, approvals and versions. |
| `ReceiptOrCompletion` | Order/contract line, receiver, date, quantity/quality/completion, inspection evidence, discrepancies and sign-off. |
| `Invoice` / `InvoiceLine` | Supplier, invoice number/date, amount/tax, order lines, attachments, duplicate candidates, match state and due date. |
| `MatchResult` | Order/receipt/invoice values, tolerances/version, differences, exceptions, reviewer, override authority and decision. |
| `PaymentVoucher` | Invoice(s), payable account, fund/dimensions, retention/withholding, net amount, approvals and GL posting. |
| `PaymentBatch` / `PaymentInstruction` | Authorized voucher set, bank account, beneficiary token/reference, batch control total, signatories, execution and reconciliation status. |
| `WorkflowDecision` | Object/version, action, actor, role/delegation, timestamp, reason/evidence, protected-field hash and result. |

#### Primary screens and workflows

1. **Requisition and funds check:** create a request, choose approved activity/fund/dimensions, validate budget and delegation, reserve only after approval.
2. **Commitment register:** remaining balances, aging, amendments, cancellations and expired commitments.
3. **Procurement/LPO link:** attach authoritative procurement references and approved contract/order; show required reapproval on changed fields.
4. **Independent receiving:** record partial/complete goods or works receipt, inspection evidence and discrepancies against order lines.
5. **Invoice matching workbench:** three-way comparison, duplicate/split flags, tax/retention, exception route and approval trail.
6. **Voucher/payment control:** prepare vouchers, segregate approvals, assemble payment batch, dual release, import confirmation and settle/reopen exceptions.

### 3.4 General Ledger, Chart of Accounts & Fund Accounting

#### Core features and business rules

- Govern a versioned chart of accounts (CoA) with account code, description, type, normal balance, posting eligibility, parent, effective dates, permitted dimensions and crosswalks. Prevent posting to retired, non-postable, out-of-scope or incompatible combinations.
- Use a configurable multidimensional coding structure: fund/source, entity/department/vote, program/activity/project, economic item/account, administrative unit, location and optional donor/grant. Distinguish analytical tags from statutory accounting segments.
- Record journals as balanced debit/credit lines in functional currency, with transaction currency/exchange-rate provenance where permitted. Every posted journal balances by ledger and required balancing dimensions.
- Use controlled, idempotent subledger posting from approved source transactions. Each journal line points to source object, event, policy version and period; retries cannot duplicate a posting.
- Allow manual journals only for authorized reasons, supporting evidence, independent approval and distinct preparer/poster where material. Restrict direct postings to control accounts where subledger-managed.
- Enforce period status: open, soft-closed, closed, reopened by authorized event. Period close/reopen records checklist, approver, reason, dependencies and re-close evidence.
- Support suspense, advances, imprests, receivables, payables, revenue, cash/bank, fixed assets, accumulated depreciation, grants and fund balances with aging and clearance owner/due date. Suspense is an exception queue, never a permanent balancing account by convenience.
- Generate trial balance, ledger, fund statements, budget execution and statutory financial statements using approved report templates, accounting basis, currency, consolidation scope and as-of date.
- Correct posted transactions with balanced reversal and replacement/adjustment linked to original; prohibit deletion, backdating into closed periods, and direct mutation of posted journal lines.
- Reconcile subledgers and control accounts before close. Closing controls identify unposted source transactions, unbalanced journals, unresolved suspense, unmatched bank/cash, stale mapping and inter-fund differences.

#### User roles and permissions

CoA stewards propose codes and mappings; CFO/authorized committee approves versions. Accountants prepare journals and review subledger exceptions. Independent approvers authorize manual/material journals. Authorized posters post within role and period. Reporting officers produce approved reports. Internal Audit has read-only access to journal lineage and period-close evidence.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Ledger` | Entity, basis, functional currency, CoA version, close calendar and consolidation configuration. |
| `ChartOfAccountsVersion` / `Account` | Version, segment definitions, account code/type, parent, normal balance, posting flag and effective dates. |
| `Dimension` / `DimensionMember` | Fund, vote, program, activity, economic item, location/project, code, validity dates and allowed combinations. |
| `AccountMapping` | Source-system code/event, target account/dimensions, effective version, owner, approval and test status. |
| `Journal` / `JournalLine` | Journal source/type, date/period, currency, balanced debit/credit, dimensions, description, source reference, author and posting state. |
| `SubledgerEntry` | Revenue, AP, cash, grant, asset or payroll-deduction event linked to journal batches and control accounts. |
| `PostingBatch` | Source range/idempotency key, control total, mapping version, exceptions, journals created and reconciliation state. |
| `AccountingPeriod` | Ledger, period dates, open/close state, checklist, closing/reopening authority and timestamps. |
| `SuspenseItem` / `Advance` | Origin journal, balance, owner, reason, due date, aging, clearance transactions and overdue escalation. |
| `FinancialStatementRun` | Template/version, accounting basis, period, scope, data snapshot, generated artifact, reviewer and approval. |

#### Primary screens and workflows

1. **CoA and mapping governance:** propose, test and approve versions; run impact analysis before effective date.
2. **Journal workspace:** prepare draft, validate dimensions and balance, attach evidence, route approval, post and view immutable reversal history.
3. **Subledger/posting monitor:** source counts/totals vs journal batches, idempotent retry status and exception queue.
4. **Trial balance and fund ledger:** filter by period, fund, vote and dimensions; drill down to source evidence under authorization.
5. **Suspense/advance clearance:** owner, aging, due date, settlement evidence, escalation and reconciled balance.
6. **Period-close checklist and statements:** run validations, resolve/review exceptions, approve close and generate controlled statements.

### 3.5 Cash Management, Treasury & Bank Reconciliation

#### Core features and business rules

- Maintain bank/cash accounts by legal entity, currency, purpose, fund restrictions, signatories, provider identifiers, opening/closing dates and active status. Sensitive account numbers are masked and access-controlled.
- Present book cash, bank-confirmed balance, payments in transit, deposits in transit, restricted funds and forecast cash separately. Every balance has source and as-of time.
- Forecast receipts and disbursements from approved budgets, grants, bills, commitments, AP due dates and prior validated patterns. Forecasts are scenarios, not available cash or authority to spend.
- Plan disbursement schedules against due dates, liquidity, legal priority and fund restrictions. Require approval and trace each forecast variance.
- Prepare EFT/payment batches only from approved vouchers. Maintain control totals, batch state, signatories, provider acknowledgement, settlement/rejection, bank statement match and failed-payment resolution.
- Record petty cash/imprest float, accountable officer, authorization, advances, receipts, expenditure categories, surrender date, replenishment and clearance. New advances are blocked or flagged if overdue according to policy.
- Import bank statements using approved channel or controlled file ingestion; validate account, currency, period, file signature/hash and duplicates. Preserve original source file and import run metadata under retention policy.
- Reconcile deposits, EFTs, bank charges, interest, reversals and transfers through exact identifiers then controlled suggested matching. Unmatched lines and timing differences remain explicit, aged and assigned; no auto-write-off.
- Bank reconciliation preparer and reviewer are separate. Any adjustment journal requires authorization and links to source line and explanation. Reconciled periods cannot be silently edited.

#### User roles and permissions

Treasury prepares cash forecasts and payment batches; authorized signatories release batches; cashiers manage assigned imprests; AP resolves voucher/payee issues; independent reconciliation staff match statements and investigate differences; CFO reviews liquidity and aged exceptions; Internal Audit reviews statements, access and reconciliations read-only.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `CashAccount` | Bank/cash account, legal entity, currency, fund restrictions, masked account reference, state and authorized signatory set. |
| `BankStatementImport` / `StatementLine` | Source file/hash, account, period, provider, transaction references, debit/credit, value date, import state and duplicate key. |
| `CashPositionSnapshot` | Account/fund, book and bank balances, in-transit items, source and as-of timestamp. |
| `CashForecast` / `ForecastLine` | Scenario, period, expected receipts/disbursements, source assumptions, confidence and approval state. |
| `DisbursementSchedule` | Approved vouchers, due date, priority, fund, planned date, liquidity approval and execution link. |
| `PaymentBatch` | Voucher set, account, control totals, approvers/signatories, provider state and settlement records. |
| `BankMatch` / `Reconciliation` | Statement line, book transaction, matching method/confidence, preparer, reviewer, adjustment link and status. |
| `Imprest` / `ImprestTransaction` | Float holder, authorization, advances, eligible expenses, evidence, surrender, balance and clearance state. |
| `CashTransfer` | Source/destination account, amount, purpose, approvals, in-transit and confirmed state. |

#### Primary screens and workflows

1. **Treasury cash position:** balances by account/currency/fund, restrictions, in-transit amounts, source timestamps and forecast scenarios.
2. **Cash forecast and disbursement planner:** expected grants/revenue, AP maturities, approved priorities and funding gaps.
3. **Payment batch control:** voucher selection, beneficiary validation, control totals, preparer/approver/signatory split and execution results.
4. **Statement import and reconciliation:** duplicate screening, suggested matches, unmatched queue, controlled adjustments and independent sign-off.
5. **Imprest register and surrender:** issue authorization, expenses/receipts, outstanding advance aging, review and replenishment.
6. **Bank-account administration:** approved account changes, signatories, restrictions, access review and closure checklist.

### 3.6 Accounts Payable, Payroll Deductions & Fixed Asset Accounting

#### Core features and business rules

- Maintain supplier/contractor master with legal identifier where permitted, tax status, validated payment instructions/token, contact, category, sanctions/debarment checks where required, onboarding evidence and active/blocked status.
- Supplier creation and payment-detail changes follow independent verification, approval and notification controls. A supplier's bank change triggers risk review and cannot alter already-approved payment instructions.
- AP ledger tracks invoice, credit note, advance, retention, withholding, due date, dispute, settlement and aging by supplier, fund, vote, contract and currency. Invoice is not payable until validation, matching, approvals and tax controls pass.
- Configure tax/withholding and retention rules by legal basis and effective date. Store gross liability, withholding payable, retention payable and net payable separately; rule outputs are reviewable and mapped to official codes.
- Payroll is not recreated by the DMS. Reconcile authorized payroll/deduction/allowance control totals against approved payroll outputs and ledger postings, using minimum data and restricted employee identifiers. Exceptions are routed to HR/payroll authority; no direct payroll edits or unofficial deductions.
- Register capital assets from approved acquisition/transfer and capitalization event. Maintain asset ID, class, custodian, location, source invoice/project, acquisition cost, in-service date, useful life, depreciation method, impairment, funding source, physical verification and disposal approvals.
- Depreciation is calculated using approved accounting policy and effective version; posted depreciation journals are reproducible and reversible only through controlled accounting action.
- Reconcile fixed asset subledger to GL controls, procurement/receiving and physical counts. Asset transfer, impairment and disposal require approvals, valuation/evidence and linked journal; preserve asset history.
- Prevent duplicate invoices/payments using supplier identity, invoice number, amount, date, contract and reference screening. Flags require investigation and documented resolution.

#### User roles and permissions

Supplier onboarding clerk proposes suppliers; independent verifier confirms details; designated approver activates or changes payment instructions. AP accountants register and process invoices but cannot release payment. Payroll liaison submits approved reconciliation extracts; HR/payroll owner resolves staff exceptions. Asset custodians record custody and counts; asset accountants capitalize/reconcile; disposal authority approves disposal. Treasury releases approved payments; Internal Audit reviews read-only.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Supplier` | Internal ID, legal identity reference, tax status, classification, verification state, block flag and evidence references. |
| `SupplierPaymentProfile` | Tokenized/masked bank/provider details, currency, verification, approver, effective dates and change history. |
| `APInvoice` / `APInvoiceLine` | Supplier, unique invoice data, order/receipt, gross/tax/retention/net amounts, fund/dimensions, due date and match state. |
| `APAdjustment` | Credit/debit note, withholding/retention, dispute, advance recovery, reason and source references. |
| `APSettlement` | Voucher/payment reference, amount, date, channel, settlement confirmation and residual balance. |
| `PayrollReconciliation` | Payroll period/source batch, control totals, deductions/allowances, GL account mapping, variance and resolution owner. |
| `FixedAsset` | Stable ID, class, description, custodian, location, acquisition/capitalization, in-service date, value, funding and status. |
| `AssetEvent` | Acquisition, transfer, depreciation, impairment, verification, loss or disposal; actor, approval and journal link. |
| `DepreciationRun` | Policy version, period, asset population, calculated amounts, review, posting batch and exceptions. |
| `AssetVerification` | Asset, count date, counter, location/condition, evidence, discrepancy and resolution. |

#### Primary screens and workflows

1. **Supplier onboarding/change queue:** duplicate search, evidence, independent bank-detail confirmation, approval and change notifications.
2. **AP invoice and aging workbench:** intake, duplicate screening, three-way match, withholding/retention, dispute and aging.
3. **Payroll/allowance reconciliation:** restricted aggregate import, expected vs actual control totals, exception routing and journal link.
4. **Fixed asset register:** acquisition, capitalization, custodian/location, service state, linked invoice/project and history.
5. **Depreciation and asset reconciliation:** policy-based run preview, review, posting, physical count and GL tie-out.
6. **Asset transfer/disposal:** proposal, independent verification/valuation, delegated approval, accounting event and audit trail.

### 3.7 Grants, Donor Funds & Sub-County / Lower Local Government Transfers

#### Core features and business rules

- Maintain a grant/partner register with legal instrument/agreement, source, purpose, eligible recipient, fund code, restriction, match requirement, reporting/accountability conditions, period and approving authority.
- Track central transfer and partner-fund lifecycle: approved allocation → release notice → bank receipt → appropriation/warrant where required → recipient allocation → authorization → transfer/payment → recipient acknowledgement → expenditure/accountability → reconciliation and closure.
- Keep allocation, expected transfer, confirmed receipt, authorized release, disbursement, expenditure reported, eligible expenditure verified, refund/recovery and unspent balance distinct.
- Allocate funds to sub-county/lower local government, facility, school, project or other eligible entity under documented formula and approval. The recipient scope and budget are checked before release.
- Apply grant restrictions at commitment and journal posting. Block or route ineligible account/fund combinations; restricted funds cannot be treated as unrestricted cash.
- Track tranche conditions, counterpart funding, procurement/implementation milestones, accountability due dates, evidence requirements, returns and escalation. Late accountability generates alerts; only authorized officers may waive or revise deadlines with reason.
- Match central transfer schedules and bank receipts; identify short/late/misapplied releases, duplication, unspent balance and inter-entity differences. Corrections retain the original transfer and a linked reversal/adjustment.
- Partner footprints and outputs may be mapped across sub-counties to avoid duplication, but partner confidential information and grant agreements remain scope-restricted.
- Closure requires final reconciliation, recipient acknowledgement, verified accountability, resolution of outstanding advances, and approved treatment of unspent balances.

#### User roles and permissions

Grant officers create grant records and recipient plans; Budget Officers verify appropriations and restrictions; technical/sector officers verify activity/output evidence; lower-local-government officers acknowledge funds and submit accountabilities; accountants reconcile receipts and expenditure; CFO/Accounting Officer approve transfers/waivers within delegation; Internal Audit reviews completeness and compliance.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `GrantAgreement` | Funder/source, legal reference, purpose, dates, currency, restrictions, conditions, reporting deadlines and documents. |
| `GrantCondition` | Agreement, condition type, threshold, evidence, due date, test method and completion status. |
| `GrantAllocation` | Grant, fiscal year, recipient/geography, vote/program/fund, allocation formula/version and approvals. |
| `TransferNotice` | Grant/source authority, expected amount/date, tranche, recipient and official notice reference. |
| `GrantReceipt` | Bank statement/receipt link, date, amount/currency, fund mapping, reconciliation status and journal. |
| `ReleaseOrTransfer` | Allocation, recipient, amount, conditions, approval, payment reference, acknowledgement and status. |
| `RecipientAccountability` | Recipient, reporting period, receipts, eligible/ineligible expenditure, outputs, evidence, reviewer and decision. |
| `UnspentBalance` | Grant/recipient/period, calculated amount, restriction, carry-forward/refund decision and approval. |
| `PartnerIntervention` | Organization, agreement, locations, activity, target group, reporting, footprint and confidentiality classification. |
| `GrantReconciliation` | Expected vs received vs transferred vs reported/verified/spent, variance, owner and resolution history. |

#### Primary screens and workflows

1. **Grant agreement and conditions register:** capture approved terms, recipients, restricted codes, reporting deadlines and responsible owners.
2. **Transfer and receipt tracker:** notice-to-bank matching, short/late release exceptions and GL reconciliation.
3. **Allocation and release planner:** apply approved formula, validate recipient eligibility, budget, conditions and approval limits.
4. **Recipient accountability portal:** acknowledge transfers, submit permitted reports and evidence, report unspent funds, and respond to returns.
5. **Grant reconciliation dashboard:** expected, received, released, spent, verified and unspent balances by fund, recipient and period.
6. **Closure and recovery workflow:** resolve conditions and advances, approve carry-forward/refund/recovery, archive final statement.

### 3.8 Internal Audit Controls, Compliance, Dashboards & Interoperability

#### Core features and business rules

- Centralize role assignments, scoped delegations, approval limits, SoD conflicts, temporary access, privileged actions, periodic access certification and termination/revocation. Conflicting roles require explicit documented exception, compensating control, expiry and independent review.
- Write append-only audit events for authentication/authorization-sensitive operations, reads/exports of classified data, master-data changes, transaction state changes, approvals/rejections, posting/reversal, imports, integration events and configuration changes.
- Audit event fields include actor/service identity, role/delegation, action, object/version, time, source/device/session where permitted, reason, before/after hashes or approved change summary, correlation ID and outcome. Protect audit storage from ordinary business-user modification; restrict read/export access.
- Maintain evidence/document controls: classification, source, hash, version, retention, legal hold, malware scanning, access history, linked transaction and redaction. Avoid storing secrets or unnecessary personal data in attachments.
- Exception analytics flag potential duplicate receipts/invoices/payments, split transactions, unusual void/refund patterns, threshold avoidance, repeated overrides, budget/fund overruns, aging advances, unmatched bank lines, late grant accountability, user access conflicts and anomalous vendor changes.
- Explain each flag with rule/version, data inputs, related records and threshold; route to accountable reviewer. A flag is not an allegation or automatic finding. Record disposition, evidence, reason and any escalation.
- Provide role-filtered dashboards: revenue target/actual and reconciliation; budget/warrant/commitment/actual/payment; cash and arrears; AP aging; grant balances; audit findings; financial statement status; and data/integration quality. Show as-of date, source system, accounting basis, currency, scope and refresh status.
- Integrate only through approved, documented interfaces with national treasury/IFMIS, banks/payment providers, procurement, payroll, tax/revenue services, and DMS Health/Education/Works/other departments. Department systems may supply approved requisition/project references but cannot post accounting entries without validated mapping and authorization.
- Use authenticated, encrypted API/file channels; least-privilege service accounts; schema versioning; idempotency keys; correlation IDs; signed or integrity-checked files where supported; retries with backoff; dead-letter/manual review queues; reconciliation totals; and explicit acknowledgement.
- External endpoints must not call internal posting functions directly. Map and validate inbound values, duplicate-suppress, stage for review when required, and reconcile outbound results. No credentials in source code or client-side bundles.
- Support audit extracts and public financial reporting only through approved templates, masking, access review, purpose statement and export logging.

#### User roles and permissions

Internal Audit and Compliance are read-only to finance source records and have controlled access to evidence/logs; they can create findings and recommendations but cannot modify transactions or close their own findings without independent approval. CFO/Accounting Officer approve governance responses. Data Protection/Records officers review privacy, disclosure and retention. Security administrators manage identities but not finance business approvals. Integration operators monitor pipelines but cannot alter accounting results or suppress exceptions.

#### Key data entities and relationships

| Entity | Important fields and relationships |
|---|---|
| `Role` / `Permission` | Named capabilities, resource/action, constraints and policy version. |
| `RoleAssignment` | User, role, organization/scope, effective dates, approver, source and periodic review state. |
| `Delegation` | Approver, action, fund/vote/geography, amount/currency limit, effective interval, absence/revocation chain. |
| `SoDConflict` | Conflicting permission pair, assigned users, severity, compensating control, owner and expiry. |
| `AuditEvent` | Append-only actor/action/object/version/time/outcome/correlation and protected change evidence. |
| `ControlException` | Rule/version, related objects, severity, explainable inputs, owner, disposition and escalation. |
| `AuditFinding` / `ManagementResponse` | Finding, criteria/evidence/risk, owner, due date, response, action plan, verification and closure approval. |
| `IntegrationEndpoint` / `IntegrationRun` | System, contract/version, scope, auth reference, run/correlation ID, counts/totals, status and error queue. |
| `ImportBatch` / `ExportBatch` | Source/target, checksum, schema, period, row/control totals, mapping, approvals and acknowledgements. |
| `DocumentEvidence` | Object link, document type, hash, classification, retention, access log and legal-hold state. |
| `DataQualityIssue` | Dataset/object, rule, severity, source, assigned resolver, disposition and correction lineage. |

#### Primary screens and workflows

1. **Access and delegation administration:** request, approve, scope, set limits/dates, review conflicts, recertify and revoke.
2. **Control dashboard:** open exceptions by type/age/owner, workflow bottlenecks, overdue accountabilities and control coverage.
3. **Audit workspace:** read-only evidence navigation, sampled transaction tracing, finding issuance, management response and independent closure.
4. **Financial dashboards and reporting:** role-filtered balances, budget execution, cash, AP, revenue and grants with drilldown and documented definitions.
5. **Integration operations console:** endpoint health, schema/version, inbound/outbound totals, retries, duplicates, failed records and reconciliation status.
6. **Export and disclosure workflow:** approved purpose, dataset minimization, masking, reviewer, generated artifact, recipients and access expiry.

## 4. System-wide ERD / data-model overview

### 4.1 Domain relationship sketch

```text
Organization ──< AdministrativeUnit
      │                    │
      ├──< Vote             ├──< RevenueAccount ──< ChargeableObject
      ├──< User/Role        │                         └──< Assessment ──< Bill ──< Receipt
      └──< BudgetSubmission │                                                    │
                             └──< BudgetLine ──< Appropriation ──< Commitment    └──< PaymentTransaction
                                      │                 │              │                    │
                                      │                 └──< Warrant   └──< Requisition     └──< RevenueReconciliation
                                      │                                  └──< PurchaseOrder
                                      │                                         ├──< ReceiptOrCompletion
                                      │                                         └──< APInvoice ──< PaymentVoucher
                                      │                                                                  │
GrantAgreement ──< GrantAllocation ──< GrantReceipt/Release ──< RecipientAccountability    PaymentBatch
                                                                                                  │
CashAccount ──< BankStatementLine ──< BankMatch/Reconciliation ────────────────────────────────┘
                                                                                                  │
SubledgerEvent ──< PostingBatch ──< Journal ──< JournalLine ── Account + dimensions ──< StatementRun
                                                                                                  │
Supplier ──< SupplierPaymentProfile ──< APInvoice                                  FixedAsset ──< AssetEvent
                                                                                                  │
All controlled objects ──< WorkflowDecision / AuditEvent / DocumentEvidence / ControlException
```

### 4.2 Logical data and integrity requirements

- **Core reference data:** `Organization`, `AdministrativeUnit`, `FiscalCalendar`, `FiscalPeriod`, `Fund`, `Vote`, `Program`, `Activity`, `EconomicItem`, `Project`, `Currency`, `RevenueStream`, `Supplier`, `CashAccount`, `Account`, `DimensionMember`, `GrantAgreement`, and approved policy versions.
- **Transaction state model:** every financial object has stable ID, legal/business reference, owner, scope, period, status, version, created/updated provenance and immutable event history. Separate draft/workflow state from posted accounting state.
- **Approvals:** `WorkflowDecision` references object ID and version/hash. Approval binds to the protected amount, supplier/beneficiary, dimensions, period and supporting document hashes. A controlled-field change invalidates prior decisions.
- **Ledger lineage:** source business event → subledger → posting batch → journal header/lines → account/dimensions → trial balance/statement run. Enforce referential integrity and idempotent posting at each boundary.
- **Amounts:** store decimal/fixed precision, never binary floating point. Store currency and scale; retain original transaction amount and approved exchange rate/source when multi-currency is authorized. Apply configured rounding consistently and disclose it.
- **Dates:** distinguish transaction date, document date, accounting date, value date, due date, approval date, posting timestamp and effective date. Closed-period rules govern accounting date.
- **Soft deletion is not erasure:** posted, receipted, approved, paid, bank-reconciled, audited and statutory records cannot be deleted. Correct via linked reversals, replacements, credits or amendments; lawful personal-data erasure is handled through a governed process that preserves required financial evidence.
- **Access and tenancy:** enforce every read/write/export against user scope and record classification. Consider row-level partitioning by district/legal entity if the DMS serves multiple entities.
- **Evidence:** store files in a controlled document service/object store with metadata, content hash, malware checks, encryption, retention and access audit; do not treat attachment presence as proof of approval or delivery.
- **Reporting:** reports are reproducible against a named ledger, CoA/policy version, accounting basis, period, scope and extraction time. Derived balances are materialized only with source lineage and refresh status.

### 4.3 Suggested canonical event envelope

```json
{
  "event_id": "immutable-id",
  "event_type": "transaction.approved",
  "schema_version": 1,
  "aggregate_type": "payment_voucher",
  "aggregate_id": "stable-id",
  "aggregate_version": 3,
  "occurred_at": "UTC timestamp",
  "effective_date": "YYYY-MM-DD",
  "actor": { "id": "user-or-service-id", "role": "authorized-role" },
  "correlation_id": "workflow-or-integration-id",
  "source": { "system": "dms", "channel": "web|mobile|api|batch" },
  "payload_reference": "controlled-record-reference"
}
```

The event envelope is illustrative. Actual schemas, identifiers, time handling and signed integration requirements must be approved during detailed design. Do not put banking credentials, secrets, full identity documents, or unnecessary personal data in event payloads.

## 5. SoD, double-entry integrity, and offline-sync strategy

### 5.1 Segregation of duties and approval integrity

1. Derive controls from a district-approved authority matrix covering transaction type, amount, funding source, department, location, and exceptional conditions.
2. Enforce role/scope/limit server-side at initiation, every approval, posting, payment release, export, and master-data change. Re-evaluate current status and delegation at action time.
3. Separate initiation, technical receipt, invoice validation, approval, ledger posting, payment release, and reconciliation. Where staffing makes full separation impractical, document a compensating independent review, limit, frequency and expiry; do not silently waive SoD.
4. Prohibit self-approval for own request, invoice, journal, bank reconciliation, refund, supplier bank change or audit finding disposition as applicable. Prevent users from approving on behalf of another identity through shared credentials.
5. Bind decisions to transaction version and material fields. If any protected field changes, invalidate affected approvals, funds checks, matches and payment preparation; re-run controls.
6. Require dual authorization for configured high-risk payment release and protected master-data changes. Re-authenticate for privileged actions and log failed/denied attempts.
7. Review access periodically and immediately on transfer, termination, leave, role change or suspected compromise. Time-box emergency access and review its activity after use.
8. Keep internal audit read-only; separate management action ownership from audit verification and closure.

### 5.2 Double-entry and financial close controls

- Draft transactions do not affect ledger balances. Posting is an atomic transaction: all journal lines, source linkage, period, dimensions, currency and control totals commit together or none do.
- Validate debit equals credit per journal and per required balancing dimension/entity/fund as configured. Validate valid account/dimension combinations, open period, source eligibility, functional currency, precision, and sign/normal-balance rules.
- Use double-entry journals for revenue recognition/collection, commitments/accruals where policy requires, AP liabilities, cash settlement, grant receipts, transfer, asset capitalization and depreciation; actual accounting entries are configured by approved policy.
- Posting is idempotent using an immutable source-event key and posting-rule version. A retry returns the prior posting result or a controlled exception; it cannot create duplicate journals.
- Subledger-to-GL and bank-to-book control totals must reconcile before close. Maintain explicit clearing accounts for in-transit and settlement differences, with owners and aging.
- Restrict backdating. Reopening a closed period requires reason, approval, impact analysis, notification and a new close checklist. Financial statements are versioned and reissued when material corrections require it.
- Daily and period controls include batch totals, journal balance, duplicate detection, negative/over-limit balance review, stale suspense/advance, aged AP, unallocated receipts, unmatched bank statements, grant reconciliation, and approvals lacking source evidence.
- Preserve trial balance snapshots, report generation parameters, statement hash, review sign-off and approved distribution list.

### 5.3 Offline-capable revenue collection and synchronization

Offline operation is limited to approved field-capture use cases. It is not a license to bypass fiscal controls or issue unofficial receipts.

1. **Enrollment and assignment:** a managed, authenticated device receives only the minimum assigned revenue streams, locations, tariff versions, route/reference data and offline limits for a defined validity period.
2. **Local capture:** queue immutable, uniquely identified events (assessment acknowledgement, permitted collection, receipt request, deposit/closeout) in encrypted device storage. Store actor/device, local time, server time on sync, policy version, monotonic sequence and idempotency key. Do not cache unrelated taxpayer records.
3. **Receipt strategy:** preferred design obtains a server-reserved, tamper-evident receipt range before going offline, bound to collector/device/stream/expiry; alternatively issue a clearly marked pending receipt only if legally permitted. Offline collection must have limits, expiry, custody controls and sequence accounting. Do not reuse, silently renumber or delete a receipt.
4. **No offline approval/posting:** offline events remain `captured_pending_sync` until server validation, duplicate checks, authority/period/tariff checks and receipt-sequence reconciliation succeed. They cannot post to the ledger or appear as bank-settled cash while unacknowledged.
5. **Idempotent sync:** server upserts by event/idempotency key, checks signature/device status, schema, sequence, amount bounds, assignment, policy version and duplicate reference. Replays produce the same result, not a second receipt or posting.
6. **Conflict resolution:** append-only receipt/payment events are never resolved by last-write-wins. Duplicate sequence, changed tariff, revoked assignment, device loss, late sync or conflicting bill balance enters an exception queue for supervisor review. Preserve both source claims and resolution decision.
7. **Cash accountability:** compare offline receipts to declared cash and verified bank deposit/provider settlement. Lock collector closeout at sync; require independent supervisor review of sequence gaps, voids, cash variance and late uploads.
8. **Device controls:** encryption at rest/in transit, managed OS, user/device binding, short-lived credentials, remote revocation, secure clock handling, local data expiry and incident procedure. A device compromise or key loss triggers suspension and exception reconciliation.
9. **Sync observability:** show queued, uploading, accepted, rejected, duplicate, pending review and reconciled states with last sync, retry count, error and responsible person. Do not display "paid/reconciled" based only on a local event.
10. **Testing:** test loss/replay, clock drift, partial uploads, duplicate provider callbacks, low battery/app interruption, revocation while offline, receipt exhaustion, cross-device duplication, policy expiry and restored backups before pilot.

### 5.4 Data quality and financial anomaly management

- Hard controls block structurally invalid data (unbalanced journal, invalid code, prohibited fund/account pairing, negative quantity where invalid, duplicate idempotency key).
- Soft controls flag plausible-but-unusual values (revenue surge/drop, sequential receipt gaps, repeated voids, unusual supplier changes, invoice similarity, split requisitions, duplicate payment candidates, aged advances, budget variance, release/accountability mismatch).
- Every rule has owner, version, threshold, effective date, severity, explanation, false-positive review and escalation. Rules must be calibrated using approved baselines and avoid demographic or geographic bias.
- Anomaly resolution is attributable and never deletes the original signal. Possible outcomes: confirmed error and reversal, legitimate exception with approval, duplicate, under investigation or false positive with rationale.
- Reconciliation uses source totals and counts (bank, provider, payroll, procurement/IFMIS, department data) and retains import hash, schema version, mapping version, acknowledgements and differences.

## 6. Interoperability and integration contract

### 6.1 Candidate interfaces

| External domain | Candidate exchange | Control boundary |
|---|---|---|
| National treasury / IFMIS | Approved budget, warrant, journal/voucher references, payment status and trial-balance/report extracts | Confirm authoritative ownership, permitted write-back and official account mappings. No parallel posting without authority. |
| Banks / EFT | Statement import, account validation, payment batch submission/status where approved | Bank confirms execution; DMS retains batch totals, acknowledgements, settlement reference and independent reconciliation. |
| Mobile-money/payment gateway | Payment initiation/reference, callback, settlement, fees, reversal and reconciliation file | Use contracted merchant identities and verified signatures; distinguish pending from confirmed and settled states. |
| Procurement system | Procurement plan, solicitation/award/contract/LPO references, supplier and order status | Procurement remains authoritative for tender/award unless formally changed; reconcile line and contract versions. |
| Payroll / HR system | Approved payroll and deduction totals, allowance/reconciliation references | Payroll remains authoritative; minimize personal data and avoid DMS-originated payroll edits. |
| Tax/revenue authority | Authorized taxpayer/tariff validation, remittance or statutory tax references | Exchange only under legal basis and agreement; avoid unauthorized identity lookup or tax assessment. |
| Health / Education / Works DMS modules | Approved project, requisition, grant, asset and budget references | Department record is not a financial commitment; Finance validates funding, authority, receipt and accounting treatment. |
| Records/document service | Controlled evidence metadata, content hash, access/retention labels | Document service does not grant financial approval by attachment alone. |

### 6.2 Interface requirements

- Maintain a contract registry with owner, endpoint, data classification, legal basis, schema/version, authentication method, scope, rate limits, retention and support contact.
- Prefer documented APIs or signed batch exchange with least-privilege service identities. Use transport encryption, credential vaults, rotation, environment separation and key-revocation procedures.
- Each message/batch includes unique ID, correlation ID, schema version, source/target, event time, effective date, period, control totals and idempotency key where applicable.
- Validate schema, code lists, currency, date, amount, scope and reference integrity. Quarantine invalid/unknown codes; never coerce unrecognized financial dimensions silently.
- Make retries safe and bounded. Use durable queue/dead-letter handling, operator-visible errors, replay controls and no duplicate side effects.
- Reconcile input/output counts, sums by currency/account/fund/period, acknowledgements and rejected items. Record both transport success and business acceptance; they are different.
- Maintain sandbox certification, mapping tests, version deprecation policy, operational monitoring, recovery objectives and incident notification for each integration.

## 7. Non-functional and operational requirements

| Area | Production requirement |
|---|---|
| Availability and recovery | Set service-level objectives, RTO/RPO, backup frequency, tested restoration, continuity procedures and financial close contingency with accountable owners. |
| Performance | Define peak transaction/import volumes and response times by workflow; preserve correct locking and idempotency under concurrent budget checks and posting. |
| Security | Enforce encryption in transit/at rest, secure secrets, MFA/strong authentication for privileged actions, device controls, vulnerability management, monitoring and incident response. |
| Privacy | Classify identity, tax, supplier bank, payroll and audit data; minimize, mask, restrict export, log access and apply retention/legal hold. Complete privacy and threat assessments before sensitive integrations. |
| Integrity | Use database transactions, referential constraints, decimal amounts, immutable financial event history, checksums/control totals and recoverable backups. |
| Auditability | Financial approvals, posted data, bank reconciliation and audit evidence are tamper-evident, attributable, searchable and exportable to authorized auditors. |
| Accessibility | Meet applicable accessibility standards, keyboard navigation, readable tables, screen-reader labels, usable low-bandwidth/mobile forms and clear error messages. |
| Usability | Use task-specific queues, status definitions, validation help, visible pending sync and reconciliation states; minimize duplicate entry and avoid ambiguous financial labels. |
| Observability | Monitor workflow aging, failed imports, queue depth, duplicate suppression, unbalanced/blocked journals, integration health, access failures and data freshness. |
| Records management | Configure statutory schedules, retention hold, secure archival, redaction/disclosure, document retrieval and approved destruction workflow. |
| Configuration governance | Changes to CoA, rates, thresholds, mappings, approvals and forms are versioned, tested, approved and effective-dated; prohibit direct production edits without change control. |
| Support and training | Define role-specific training, support desk, escalation, reconciler/approver handover, operational runbooks and annual control certification. |

## 8. Phased implementation roadmap

| Phase | Scope and deliverables | Exit criteria / controls |
|---|---|---|
| 0. Governance and discovery | Confirm jurisdiction, system-of-record boundaries, policies, CoA, fiscal calendar, revenue authority, grant catalogue, approval matrix, privacy classification and integration agreements. Map current workflows and reconcile opening balances. | CFO/Accounting Officer and legal/finance authorities approve requirements; data owners named; no unresolved ambiguity on legal authority, posting, payment or receipt issuance. |
| 1. Foundation and controls | Identity and scoped RBAC; organization/geography; fiscal calendar; role/delegation/SoD matrix; CoA and dimensions; audit/evidence; document controls; configuration approval workflow. | SoD tests pass; access certification and immutable audit events verified; CoA and rules are versioned; backup/restore and close procedures tested. |
| 2. Budget and revenue MVP | Department/LLG budget submissions, ceilings, approved appropriation versions, targets and variance views; revenue stream/tariff registers, assessment/bill workflow and controlled manual collection reconciliation (no live gateway initially). | Budget stages distinguish appropriation/warrant/commitment/actual; collector receipt accountability reconciles; approved rules and receipt process tested with pilot units. |
| 3. Commitment, AP and GL pilot | Requisition/funds check, commitment reservation, procurement reference, receipt, invoice three-way match, voucher, controlled manual payment status; CoA posting engine, journals, trial balance and subledger reconciliation. | Concurrent funds checks prevent overcommitment; balanced/idempotent posting and reversal tests pass; sampled end-to-end transactions trace source-to-ledger; approvals and period controls signed off. |
| 4. Treasury, grants and fixed assets | Cash positions/forecasts, bank statement import and reconciliation, payment-batch tracking, imprests, grant lifecycle/accountability, supplier controls, AP aging, payroll reconciliation, asset register/depreciation. | Independent bank reconciliation and payment signatory controls pass; restricted-fund tests pass; payroll remains source of truth; asset subledger ties to GL. |
| 5. Integrations and controlled field pilot | Sandbox/production-approved IFMIS, bank/mobile-money, procurement, payroll and departmental interfaces; offline collection pilot only after legal approval, device controls and reconciliation procedures. | Formal interface certification; duplicate/replay and outage tests pass; control totals reconcile; integration monitoring and incident support operate; offline reconciliation is accepted by CFO/Internal Audit. |
| 6. District rollout and optimization | Staged department/sub-county rollout, historic data migration, opening balances, training, performance monitoring, audit analytics, public reporting and continuous improvement. | Migration totals reconcile and are approved; parallel run and cutover sign-off complete; support coverage and disaster recovery proven; outstanding control exceptions have owners and deadlines. |

### 8.1 MVP boundary

The minimum viable production release should deliver governed identity/access and audit, approved budget versions, a limited set of authorized revenue streams, commitments with server-side availability checks, AP matching, a balanced GL posting core, controlled payment-status tracking, and bank/revenue reconciliation. Do not include live payment execution, offline legal receipting, payroll editing, unrestricted public disclosure, or autonomous anomaly-based blocking until their legal, operational, security and reconciliation controls are approved and demonstrated.

## 9. Acceptance criteria for engineering and control owners

1. Every posted journal is balanced, period-valid, dimension-valid and traceable to a source event; duplicate retries cannot post twice.
2. A requisition cannot reserve beyond available approved appropriation/warrant/fund limits under concurrent requests, and every exception is visible.
3. A voucher cannot reach payment release without required approvals, valid supplier/payment profile, configured three-way match or approved exception, tax/retention checks and control total.
4. No actor can perform prohibited self-approval or incompatible roles without a documented, time-bound, independently approved compensating control.
5. Posted journals, issued receipts, executed payments, approved budgets and completed reconciliations cannot be silently edited or deleted; corrections retain linked lineage.
6. Revenue collection status distinguishes captured, submitted, accepted, deposited, provider-confirmed, reconciled and posted states.
7. Bank reconciliation supports source control totals, duplicate imports, unmatched lines, independent review and authorized adjustment journals.
8. Restricted grants cannot be committed or posted to prohibited uses; eligibility failures include rule and source data.
9. Role-scope tests prove that users cannot access other votes, funds, accounts, suppliers, locations, payroll records or audit evidence outside their authorization.
10. Integration tests cover schema drift, unknown codes, duplicate callbacks, timeouts, retries, partial failure, replay and end-to-end financial reconciliation.
11. Reports identify ledger, accounting basis, CoA version, period, currency, filters, as-of time and extraction lineage.
12. Field/offline collection tests demonstrate receipt accountability, idempotent synchronization, revocation handling, conflict review and independent cash/bank reconciliation.
