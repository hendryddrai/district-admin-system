import { auth, db } from '../../../firebase-config.js';
import './branding.js';
import './navigation.js';
import { createStaffProfileEditor } from './staff-profile.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    query,
    serverTimestamp,
    where,
    writeBatch
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const modules = {
    facility_registry: {
        title: 'Facility Registry & GIS',
        description: 'Maintain the district facility master list and service coverage.',
        singular: 'facility',
        columns: ['facility_name', 'facility_level', 'ownership', 'subcounty', 'latitude', 'longitude', 'operational_status'],
        fields: [
            { key: 'facility_name', label: 'Facility name', required: true },
            { key: 'facility_level', label: 'Facility level', type: 'select', required: true, options: ['HC II', 'HC III', 'HC IV', 'General Hospital', 'Private Clinic', 'Other'] },
            { key: 'ownership', label: 'Ownership', type: 'select', required: true, options: ['Government', 'PNFP', 'Private', 'Other'] },
            { key: 'accreditation_status', label: 'Accreditation status', type: 'select', required: true, options: ['Verified', 'Pending verification', 'Not accredited', 'Unknown'] },
            { key: 'subcounty', label: 'Sub-county / town council', required: true },
            { key: 'parish', label: 'Parish / ward' },
            { key: 'catchment_population', label: 'Catchment population estimate', type: 'number', min: 0 },
            { key: 'latitude', label: 'Latitude', type: 'number', min: -90, max: 90, step: 'any' },
            { key: 'longitude', label: 'Longitude', type: 'number', min: -180, max: 180, step: 'any' },
            { key: 'services', label: 'Service package (comma separated)', required: true },
            { key: 'operational_status', label: 'Operational status', type: 'select', required: true, options: ['Active', 'Temporarily closed', 'Closed'] }
        ]
    },
    hmis: {
        title: 'HMIS & Service Delivery',
        description: 'Report OPD, inpatient, ANC, delivery, PNC, immunization and family-planning activity by facility and reporting period.',
        singular: 'HMIS report',
        columns: ['facility', 'period', 'frequency', 'opd_new_visits', 'opd_revisits', 'inpatient_admissions', 'anc_first_visits', 'anc_four_or_more_visits', 'facility_deliveries', 'live_births', 'stillbirths', 'pnc_within_48h', 'penta1', 'penta3', 'measles_immunizations', 'fp_new_clients', 'fp_continuing_clients', 'completeness', 'timeliness', 'report_status'],
        fields: [
            { key: 'facility', label: 'Reporting facility', type: 'select', required: true },
            { key: 'period', label: 'Reporting period (monthly YYYY-MM; weekly YYYY-Www)', required: true },
            { key: 'frequency', label: 'Frequency', type: 'select', required: true, options: ['Weekly', 'Monthly'] },
            { key: 'submission_due_date', label: 'Reporting deadline (configure per district calendar)', type: 'date' },
            ...['opd_new_visits', 'opd_revisits', 'inpatient_admissions', 'anc_first_visits', 'anc_four_or_more_visits', 'facility_deliveries', 'live_births', 'stillbirths', 'pnc_within_48h', 'penta1', 'penta3', 'measles_immunizations', 'fp_new_clients', 'fp_continuing_clients'].map((key) => ({ key, label: key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), type: 'number', min: 0, required: false })),
            { key: 'report_status', label: 'Submission status', type: 'select', required: true, options: ['Draft', 'Submitted'] }
        ]
    },
    idsr: {
        title: 'Disease Surveillance',
        description: 'Capture facility/community aggregate notifications and configured threshold alerts. Do not enter patient identifiers.',
        singular: 'surveillance report',
        columns: ['facility', 'period', 'condition', 'report_type', 'case_count', 'threshold', 'alert_status'],
        fields: [
            { key: 'facility', label: 'Reporting facility / community', required: true },
            { key: 'period', label: 'Report or notification date', type: 'date', required: true },
            { key: 'condition', label: 'Condition / event', required: true },
            { key: 'report_type', label: 'Report type', type: 'select', required: true, options: ['Immediate notification', 'Weekly aggregate'] },
            { key: 'case_count', label: 'Suspected / reported cases', type: 'number', min: 0, required: true },
            { key: 'threshold', label: 'Configured alert threshold', type: 'number', min: 1, required: true },
            { key: 'response_status', label: 'Response status', type: 'select', required: true, options: ['Not reviewed', 'Verification started', 'Response underway', 'Closed'] }
        ]
    },
    supply_chain: {
        title: 'Medicines & Supplies',
        description: 'Record stock movements by batch. Balance and expiry risks are calculated from the transaction history.',
        singular: 'stock movement',
        columns: ['facility', 'item', 'batch', 'expiry_date', 'movement_type', 'quantity', 'unit', 'stock_on_hand', 'months_of_stock', 'stock_alert'],
        fields: [
            { key: 'facility', label: 'Facility / store', required: true },
            { key: 'item', label: 'Medicine / commodity', required: true },
            { key: 'batch', label: 'Batch / lot number', required: true },
            { key: 'expiry_date', label: 'Expiry date', type: 'date', required: true },
            { key: 'movement_type', label: 'Movement', type: 'select', required: true, options: ['Receipt', 'Issue / consumption', 'Wastage', 'Adjustment in', 'Adjustment out'] },
            { key: 'quantity', label: 'Quantity (positive number)', type: 'number', min: 0.01, step: 'any', required: true },
            { key: 'unit', label: 'Unit of measure', required: true },
            { key: 'average_monthly_consumption', label: 'Average monthly consumption (optional)', type: 'number', min: 0, step: 'any' },
            { key: 'reorder_level', label: 'Reorder level (optional)', type: 'number', min: 0, step: 'any' }
        ]
    },
    workforce: {
        title: 'Health Workforce',
        description: 'Track cadre-level norms, deployment, roster and VHT totals; do not enter individual HR or payroll details.',
        singular: 'workforce summary',
        columns: ['facility', 'period', 'cadre', 'approved_norm', 'deployed', 'rostered', 'absent', 'active_vhts'],
        fields: [
            { key: 'facility', label: 'Facility / community', required: true },
            { key: 'period', label: 'Effective period', required: true },
            { key: 'cadre', label: 'Cadre', type: 'select', required: true, options: ['Doctor', 'Clinical officer', 'Nurse', 'Midwife', 'Laboratory staff', 'Pharmacy staff', 'VHT / CHW', 'Other'] },
            { key: 'approved_norm', label: 'Approved staffing norm', type: 'number', min: 0, step: 'any', required: true },
            { key: 'deployed', label: 'Currently deployed (FTE)', type: 'number', min: 0, step: 'any', required: true },
            { key: 'rostered', label: 'Rostered for period', type: 'number', min: 0, step: 'any' },
            { key: 'absent', label: 'Recorded absence count', type: 'number', min: 0, step: 'any' },
            { key: 'active_vhts', label: 'Active VHT / CHW count', type: 'number', min: 0, step: 'any' }
        ]
    },
    finance_partners: {
        title: 'Finance & Partners',
        description: 'Record PHC funding and partner program coverage. This is operational tracking, not statutory accounting.',
        singular: 'finance / partner record',
        columns: ['facility', 'period', 'program', 'partner', 'subcounty', 'allocation', 'disbursement', 'expenditure', 'currency'],
        fields: [
            { key: 'facility', label: 'Facility (or district-wide)', required: true },
            { key: 'period', label: 'Financial period', required: true },
            { key: 'program', label: 'Grant / program / intervention', required: true },
            { key: 'partner', label: 'Funding source / implementing partner', required: true },
            { key: 'subcounty', label: 'Sub-county / town council' },
            { key: 'allocation', label: 'Allocation amount', type: 'number', min: 0, step: 'any', required: true },
            { key: 'disbursement', label: 'Disbursement amount', type: 'number', min: 0, step: 'any', required: true },
            { key: 'expenditure', label: 'Expenditure amount', type: 'number', min: 0, step: 'any', required: true },
            { key: 'currency', label: 'Currency', type: 'select', required: true, options: ['UGX', 'USD', 'Other'] },
            { key: 'coverage', label: 'Program coverage / activity notes' }
        ]
    },
    community: {
        title: 'Community Health & Vital Events',
        description: 'Enter aggregate community activity only. No household names, patient identifiers, or case narratives.',
        singular: 'community aggregate',
        columns: ['subcounty', 'period', 'vht_visits', 'referrals', 'maternal_followups', 'nutrition_screenings', 'sanitation_inspections', 'births', 'deaths'],
        fields: [
            { key: 'subcounty', label: 'Sub-county / parish / community', required: true },
            { key: 'period', label: 'Reporting period', required: true },
            ...['vht_visits', 'referrals', 'maternal_followups', 'nutrition_screenings', 'sanitation_inspections', 'births', 'deaths', 'maternal_deaths', 'perinatal_deaths'].map((key) => ({ key, label: key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), type: 'number', min: 0, required: true }))
        ]
    },
    analytics: {
        title: 'Analytics & Interoperability',
        description: 'Track data-quality issues and integration readiness. No DHIS2/EMR connection is assumed by this register.',
        singular: 'quality / integration record',
        columns: ['record_type', 'system', 'dataset', 'period', 'issue_or_mapping', 'status', 'owner', 'last_checked'],
        fields: [
            { key: 'record_type', label: 'Record type', type: 'select', required: true, options: ['Data quality issue', 'DHIS2 mapping', 'EMR / LIS integration', 'Access review', 'Sync / exchange failure'] },
            { key: 'system', label: 'Source / external system', required: true },
            { key: 'dataset', label: 'Dataset / indicator / exchange', required: true },
            { key: 'period', label: 'Reporting period / review date' },
            { key: 'issue_or_mapping', label: 'Issue, local-to-external mapping or next action', required: true, multiline: true },
            { key: 'status', label: 'Status', type: 'select', required: true, options: ['Open', 'Under review', 'Resolved', 'Not configured'] },
            { key: 'owner', label: 'Responsible role / owner' },
            { key: 'last_checked', label: 'Last checked', type: 'date' }
        ]
    }
};

const moduleGrid = document.getElementById('health-module-grid');
const workspace = document.getElementById('health-workspace');
const formShell = document.getElementById('health-form-shell');
const form = document.getElementById('health-record-form');
const fieldsContainer = document.getElementById('health-form-fields');
const tableHead = document.getElementById('health-record-head');
const tableBody = document.getElementById('health-record-body');
const statusMessage = document.getElementById('health-record-status');
const formMessage = document.getElementById('health-form-message');
const recordCount = document.getElementById('health-record-count');
const saveButton = document.getElementById('health-save-record');
const moduleLinks = moduleGrid ? [...moduleGrid.querySelectorAll('[data-module]')] : [];

let activeModule = document.body.dataset.healthModule || 'facility_registry';
let activeUser = null;
let records = [];
let facilityRecords = [];
let currentRecordId = null;
let stopListening = null;
let stopFacilityListening = null;

document.getElementById('health-add-record').addEventListener('click', () => openForm());
document.getElementById('health-cancel-record').addEventListener('click', closeForm);
form.addEventListener('submit', saveRecord);
document.getElementById('health-module-logout')?.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = '../../../../index.html';
});

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../../../index.html';
        return;
    }

    try {
        const profileSnapshot = await getDoc(doc(db, 'users', user.uid));
        if (!profileSnapshot.exists()) {
            statusMessage.textContent = 'Your account profile is missing; contact the system administrator.';
            document.getElementById('health-add-record').disabled = true;
            return;
        }

        const profile = profileSnapshot.data();
        if (profile.role !== 'admin' && !(profile.role === 'staff'
            && profile.status === 'active'
            && profile.department_approved === true
            && profile.department === 'health')) {
            workspace.replaceChildren();
            workspace.textContent = 'Access to Health Department records is restricted to Health staff and administrators.';
            return;
        }

        activeUser = user;
        if (profile.role === 'staff') {
            createStaffProfileEditor(user, profile, document.querySelector('.topbar .user-badge'));
        }
        if (stopFacilityListening) stopFacilityListening();
        stopFacilityListening = onSnapshot(
            query(collection(db, 'health_records'), where('module', '==', 'facility_registry')),
            (snapshot) => {
                facilityRecords = snapshot.docs
                    .map((item) => item.data())
                    .filter((record) => record.payload?.operational_status === 'Active');
                if (activeModule === 'hmis') renderHmisSummary();
            },
            (error) => {
                console.error('Unable to load registered facilities for HMIS:', error);
                statusMessage.textContent = 'Facility list could not be loaded; HMIS reports cannot be linked safely.';
            }
        );
        selectModule(activeModule);
    } catch (error) {
        console.error('Unable to verify Health module access:', error);
        statusMessage.textContent = 'Unable to verify access. Check your connection and account permissions.';
        document.getElementById('health-add-record').disabled = true;
    }
});

function selectModule(moduleId) {
    if (!modules[moduleId]) return;
    activeModule = moduleId;
    const config = modules[moduleId];
    moduleLinks.forEach((link) => {
        const selected = link.dataset.module === moduleId;
        link.classList.toggle('selected', selected);
        if (selected) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });

    document.getElementById('health-workspace-title').textContent = config.title;
    document.getElementById('health-workspace-description').textContent = config.description;
    document.getElementById('health-add-record').textContent = `+ Add ${config.singular}`;
    tableHead.replaceChildren();
    const headerRow = document.createElement('tr');
    config.columns.forEach((column) => {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = column.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
        headerRow.append(cell);
    });
    const actionHeading = document.createElement('th');
    actionHeading.scope = 'col';
    actionHeading.textContent = 'Actions';
    headerRow.append(actionHeading);
    tableHead.append(headerRow);

    if (stopListening) stopListening();
    records = [];
    renderRecords();
    statusMessage.textContent = 'Loading district records...';
    stopListening = onSnapshot(
        query(collection(db, 'health_records'), where('module', '==', moduleId)),
        (snapshot) => {
            records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
                .sort((a, b) => timestampValue(b.updated_at) - timestampValue(a.updated_at));
            renderRecords();
            statusMessage.textContent = 'Live district records';
        },
        (error) => {
            console.error(`Unable to load ${config.title} records:`, error);
            statusMessage.textContent = 'Unable to load records. Check Firestore rules and connection.';
            tableBody.replaceChildren();
            tableBody.append(createMessageRow('Records could not be loaded.', config.columns.length + 1));
        }
    );
}

function timestampValue(value) {
    if (value && typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value === 'string') return Date.parse(value) || 0;
    return 0;
}

function renderRecords() {
    const config = modules[activeModule];
    recordCount.textContent = `${records.length} ${records.length === 1 ? 'record' : 'records'}`;
    tableBody.replaceChildren();
    renderHmisSummary();
    if (records.length === 0) {
        tableBody.append(createMessageRow('No records yet. Add the first record for this workspace.', config.columns.length + 1));
        return;
    }

    records.forEach((record) => {
        const row = document.createElement('tr');
        config.columns.forEach((key) => {
            const cell = document.createElement('td');
            let value = key === 'status' || key === 'alert_status'
                ? record.status
                : Object.hasOwn(record.payload || {}, key)
                    ? record.payload[key]
                    : Object.hasOwn(record, key) ? record[key] : '';
            if (activeModule === 'hmis') {
                if (key === 'completeness') value = `${hmisCompleteness(record)}%`;
                if (key === 'timeliness') value = hmisTimeliness(record);
            }
            if (activeModule === 'supply_chain') {
                const balance = stockBalance(record);
                if (key === 'stock_on_hand') value = balance.quantity;
                if (key === 'months_of_stock') value = balance.months;
                if (key === 'stock_alert') value = balance.alert;
            }
            if (activeModule === 'facility_registry' && (key === 'latitude' || key === 'longitude')) {
                const latitude = record.payload?.latitude;
                const longitude = record.payload?.longitude;
                if (latitude !== '' && longitude !== '' && latitude !== undefined && longitude !== undefined) {
                    const mapLink = document.createElement('a');
                    mapLink.href = `https://www.openstreetmap.org/?mlat=${encodeURIComponent(latitude)}&mlon=${encodeURIComponent(longitude)}#map=15/${encodeURIComponent(latitude)}/${encodeURIComponent(longitude)}`;
                    mapLink.target = '_blank';
                    mapLink.rel = 'noopener noreferrer';
                    mapLink.textContent = `${latitude}, ${longitude}`;
                    mapLink.setAttribute('aria-label', `Open map location for ${record.title}`);
                    cell.append(mapLink);
                    row.append(cell);
                    return;
                }
            }
            cell.textContent = value === undefined || value === null || value === '' ? '—' : String(value);
            row.append(cell);
        });

        const actions = document.createElement('td');
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'health-row-action';
        edit.textContent = 'Edit';
        edit.setAttribute('aria-label', `Edit ${record.title || 'record'}`);
        edit.addEventListener('click', () => openForm(record));
        actions.append(edit);
        row.append(actions);
        tableBody.append(row);
    });
}

function hmisIndicatorKeys() {
    return modules.hmis.fields.filter((field) => field.type === 'number').map((field) => field.key);
}

function hmisCompleteness(record) {
    const indicatorKeys = hmisIndicatorKeys();
    const payload = record.payload || {};
    const reported = indicatorKeys.filter((key) => payload[key] !== '' && payload[key] !== undefined && payload[key] !== null).length;
    return Math.round((reported / indicatorKeys.length) * 100);
}

function hmisTimeliness(record) {
    const dueDate = record.payload?.submission_due_date;
    const submittedAt = timestampValue(record.submitted_at);
    if (!dueDate) return record.status === 'Submitted' ? 'Deadline not configured' : 'Not submitted';
    if (record.status !== 'Submitted' || !submittedAt) return 'Not submitted';
    const dueAt = new Date(`${dueDate}T23:59:59`).getTime();
    return submittedAt <= dueAt ? 'On time' : 'Late';
}

function renderHmisSummary() {
    const summary = document.getElementById('hmis-report-summary');
    if (!summary) return;
    summary.hidden = activeModule !== 'hmis';
    if (activeModule !== 'hmis') return;

    const reports = records;
    const submitted = reports.filter((report) => report.status === 'Submitted');
    const averageCompleteness = reports.length
        ? Math.round(reports.reduce((sum, report) => sum + hmisCompleteness(report), 0) / reports.length)
        : 0;
    const late = submitted.filter((report) => hmisTimeliness(report) === 'Late').length;
    const latestReport = reports.find((report) => report.payload?.period && report.payload?.frequency);
    const periodReports = latestReport
        ? submitted.filter((report) => report.payload?.period === latestReport.payload.period
            && report.payload?.frequency === latestReport.payload.frequency)
        : [];
    const expectedFacilities = facilityRecords.length;
    const reportedFacilities = new Set(periodReports.map((report) => report.payload?.facility)).size;
    const reportingCoverage = expectedFacilities
        ? Math.round((reportedFacilities / expectedFacilities) * 100)
        : 0;
    document.getElementById('hmis-total-reports').textContent = String(reports.length);
    document.getElementById('hmis-submitted-reports').textContent = String(submitted.length);
    document.getElementById('hmis-average-completeness').textContent = `${averageCompleteness}%`;
    document.getElementById('hmis-late-reports').textContent = String(late);
    document.getElementById('hmis-reporting-coverage').textContent = `${reportingCoverage}%`;
    document.getElementById('hmis-coverage-caption').textContent = latestReport
        ? `${reportedFacilities} of ${expectedFacilities} facilities submitted ${latestReport.payload.frequency.toLowerCase()} ${latestReport.payload.period}`
        : `${expectedFacilities} active facilities in registry`;
}

function stockBalance(record) {
    const item = record.payload?.item;
    const facility = record.payload?.facility;
    const batch = record.payload?.batch;
    const matching = records.filter((candidate) =>
        candidate.payload?.item === item
        && candidate.payload?.facility === facility
        && candidate.payload?.batch === batch
    );
    let quantity = 0;
    let averageMonthlyConsumption = 0;
    let reorderLevel = 0;
    matching.forEach((movement) => {
        const values = movement.payload || {};
        const movementQuantity = Number(values.quantity) || 0;
        if (values.movement_type === 'Receipt' || values.movement_type === 'Adjustment in') quantity += movementQuantity;
        else quantity -= movementQuantity;
        if (values.average_monthly_consumption !== '' && values.average_monthly_consumption !== undefined) {
            averageMonthlyConsumption = Number(values.average_monthly_consumption) || 0;
        }
        if (values.reorder_level !== '' && values.reorder_level !== undefined) reorderLevel = Number(values.reorder_level) || 0;
    });

    const months = averageMonthlyConsumption > 0
        ? (quantity / averageMonthlyConsumption).toFixed(1)
        : '—';
    const expiry = record.payload?.expiry_date;
    const expired = expiry && new Date(`${expiry}T00:00:00`) < new Date();
    const alert = expired ? 'Expired' : quantity <= 0 ? 'Stockout' : quantity <= reorderLevel ? 'Low stock' : 'OK';
    return { quantity: Math.max(0, quantity), months, alert };
}

function createMessageRow(message, colspan) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = colspan;
    cell.className = 'health-empty-cell';
    cell.textContent = message;
    row.append(cell);
    return row;
}

function openForm(record = null) {
    currentRecordId = record ? record.id : null;
    fieldsContainer.replaceChildren();
    formMessage.hidden = true;
    formMessage.textContent = '';
    const config = modules[activeModule];

    config.fields.forEach((field) => {
        const group = document.createElement('div');
        group.className = 'form-group';
        const id = `health-field-${field.key}`;
        const label = document.createElement('label');
        label.htmlFor = id;
        label.textContent = field.label;
        let input;

        if (field.multiline) {
            input = document.createElement('textarea');
            input.rows = 3;
        } else if (field.type === 'select') {
            input = document.createElement('select');
            const placeholder = document.createElement('option');
            placeholder.value = '';
            const options = activeModule === 'hmis' && field.key === 'facility'
                ? facilityRecords.map((record) => record.payload.facility_name).filter(Boolean)
                : field.options;
            placeholder.textContent = activeModule === 'hmis' && field.key === 'facility' && options.length === 0
                ? 'Register an active facility first'
                : 'Select an option';
            placeholder.disabled = activeModule === 'hmis' && field.key === 'facility' && options.length === 0;
            input.append(placeholder);
            options.forEach((optionValue) => {
                const option = document.createElement('option');
                option.value = optionValue;
                option.textContent = optionValue;
                input.append(option);
            });
        } else {
            input = document.createElement('input');
            input.type = field.type || 'text';
            if (field.min !== undefined) input.min = String(field.min);
            if (field.max !== undefined) input.max = String(field.max);
            if (field.step !== undefined) input.step = field.step;
            if (field.type === 'number') input.inputMode = 'decimal';
        }

        input.id = id;
        input.name = field.key;
        input.required = Boolean(field.required);
        if (field.type === 'number') input.dataset.numeric = 'true';
        const value = record?.payload?.[field.key];
        if (value !== undefined && value !== null) input.value = String(value);
        group.append(label, input);
        fieldsContainer.append(group);
    });

    saveButton.textContent = currentRecordId ? 'Save changes' : 'Save record';
    formShell.hidden = false;
    document.getElementById('health-workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
    fieldsContainer.querySelector('input, select, textarea')?.focus();
}

function closeForm() {
    form.reset();
    formShell.hidden = true;
    currentRecordId = null;
    formMessage.hidden = true;
}

function showFormMessage(message, type = 'error') {
    formMessage.textContent = message;
    formMessage.className = `health-form-message ${type}`;
    formMessage.hidden = false;
}

function validatePayload(payload) {
    const config = modules[activeModule];
    for (const field of config.fields) {
        const value = payload[field.key];
        if (field.required && (value === '' || value === null || value === undefined)) {
            return `${field.label} is required.`;
        }
        if (field.type === 'number' && value !== '' && !Number.isFinite(Number(value))) {
            return `${field.label} must be a valid number.`;
        }
        if (field.type === 'number' && value !== '') {
            const number = Number(value);
            if (field.min !== undefined && number < field.min) return `${field.label} must be at least ${field.min}.`;
            if (field.max !== undefined && number > field.max) return `${field.label} must be no more than ${field.max}.`;
        }
    }

    if (activeModule === 'hmis') {
        const facilityExists = facilityRecords.some((record) => record.payload?.facility_name === payload.facility);
        if (!facilityExists) return 'Select an active facility from the Facility Registry before reporting.';
        const periodPattern = payload.frequency === 'Monthly'
            ? /^\d{4}-(0[1-9]|1[0-2])$/
            : /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
        if (!periodPattern.test(payload.period)) {
            return payload.frequency === 'Monthly'
                ? 'Enter a monthly period using YYYY-MM, for example 2026-11.'
                : 'Enter a weekly period using YYYY-Www, for example 2026-W48.';
        }
        if (payload.frequency === 'Weekly') {
            const [yearText, weekText] = payload.period.split('-W');
            const year = Number(yearText);
            const week = Number(weekText);
            const janFirstDay = new Date(Date.UTC(year, 0, 1)).getUTCDay();
            const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
            const weeksInYear = janFirstDay === 4 || (janFirstDay === 3 && leapYear) ? 53 : 52;
            if (week > weeksInYear) return `ISO year ${year} has only ${weeksInYear} reporting weeks.`;
        }
        const hasDuplicate = records.some((record) =>
            record.id !== currentRecordId
            && record.payload?.facility === payload.facility
            && record.payload?.frequency === payload.frequency
            && record.payload?.period === payload.period
        );
        if (hasDuplicate) return 'A report already exists for this facility and period. Edit that report instead of creating a duplicate.';

        if (payload.report_status === 'Submitted') {
            const missing = hmisIndicatorKeys().filter((key) => payload[key] === '' || payload[key] === undefined || payload[key] === null);
            if (missing.length) {
                return `Complete all ${hmisIndicatorKeys().length} service indicators before submitting. ${missing.length} indicator(s) are missing; enter 0 when there was no activity.`;
            }
        }
    }

    return '';
}

function getQualityWarning(payload) {
    if (activeModule === 'hmis') {
        const serviceValues = hmisIndicatorKeys();
        if (serviceValues.some((key) => Number(payload[key]) > 100000)) {
            return 'One or more HMIS values exceed 100,000. Confirm the source values before saving.';
        }
        if (Number(payload.penta3) > Number(payload.penta1)) {
            return 'Penta 3 count exceeds Penta 1 count. This may reflect transfers or reporting differences; verify the source before saving.';
        }
    }

    if (activeModule === 'finance_partners' && Number(payload.expenditure) > Number(payload.disbursement)) {
        return 'Expenditure exceeds the recorded disbursement. This may reflect another funding source or timing difference. Verify before saving.';
    }
    return '';
}

async function saveRecord(event) {
    event.preventDefault();
    if (!activeUser || saveButton.disabled) return;

    const payload = {};
    for (const field of modules[activeModule].fields) {
        const input = form.elements.namedItem(field.key);
        const rawValue = input.value.trim();
        payload[field.key] = field.type === 'number' && rawValue !== '' ? Number(rawValue) : rawValue;
    }

    const validationMessage = validatePayload(payload);
    if (validationMessage) {
        showFormMessage(validationMessage);
        return;
    }
    const qualityWarning = getQualityWarning(payload);
    if (qualityWarning && !window.confirm(qualityWarning)) return;

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';
    statusMessage.textContent = 'Saving record...';
    try {
        const batch = writeBatch(db);
        const recordRef = currentRecordId
            ? doc(db, 'health_records', currentRecordId)
            : doc(collection(db, 'health_records'));
        const existing = currentRecordId ? records.find((item) => item.id === currentRecordId) : null;
        if (currentRecordId && !existing) throw new Error('This record is no longer available. Reload the workspace and try again.');

        const title = recordTitle(payload);
        const data = currentRecordId
            ? {
                module: existing.module,
                title,
                facility: payload.facility || payload.facility_name || payload.subcounty || existing.facility || 'District',
                period: payload.period || existing.period || '',
                status: deriveStatus(payload),
                payload,
                created_by: existing.created_by,
                updated_by: activeUser.uid,
                created_at: existing.created_at,
                ...(activeModule === 'hmis' && payload.report_status === 'Submitted'
                    ? { submitted_at: existing.submitted_at || serverTimestamp() }
                    : {}),
                updated_at: serverTimestamp(),
                record_version: (existing.record_version || 1) + 1
            }
            : {
                module: activeModule,
                title,
                facility: payload.facility || payload.facility_name || payload.subcounty || 'District',
                period: payload.period || '',
                status: deriveStatus(payload),
                payload,
                created_by: activeUser.uid,
                updated_by: activeUser.uid,
                created_at: serverTimestamp(),
                ...(activeModule === 'hmis' && payload.report_status === 'Submitted'
                    ? { submitted_at: serverTimestamp() }
                    : {}),
                updated_at: serverTimestamp(),
                record_version: 1
            };

        batch.set(recordRef, data);
        const auditRef = doc(collection(db, 'health_audit'));
        batch.set(auditRef, {
            action: currentRecordId ? 'update' : 'create',
            module: activeModule,
            record_id: recordRef.id,
            actor_id: activeUser.uid,
            occurred_at: serverTimestamp(),
            summary: `${currentRecordId ? 'Updated' : 'Created'} ${modules[activeModule].singular}: ${title}`
        });
        await batch.commit();
        closeForm();
        statusMessage.textContent = 'Record saved successfully.';
    } catch (error) {
        console.error('Unable to save Health module record:', error);
        showFormMessage(error.message || 'Unable to save the record. Check your connection and permissions.');
        statusMessage.textContent = 'Save failed; your changes were not confirmed.';
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = currentRecordId ? 'Save changes' : 'Save record';
    }
}

function recordTitle(payload) {
    const config = modules[activeModule];
    const candidate = payload.facility_name || payload.facility || payload.item || payload.condition
        || payload.program || payload.subcounty || payload.dataset || config.singular;
    return `${candidate} — ${payload.period || payload.expiry_date || new Date().toISOString().slice(0, 10)}`;
}

function deriveStatus(payload) {
    if (activeModule === 'idsr') {
        if (Number(payload.case_count) >= Number(payload.threshold)) return 'Alert';
        return payload.response_status;
    }
    if (activeModule === 'hmis') return payload.report_status;
    if (activeModule === 'analytics') return payload.status;
    if (activeModule === 'facility_registry') return payload.operational_status;
    if (activeModule === 'community') return 'Aggregate';
    if (activeModule === 'supply_chain') return 'Movement';
    if (activeModule === 'finance_partners') return 'Tracked';
    if (activeModule === 'workforce') return 'Summary';
    return 'Draft';
}
