import { auth, db } from '../../../firebase-config.js';
import './branding.js';
import './navigation.js';
import { createStaffProfileEditor } from './staff-profile.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    query,
    serverTimestamp,
    where,
    writeBatch
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const moduleDefinitions = {
    revenue: {
        key: 'local_revenue',
        title: 'Revenue Assessment & Collection',
        singular: 'revenue record',
        columns: ['revenue_stream', 'administrative_unit', 'period', 'target_amount', 'assessed_amount', 'collected_amount', 'reconciliation_status'],
        fields: [
            { key: 'revenue_stream', label: 'Authorized revenue stream', required: true },
            { key: 'administrative_unit', label: 'Parish / sub-county / market', required: true },
            { key: 'period', label: 'Reporting period', required: true },
            { key: 'target_amount', label: 'Approved target', type: 'number', min: 0, step: '0.01' },
            { key: 'assessed_amount', label: 'Assessed / billed amount', type: 'number', min: 0, step: '0.01' },
            { key: 'collected_amount', label: 'Reported collected amount', type: 'number', min: 0, step: '0.01' },
            { key: 'collector_return_ref', label: 'Collector return reference' },
            { key: 'reconciliation_status', label: 'Reconciliation status', type: 'select', required: true, options: ['Not reconciled', 'Under review', 'Reconciled', 'Exception'] },
            { key: 'variance_reason', label: 'Variance / follow-up note', multiline: true }
        ]
    },
    budget: {
        key: 'budget_planning',
        title: 'Budgeting & Vote Allocation',
        singular: 'budget record',
        columns: ['fiscal_year', 'department_or_vote', 'funding_source', 'program_or_activity', 'requested_amount', 'approved_amount', 'actual_amount', 'status'],
        fields: [
            { key: 'fiscal_year', label: 'Fiscal year', required: true },
            { key: 'department_or_vote', label: 'Department / vote', required: true },
            { key: 'funding_source', label: 'Funding source', type: 'select', required: true, options: ['Unconditional grant', 'Conditional grant', 'Locally raised revenue', 'Development / partner fund', 'Other approved source'] },
            { key: 'program_or_activity', label: 'Program / activity / project', required: true },
            { key: 'budget_stage', label: 'Budget stage', type: 'select', required: true, options: ['Planning estimate', 'Submitted bid', 'Recommended', 'Approved appropriation', 'Supplementary request', 'Virement request'] },
            { key: 'requested_amount', label: 'Requested amount', type: 'number', min: 0, step: '0.01' },
            { key: 'approved_amount', label: 'Approved amount (enter only from authorized source)', type: 'number', min: 0, step: '0.01' },
            { key: 'actual_amount', label: 'Actual expenditure to date (reconciled source)', type: 'number', min: 0, step: '0.01' },
            { key: 'variance_explanation', label: 'Variance / planning explanation', multiline: true },
            { key: 'status', label: 'Record status', type: 'select', required: true, options: ['Draft', 'Submitted', 'Under review', 'Returned', 'Recorded as approved', 'Closed'] }
        ]
    },
    commitments: {
        key: 'commitment_control',
        title: 'Commitments & Expenditure',
        singular: 'commitment workflow record',
        columns: ['requisition_reference', 'department_or_vote', 'activity', 'supplier_reference', 'requested_amount', 'funds_check_status', 'match_status', 'workflow_status'],
        fields: [
            { key: 'requisition_reference', label: 'Requisition reference', required: true },
            { key: 'department_or_vote', label: 'Department / vote', required: true },
            { key: 'activity', label: 'Activity / procurement purpose', required: true },
            { key: 'supplier_reference', label: 'Supplier reference (no banking details)' },
            { key: 'order_or_contract_reference', label: 'LPO / contract reference' },
            { key: 'requested_amount', label: 'Requisition amount', type: 'number', min: 0, step: '0.01', required: true },
            { key: 'funds_check_status', label: 'Funds check status', type: 'select', required: true, options: ['Not checked', 'Passed in source system', 'Failed', 'Pending verification'] },
            { key: 'delivery_note_reference', label: 'Delivery / completion note reference' },
            { key: 'invoice_reference', label: 'Invoice reference' },
            { key: 'match_status', label: 'Three-way match status', type: 'select', required: true, options: ['Not started', 'Matched in source system', 'Exception', 'Not applicable'] },
            { key: 'workflow_status', label: 'Workflow status', type: 'select', required: true, options: ['Draft', 'Submitted', 'Under review', 'Approved in source system', 'Returned', 'Cancelled', 'Paid in source system'] },
            { key: 'exception_note', label: 'Exception / follow-up note', multiline: true }
        ]
    },
    ledger: {
        key: 'ledger_controls',
        title: 'General Ledger & Fund Accounting',
        singular: 'ledger control record',
        columns: ['fiscal_period', 'fund_or_vote', 'account_reference', 'journal_reference', 'debit_total', 'credit_total', 'control_status'],
        fields: [
            { key: 'fiscal_period', label: 'Fiscal period', required: true },
            { key: 'fund_or_vote', label: 'Fund / department vote', required: true },
            { key: 'account_reference', label: 'Chart-of-accounts reference / version', required: true },
            { key: 'journal_reference', label: 'Journal reference (source system)' },
            { key: 'journal_type', label: 'Journal/control type', type: 'select', options: ['Manual journal', 'Subledger batch', 'Trial balance control', 'Suspense / advance', 'Period close'] },
            { key: 'debit_total', label: 'Control debit total', type: 'number', min: 0, step: '0.01' },
            { key: 'credit_total', label: 'Control credit total', type: 'number', min: 0, step: '0.01' },
            { key: 'control_status', label: 'Control status', type: 'select', required: true, options: ['Draft', 'Under review', 'Balanced in source ledger', 'Exception', 'Closed in source ledger'] },
            { key: 'exception_note', label: 'Reconciliation / close note', multiline: true }
        ]
    },
    treasury: {
        key: 'treasury_control',
        title: 'Treasury & Bank Reconciliation',
        singular: 'treasury control record',
        columns: ['account_alias', 'currency', 'statement_period', 'book_balance', 'bank_balance', 'unreconciled_amount', 'reconciliation_status'],
        fields: [
            { key: 'account_alias', label: 'Approved account alias (never enter full account number)', required: true },
            { key: 'currency', label: 'Currency', required: true },
            { key: 'statement_period', label: 'Statement period', required: true },
            { key: 'book_balance', label: 'Book balance from source ledger', type: 'number', step: '0.01' },
            { key: 'bank_balance', label: 'Statement balance', type: 'number', step: '0.01' },
            { key: 'unreconciled_amount', label: 'Unreconciled difference', type: 'number', step: '0.01' },
            { key: 'payment_batch_reference', label: 'Payment batch reference (tracking only)' },
            { key: 'imprest_reference', label: 'Imprest reference (no personal identifiers)' },
            { key: 'reconciliation_status', label: 'Reconciliation status', type: 'select', required: true, options: ['Not started', 'In progress', 'Reviewed', 'Reconciled in source system', 'Exception'] },
            { key: 'follow_up_note', label: 'Unmatched item / follow-up note', multiline: true }
        ]
    },
    payables: {
        key: 'payables_assets',
        title: 'Payables, Payroll & Assets',
        singular: 'payables / payroll / asset record',
        columns: ['record_type', 'supplier_or_asset_reference', 'period', 'gross_or_cost_amount', 'withheld_or_depreciation', 'net_or_book_amount', 'status'],
        fields: [
            { key: 'record_type', label: 'Record type', type: 'select', required: true, options: ['Accounts payable', 'Payroll reconciliation summary', 'Allowance reconciliation summary', 'Fixed asset', 'Depreciation control', 'Asset verification'] },
            { key: 'supplier_or_asset_reference', label: 'Supplier / asset reference (no bank or staff identifiers)', required: true },
            { key: 'period', label: 'Invoice / payroll / accounting period', required: true },
            { key: 'invoice_or_asset_reference', label: 'Invoice / asset register reference' },
            { key: 'gross_or_cost_amount', label: 'Gross payable / acquisition cost / control total', type: 'number', min: 0, step: '0.01' },
            { key: 'withheld_or_depreciation', label: 'Withholding / retention / depreciation control', type: 'number', min: 0, step: '0.01' },
            { key: 'net_or_book_amount', label: 'Net payable / current book value', type: 'number', min: 0, step: '0.01' },
            { key: 'due_date', label: 'Due date / review date', type: 'date' },
            { key: 'status', label: 'Record status', type: 'select', required: true, options: ['Draft', 'Under review', 'Reconciled in source system', 'Exception', 'Settled in source system', 'Closed'] },
            { key: 'follow_up_note', label: 'Aging / reconciliation note', multiline: true }
        ]
    },
    grants: {
        key: 'grants_transfers',
        title: 'Grants & Local Transfers',
        singular: 'grant / transfer record',
        columns: ['grant_or_agreement', 'funding_source', 'recipient', 'fiscal_period', 'allocation', 'received_or_transferred', 'accountability_status'],
        fields: [
            { key: 'grant_or_agreement', label: 'Grant / agreement reference', required: true },
            { key: 'funding_source', label: 'Funding source', type: 'select', required: true, options: ['Central government transfer', 'Conditional grant', 'Unconditional grant', 'Development partner', 'Other approved source'] },
            { key: 'recipient', label: 'Sub-county / lower local government / project', required: true },
            { key: 'fiscal_period', label: 'Fiscal year / tranche', required: true },
            { key: 'allocation', label: 'Approved allocation', type: 'number', min: 0, step: '0.01' },
            { key: 'received_or_transferred', label: 'Confirmed receipt / transfer amount', type: 'number', min: 0, step: '0.01' },
            { key: 'reported_expenditure', label: 'Reported expenditure (not independently verified)', type: 'number', min: 0, step: '0.01' },
            { key: 'accountability_due_date', label: 'Accountability due date', type: 'date' },
            { key: 'accountability_status', label: 'Accountability status', type: 'select', required: true, options: ['Not due', 'Due', 'Submitted', 'Under review', 'Accepted in source process', 'Returned', 'Overdue'] },
            { key: 'unspent_balance_note', label: 'Unspent balance / condition note', multiline: true }
        ]
    },
    audit: {
        key: 'audit_compliance',
        title: 'Audit, Compliance & Interoperability',
        singular: 'control / integration record',
        columns: ['observation_date', 'control_area', 'severity', 'reference', 'owner_role', 'due_date', 'status'],
        fields: [
            { key: 'observation_date', label: 'Observation date', type: 'date', required: true },
            { key: 'control_area', label: 'Control area', type: 'select', required: true, options: ['Segregation of duties', 'Revenue reconciliation', 'Budget / commitment control', 'Duplicate transaction', 'Bank reconciliation', 'Grant accountability', 'Access review', 'Integration control', 'Other'] },
            { key: 'severity', label: 'Severity', type: 'select', required: true, options: ['Low', 'Medium', 'High', 'Critical'] },
            { key: 'reference', label: 'Finding / integration reference', required: true },
            { key: 'owner_role', label: 'Responsible role / team' },
            { key: 'due_date', label: 'Follow-up due date', type: 'date' },
            { key: 'status', label: 'Status', type: 'select', required: true, options: ['Open', 'Under review', 'Action in progress', 'Resolved pending verification', 'Closed by independent reviewer', 'Accepted risk'] },
            { key: 'description', label: 'Finding / exception summary (no credentials or unnecessary personal data)', multiline: true }
        ]
    }
};

const moduleKey = document.body.dataset.financeModule;
const definition = moduleDefinitions[moduleKey];
if (!definition) {
    window.location.href = 'finance.html';
}

const form = document.getElementById('finance-record-form');
const formShell = document.getElementById('finance-form-shell');
const fieldsContainer = document.getElementById('finance-form-fields');
const formMessage = document.getElementById('finance-form-message');
const recordBody = document.getElementById('finance-record-body');
const recordHead = document.getElementById('finance-record-head');
const recordCount = document.getElementById('finance-record-count');
const recordStatus = document.getElementById('finance-record-status');
const addButton = document.getElementById('finance-add-record');
const saveButton = document.getElementById('finance-save-record');
let activeUser = null;
let records = [];
let currentRecord = null;

document.getElementById('finance-cancel-record').addEventListener('click', closeForm);
addButton.addEventListener('click', () => openForm());
form.addEventListener('submit', saveRecord);
document.getElementById('finance-sign-out').addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = '../../../../index.html';
});

const headerRow = document.createElement('tr');
definition.columns.forEach((column) => {
    const header = document.createElement('th');
    header.scope = 'col';
    header.textContent = column.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
    headerRow.append(header);
});
const actionsHeader = document.createElement('th');
actionsHeader.scope = 'col';
actionsHeader.textContent = 'Actions';
headerRow.append(actionsHeader);
recordHead.replaceChildren(headerRow);

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../../../index.html';
        return;
    }
    try {
        const profileSnapshot = await getDoc(doc(db, 'users', user.uid));
        if (!profileSnapshot.exists()) {
            setStatus('Your account profile is missing; contact the system administrator.');
            addButton.disabled = true;
            return;
        }
        const profile = profileSnapshot.data();
        if (profile.role !== 'admin' && !(profile.role === 'staff'
            && profile.status === 'active'
            && profile.department_approved === true
            && profile.department === 'finance')) {
            document.getElementById('finance-record-workspace').replaceChildren();
            document.getElementById('finance-record-workspace').textContent =
                'Access is restricted to Finance staff and administrators.';
            return;
        }
        activeUser = user;
        if (profile.role === 'staff') {
            createStaffProfileEditor(user, profile, document.querySelector('.topbar .user-badge'));
        }
        setStatus('Loading district Finance records...');
        onSnapshot(
            query(collection(db, 'finance_records'), where('module', '==', definition.key)),
            (snapshot) => {
                records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
                    .sort((left, right) => timestampMillis(right.updated_at) - timestampMillis(left.updated_at));
                renderRecords();
                setStatus('Live district records');
            },
            (error) => {
                console.error(`Unable to load ${definition.title} records:`, error);
                setStatus('Unable to load records. Check Firestore rules and connection.');
                renderMessage('Records could not be loaded.');
            }
        );
    } catch (error) {
        console.error('Unable to verify Finance workspace access:', error);
        setStatus('Unable to verify access. Check your connection and account permissions.');
        addButton.disabled = true;
    }
});

function setStatus(message) {
    recordStatus.textContent = message;
}

function timestampMillis(value) {
    if (value && typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value === 'string') return Date.parse(value) || 0;
    return 0;
}

function renderMessage(message) {
    recordBody.replaceChildren();
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = definition.columns.length + 1;
    cell.className = 'health-empty-cell';
    cell.textContent = message;
    row.append(cell);
    recordBody.append(row);
}

function renderRecords() {
    recordCount.textContent = `${records.length} ${records.length === 1 ? 'record' : 'records'}`;
    if (!records.length) {
        renderMessage(`No ${definition.singular} records yet. Add the first record.`);
        return;
    }
    recordBody.replaceChildren();
    records.forEach((record) => {
        const row = document.createElement('tr');
        definition.columns.forEach((key) => {
            const cell = document.createElement('td');
            const value = record.payload?.[key] ?? record[key] ?? '';
            cell.textContent = value === '' || value === null ? '—' : String(value);
            row.append(cell);
        });
        const actionCell = document.createElement('td');
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'health-row-action';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', () => openForm(record));
        actionCell.append(editButton);
        row.append(actionCell);
        recordBody.append(row);
    });
}

function openForm(record = null) {
    currentRecord = record;
    fieldsContainer.replaceChildren();
    formMessage.hidden = true;
    formMessage.textContent = '';
    definition.fields.forEach((field) => {
        const group = document.createElement('div');
        group.className = 'form-group';
        const inputId = `finance-field-${field.key}`;
        const label = document.createElement('label');
        label.htmlFor = inputId;
        label.textContent = field.label;
        let input;
        if (field.multiline) {
            input = document.createElement('textarea');
            input.rows = 3;
        } else if (field.type === 'select') {
            input = document.createElement('select');
            const placeholder = document.createElement('option');
            placeholder.value = '';
            placeholder.textContent = 'Select an option';
            input.append(placeholder);
            field.options.forEach((value) => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                input.append(option);
            });
        } else {
            input = document.createElement('input');
            input.type = field.type || 'text';
            if (field.min !== undefined) input.min = String(field.min);
            if (field.step !== undefined) input.step = field.step;
        }
        input.id = inputId;
        input.name = field.key;
        input.required = Boolean(field.required);
        if (field.type === 'number') input.inputMode = 'decimal';
        const value = record?.payload?.[field.key];
        if (value !== undefined && value !== null) input.value = String(value);
        group.append(label, input);
        fieldsContainer.append(group);
    });
    saveButton.textContent = record ? 'Save changes' : 'Save record';
    formShell.hidden = false;
    document.getElementById('finance-record-workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
    fieldsContainer.querySelector('input, select, textarea')?.focus();
}

function closeForm() {
    form.reset();
    formShell.hidden = true;
    currentRecord = null;
    formMessage.hidden = true;
}

function showFormError(message) {
    formMessage.textContent = message;
    formMessage.className = 'health-form-message';
    formMessage.hidden = false;
}

function readPayload() {
    const payload = {};
    for (const field of definition.fields) {
        const input = form.elements.namedItem(field.key);
        const rawValue = input.value.trim();
        payload[field.key] = field.type === 'number' && rawValue !== '' ? Number(rawValue) : rawValue;
    }
    return payload;
}

function validatePayload(payload) {
    for (const field of definition.fields) {
        const value = payload[field.key];
        if (field.required && (value === '' || value === null || value === undefined)) {
            return `${field.label} is required.`;
        }
        if (field.type === 'number' && value !== '' && !Number.isFinite(Number(value))) {
            return `${field.label} must be a valid number.`;
        }
        if (field.type === 'number' && value !== '' && field.min !== undefined && Number(value) < field.min) {
            return `${field.label} must be at least ${field.min}.`;
        }
    }
    if (moduleKey === 'revenue' && Number(payload.collected_amount || 0) > Number(payload.assessed_amount || 0)) {
        return 'Reported collections exceed the assessed amount. Verify partial periods, arrears or other authorized bases before saving.';
    }
    if (moduleKey === 'ledger' && payload.debit_total !== '' && payload.credit_total !== ''
        && Number(payload.debit_total) !== Number(payload.credit_total)) {
        return 'Control debit and credit totals do not balance. Correct the source reconciliation before recording as balanced.';
    }
    if (moduleKey === 'payables' && payload.withheld_or_depreciation !== '' && payload.gross_or_cost_amount !== ''
        && Number(payload.withheld_or_depreciation) > Number(payload.gross_or_cost_amount)) {
        return 'Withholding, retention or depreciation control exceeds the gross or cost amount.';
    }
    if (moduleKey === 'grants' && payload.received_or_transferred !== '' && payload.allocation !== ''
        && Number(payload.received_or_transferred) > Number(payload.allocation)) {
        return 'Confirmed receipt or transfer exceeds the recorded allocation. Verify approved amendments or tranche scope.';
    }
    return '';
}

function getTitle(payload) {
    const primary = payload.revenue_stream || payload.program_or_activity || payload.requisition_reference
        || payload.journal_reference || payload.account_alias || payload.supplier_or_asset_reference
        || payload.grant_or_agreement || payload.reference || definition.singular;
    const period = payload.fiscal_year || payload.fiscal_period || payload.period || payload.statement_period || '';
    return [primary, period].filter(Boolean).join(' — ').slice(0, 200);
}

function getScope(payload) {
    return payload.administrative_unit || payload.department_or_vote || payload.fund_or_vote
        || payload.recipient || payload.account_alias || payload.supplier_or_asset_reference || 'District';
}

function getPeriod(payload) {
    return payload.period || payload.fiscal_year || payload.fiscal_period || payload.statement_period || '';
}

function getStatus(payload) {
    return payload.status || payload.reconciliation_status || payload.workflow_status || payload.control_status
        || payload.accountability_status || 'Recorded';
}

async function saveRecord(event) {
    event.preventDefault();
    if (!activeUser || saveButton.disabled) return;
    const payload = readPayload();
    const validationError = validatePayload(payload);
    if (validationError) {
        showFormError(validationError);
        return;
    }
    if (moduleKey === 'ledger' && payload.control_status === 'Balanced in source ledger'
        && payload.debit_total !== '' && payload.credit_total !== ''
        && Number(payload.debit_total) !== Number(payload.credit_total)) {
        showFormError('A journal marked balanced must have equal debit and credit control totals.');
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';
    setStatus('Saving record...');
    try {
        if (currentRecord && !records.some((item) => item.id === currentRecord.id)) {
            throw new Error('This record is no longer available. Reload the page and try again.');
        }
        const batch = writeBatch(db);
        const recordRef = currentRecord
            ? doc(db, 'finance_records', currentRecord.id)
            : doc(collection(db, 'finance_records'));
        const record = {
            module: definition.key,
            title: getTitle(payload),
            scope: getScope(payload),
            period: getPeriod(payload),
            status: getStatus(payload),
            payload,
            created_by: currentRecord?.created_by || activeUser.uid,
            updated_by: activeUser.uid,
            created_at: currentRecord?.created_at || serverTimestamp(),
            updated_at: serverTimestamp(),
            record_version: (currentRecord?.record_version || 0) + 1
        };
        batch.set(recordRef, record);
        const auditRef = doc(collection(db, 'finance_audit'));
        batch.set(auditRef, {
            action: currentRecord ? 'update' : 'create',
            module: definition.key,
            record_id: recordRef.id,
            actor_id: activeUser.uid,
            occurred_at: serverTimestamp(),
            summary: `${currentRecord ? 'Updated' : 'Created'} ${definition.singular}: ${record.title}`.slice(0, 300)
        });
        await batch.commit();
        closeForm();
        setStatus('Record saved successfully.');
    } catch (error) {
        console.error(`Unable to save ${definition.title} record:`, error);
        showFormError(error.message || 'Unable to save the record. Check your connection and permissions.');
        setStatus('Save failed; the record was not confirmed.');
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = currentRecord ? 'Save changes' : 'Save record';
    }
}
