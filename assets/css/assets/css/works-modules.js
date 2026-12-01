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
    roads: {
        key: 'road_registry',
        title: 'Roads, Bridges & GIS',
        singular: 'road or structure asset',
        columns: ['asset_name', 'asset_type', 'road_class', 'surface', 'length_km', 'condition', 'subcounty'],
        fields: [
            { key: 'asset_name', label: 'Road or structure name / identifier', required: true },
            { key: 'asset_type', label: 'Asset type', type: 'select', required: true, options: ['District road', 'Urban road', 'Community Access Road', 'Bridge', 'Culvert', 'Drift / causeway'] },
            { key: 'road_class', label: 'Road class / authority', type: 'select', options: ['District', 'Urban', 'Community Access Road', 'Not applicable'] },
            { key: 'surface', label: 'Surface type', type: 'select', options: ['Bitumen / paved', 'Gravel / murram', 'Earth', 'Not applicable', 'Unknown'] },
            { key: 'length_km', label: 'Reported length (km)', type: 'number', min: 0, step: 'any' },
            { key: 'condition', label: 'Current condition', type: 'select', options: ['Good', 'Fair', 'Poor', 'Not assessed'] },
            { key: 'subcounty', label: 'Sub-county / town council', required: true },
            { key: 'parish', label: 'Parish / ward' },
            { key: 'latitude', label: 'Latitude', type: 'number', min: -90, max: 90, step: 'any' },
            { key: 'longitude', label: 'Longitude', type: 'number', min: -180, max: 180, step: 'any' },
            { key: 'bottleneck', label: 'Known bottleneck or access issue' },
            { key: 'connected_service', label: 'Connected market / school / health or water service' },
            { key: 'assessment_date', label: 'Last field assessment', type: 'date' },
            { key: 'verification_status', label: 'Verification status', type: 'select', options: ['Unverified field report', 'Under engineering review', 'Verified', 'Rejected'] }
        ]
    },
    maintenance: {
        key: 'road_maintenance',
        title: 'Road Maintenance',
        singular: 'maintenance work order',
        columns: ['work_order', 'road_or_segment', 'activity', 'work_type', 'planned_start', 'planned_end', 'status', 'estimated_cost'],
        fields: [
            { key: 'work_order', label: 'Work order reference', required: true },
            { key: 'road_or_segment', label: 'Road / segment identifier', required: true },
            { key: 'activity', label: 'Maintenance activity', type: 'select', required: true, options: ['Grading', 'Gravelling', 'Bush clearing', 'Drainage desilting', 'Pothole patching', 'Bridge / culvert repair', 'Other'] },
            { key: 'work_type', label: 'Work type', type: 'select', required: true, options: ['Routine', 'Periodic', 'Emergency'] },
            { key: 'planned_start', label: 'Planned start date', type: 'date' },
            { key: 'planned_end', label: 'Planned completion date', type: 'date' },
            { key: 'crew_or_contractor', label: 'Road gang / contractor reference' },
            { key: 'supervisor_role', label: 'Responsible overseer / role' },
            { key: 'quantity_planned', label: 'Planned quantity (include unit in notes)', type: 'number', min: 0, step: 'any' },
            { key: 'quantity_completed', label: 'Reported quantity completed', type: 'number', min: 0, step: 'any' },
            { key: 'estimated_cost', label: 'Estimated cost', type: 'number', min: 0, step: 'any' },
            { key: 'status', label: 'Work status', type: 'select', required: true, options: ['Planned', 'Assigned', 'In progress', 'Awaiting inspection', 'Completed', 'On hold', 'Cancelled'] },
            { key: 'completion_notes', label: 'Field notes', multiline: true }
        ]
    },
    water: {
        key: 'water_sanitation',
        title: 'Water & Sanitation Assets',
        singular: 'water or sanitation asset',
        columns: ['asset_name', 'asset_type', 'functionality', 'subcounty', 'parish', 'latitude', 'longitude', 'last_inspected'],
        fields: [
            { key: 'asset_name', label: 'Asset name / local identifier', required: true },
            { key: 'asset_type', label: 'Asset type', type: 'select', required: true, options: ['Deep borehole', 'Shallow well', 'Protected spring', 'Rainwater tank', 'Piped water scheme', 'Public latrine', 'Other'] },
            { key: 'functionality', label: 'Functionality status', type: 'select', required: true, options: ['Functional', 'Partially functional', 'Non-functional', 'Abandoned', 'Not assessed'] },
            { key: 'subcounty', label: 'Sub-county / town council', required: true },
            { key: 'parish', label: 'Parish / ward' },
            { key: 'latitude', label: 'Latitude', type: 'number', min: -90, max: 90, step: 'any' },
            { key: 'longitude', label: 'Longitude', type: 'number', min: -180, max: 180, step: 'any' },
            { key: 'households_served', label: 'Estimated households served', type: 'number', min: 0, step: '1' },
            { key: 'distance_to_water_km', label: 'Estimated distance to nearest safe water (km)', type: 'number', min: 0, step: 'any' },
            { key: 'maintenance_group', label: 'Water User Committee / maintenance group (no personal contact details)' },
            { key: 'last_inspected', label: 'Last inspection date', type: 'date' },
            { key: 'issue_or_action', label: 'Reported defect / action required', multiline: true }
        ]
    },
    projects: {
        key: 'capital_projects',
        title: 'Capital Projects & Contracts',
        singular: 'project record',
        columns: ['project_name', 'project_type', 'site', 'contractor_reference', 'milestone', 'progress_percent', 'contract_value', 'ipc_reference', 'status'],
        fields: [
            { key: 'project_name', label: 'Project name', required: true },
            { key: 'project_type', label: 'Project type', type: 'select', required: true, options: ['Road / bridge', 'Water / sanitation', 'Public building', 'Other civil works'] },
            { key: 'site', label: 'Site / sub-county', required: true },
            { key: 'contractor_reference', label: 'Contractor / contract reference' },
            { key: 'boq_reference', label: 'Approved BoQ reference' },
            { key: 'milestone', label: 'Current milestone / inspection' },
            { key: 'progress_percent', label: 'Reported physical progress (%)', type: 'number', min: 0, max: 100, step: 'any' },
            { key: 'contract_value', label: 'Approved contract value', type: 'number', min: 0, step: 'any' },
            { key: 'variation_value', label: 'Approved variation value', type: 'number', min: 0, step: 'any' },
            { key: 'ipc_reference', label: 'IPC reference (tracking only)' },
            { key: 'quality_status', label: 'Quality / material test status', type: 'select', options: ['Not recorded', 'Pending test', 'Pass', 'Fail', 'Requires remedial work'] },
            { key: 'status', label: 'Project status', type: 'select', required: true, options: ['Planned', 'Procurement', 'In progress', 'Suspended', 'Practical completion', 'Closed'] },
            { key: 'inspection_notes', label: 'Inspection / issue notes', multiline: true }
        ]
    },
    building: {
        key: 'building_control',
        title: 'Building Control & Planning',
        singular: 'building application',
        columns: ['application_reference', 'application_type', 'site', 'submitted_date', 'review_status', 'inspection_stage', 'occupancy_status'],
        fields: [
            { key: 'application_reference', label: 'Application reference', required: true },
            { key: 'application_type', label: 'Application type', type: 'select', required: true, options: ['Residential building plan', 'Commercial building plan', 'Structural alteration', 'Change of use', 'Occupancy permit', 'Enforcement report'] },
            { key: 'site', label: 'Site / parish / ward', required: true },
            { key: 'zoning_check', label: 'Zoning review', type: 'select', options: ['Not reviewed', 'Compliant', 'Further information required', 'Non-compliant', 'Not applicable'] },
            { key: 'submitted_date', label: 'Submission date', type: 'date' },
            { key: 'review_status', label: 'Review status', type: 'select', required: true, options: ['Received', 'Under review', 'More information requested', 'Recommended', 'Approved', 'Rejected', 'Withdrawn'] },
            { key: 'inspection_stage', label: 'Construction inspection stage', type: 'select', options: ['Not started', 'Foundation', 'Structure', 'Roofing', 'Final inspection', 'Not applicable'] },
            { key: 'occupancy_status', label: 'Occupancy permit status', type: 'select', options: ['Not applicable', 'Not issued', 'Pending inspection', 'Issued', 'Refused'] },
            { key: 'decision_reference', label: 'Decision / permit reference' },
            { key: 'follow_up_date', label: 'Follow-up date', type: 'date' },
            { key: 'review_notes', label: 'Review / enforcement notes', multiline: true }
        ]
    },
    fleet: {
        key: 'fleet_workshop',
        title: 'Fleet & Workshop',
        singular: 'fleet or workshop record',
        columns: ['asset_id', 'asset_type', 'registration_or_serial', 'operational_status', 'assigned_unit', 'odometer_or_hours', 'last_service', 'next_service_due'],
        fields: [
            { key: 'asset_id', label: 'District asset identifier', required: true },
            { key: 'asset_type', label: 'Asset type', type: 'select', required: true, options: ['Vehicle', 'Motorcycle', 'Grader', 'Tipper', 'Wheel loader', 'Roller', 'Excavator', 'Other plant'] },
            { key: 'registration_or_serial', label: 'Registration / serial number' },
            { key: 'operational_status', label: 'Operational status', type: 'select', required: true, options: ['Operational', 'Under maintenance', 'Breakdown', 'Decommissioned'] },
            { key: 'assigned_unit', label: 'Assigned unit / operator role' },
            { key: 'odometer_or_hours', label: 'Odometer (km) / engine hours', type: 'number', min: 0, step: 'any' },
            { key: 'fuel_litres', label: 'Fuel issued (litres)', type: 'number', min: 0, step: 'any' },
            { key: 'last_service', label: 'Last service date', type: 'date' },
            { key: 'next_service_due', label: 'Next service due', type: 'date' },
            { key: 'downtime_days', label: 'Downtime days', type: 'number', min: 0, step: '1' },
            { key: 'maintenance_notes', label: 'Service / breakdown notes', multiline: true }
        ]
    },
    finance: {
        key: 'works_finance_partners',
        title: 'Budgets & Partners',
        singular: 'budget or partner record',
        columns: ['programme', 'funding_source', 'financial_year', 'subcounty', 'allocation', 'disbursed', 'expenditure', 'partner', 'status'],
        fields: [
            { key: 'programme', label: 'Programme / project', required: true },
            { key: 'funding_source', label: 'Funding source', type: 'select', required: true, options: ['Uganda Road Fund', 'Water and Sanitation grant', 'Capital development', 'District revenue', 'Development partner', 'Other'] },
            { key: 'financial_year', label: 'Financial year', required: true },
            { key: 'subcounty', label: 'Sub-county / town council' },
            { key: 'allocation', label: 'Approved allocation', type: 'number', min: 0, step: 'any' },
            { key: 'disbursed', label: 'Disbursed amount', type: 'number', min: 0, step: 'any' },
            { key: 'expenditure', label: 'Reported expenditure', type: 'number', min: 0, step: 'any' },
            { key: 'partner', label: 'Implementing partner (if applicable)' },
            { key: 'intervention_area', label: 'Intervention / site / location' },
            { key: 'status', label: 'Record status', type: 'select', required: true, options: ['Draft', 'Submitted for review', 'Verified', 'Closed'] },
            { key: 'notes', label: 'Reconciliation / coordination notes', multiline: true }
        ]
    },
    analytics: {
        key: 'works_analytics',
        title: 'Analytics & Interoperability',
        singular: 'data-quality or interface record',
        columns: ['observation_date', 'area', 'record_type', 'issue_or_interface', 'severity', 'owner_role', 'follow_up_date', 'status'],
        fields: [
            { key: 'observation_date', label: 'Observation date', type: 'date', required: true },
            { key: 'area', label: 'Sub-county / asset area' },
            { key: 'record_type', label: 'Record type', type: 'select', required: true, options: ['Data quality issue', 'Reporting coverage', 'Access review', 'Interoperability readiness', 'Audit follow-up'] },
            { key: 'issue_or_interface', label: 'Issue / interface description', required: true, multiline: true },
            { key: 'severity', label: 'Severity', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'] },
            { key: 'owner_role', label: 'Responsible role / team' },
            { key: 'follow_up_date', label: 'Follow-up date', type: 'date' },
            { key: 'status', label: 'Status', type: 'select', required: true, options: ['Open', 'In review', 'Action in progress', 'Resolved', 'Accepted risk'] }
        ]
    }
};

const moduleKey = document.body.dataset.worksModule;
const definition = moduleDefinitions[moduleKey];
if (!definition) {
    window.location.href = 'works.html';
}

const form = document.getElementById('works-record-form');
const formShell = document.getElementById('works-form-shell');
const fieldsContainer = document.getElementById('works-form-fields');
const formMessage = document.getElementById('works-form-message');
const recordBody = document.getElementById('works-record-body');
const recordHead = document.getElementById('works-record-head');
const recordCount = document.getElementById('works-record-count');
const recordStatus = document.getElementById('works-record-status');
const addButton = document.getElementById('works-add-record');
const saveButton = document.getElementById('works-save-record');
let activeUser = null;
let records = [];
let currentRecord = null;

document.getElementById('works-cancel-record').addEventListener('click', closeForm);
addButton.addEventListener('click', () => openForm());
form.addEventListener('submit', saveRecord);
document.getElementById('works-sign-out').addEventListener('click', async () => {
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
            && profile.department === 'works')) {
            document.getElementById('works-record-workspace').replaceChildren();
            document.getElementById('works-record-workspace').textContent =
                'Access is restricted to Works staff and administrators.';
            return;
        }
        activeUser = user;
        if (profile.role === 'staff') {
            createStaffProfileEditor(user, profile, document.querySelector('.topbar .user-badge'));
        }
        setStatus('Loading district Works records...');
        onSnapshot(
            query(collection(db, 'works_records'), where('module', '==', definition.key)),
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
        console.error('Unable to verify Works workspace access:', error);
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
        const inputId = `works-field-${field.key}`;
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
            if (field.max !== undefined) input.max = String(field.max);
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
    document.getElementById('works-record-workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        if (field.type === 'number' && value !== '') {
            if (field.min !== undefined && Number(value) < field.min) return `${field.label} must be at least ${field.min}.`;
            if (field.max !== undefined && Number(value) > field.max) return `${field.label} must be no more than ${field.max}.`;
        }
    }
    if (moduleKey === 'maintenance' && payload.planned_start && payload.planned_end && payload.planned_end < payload.planned_start) {
        return 'Planned completion date cannot be before the planned start date.';
    }
    if (moduleKey === 'roads' && ((payload.latitude === '') !== (payload.longitude === ''))) {
        return 'Provide both latitude and longitude, or leave both coordinates blank.';
    }
    if (moduleKey === 'projects' && payload.progress_percent !== '' && Number(payload.progress_percent) > 100) {
        return 'Reported physical progress cannot exceed 100%.';
    }
    if (moduleKey === 'finance' && Number(payload.expenditure || 0) > Number(payload.disbursed || 0)) {
        return 'Reported expenditure exceeds disbursement; verify the figures or funding source before saving.';
    }
    return '';
}

function qualityWarning(payload) {
    if (moduleKey === 'projects' && Number(payload.variation_value || 0) > 0) {
        return 'A recorded variation must be supported by approved change documentation. This workspace does not approve variations.';
    }
    if (moduleKey === 'water' && payload.functionality === 'Functional' && payload.issue_or_action) {
        return 'The asset is marked functional but has an issue recorded. Confirm the condition and notes.';
    }
    return '';
}

function getTitle(payload) {
    const primary = payload.asset_name || payload.work_order || payload.project_name || payload.application_reference
        || payload.asset_id || payload.programme || payload.issue_or_interface || definition.singular;
    const period = payload.financial_year || payload.planned_start || payload.submitted_date || payload.observation_date || '';
    return [primary, period].filter(Boolean).join(' — ').slice(0, 200);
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
    const warning = qualityWarning(payload);
    if (warning && !window.confirm(`${warning}\n\nSave this record for review?`)) return;

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';
    setStatus('Saving record...');
    try {
        if (currentRecord && !records.some((item) => item.id === currentRecord.id)) {
            throw new Error('This record is no longer available. Reload the page and try again.');
        }
        const batch = writeBatch(db);
        const recordRef = currentRecord
            ? doc(db, 'works_records', currentRecord.id)
            : doc(collection(db, 'works_records'));
        const record = {
            module: definition.key,
            title: getTitle(payload),
            site: payload.site || payload.subcounty || payload.parish || payload.road_or_segment || payload.asset_name || 'District',
            period: payload.financial_year || payload.planned_start || payload.submitted_date || payload.observation_date || '',
            status: payload.status || payload.operational_status || payload.functionality || payload.review_status || 'Recorded',
            payload,
            created_by: currentRecord?.created_by || activeUser.uid,
            updated_by: activeUser.uid,
            created_at: currentRecord?.created_at || serverTimestamp(),
            updated_at: serverTimestamp(),
            record_version: (currentRecord?.record_version || 0) + 1
        };
        batch.set(recordRef, record);
        const auditRef = doc(collection(db, 'works_audit'));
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
