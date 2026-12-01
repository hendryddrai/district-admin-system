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

const moduleDefinitions = {
    schools: {
        collectionKey: 'school_registry',
        title: 'School Registry & GIS',
        description: 'Maintain school identity, registration, ownership, geography and services.',
        singular: 'school',
        columns: ['school_name', 'emis_code', 'school_level', 'ownership', 'funding_status', 'subcounty', 'parish', 'latitude', 'longitude', 'operational_status'],
        fields: [
            { key: 'school_name', label: 'Official school name', required: true },
            { key: 'emis_code', label: 'National EMIS / registration code' },
            { key: 'school_level', label: 'School level', type: 'select', required: true, options: ['ECDE / Nursery', 'Primary', 'Secondary', 'Technical / Vocational', 'Combined'] },
            { key: 'ownership', label: 'Ownership', type: 'select', required: true, options: ['Government', 'Private', 'Community', 'Faith-based', 'Other'] },
            { key: 'funding_status', label: 'Funding status', type: 'select', required: true, options: ['Government-aided', 'Private-funded', 'Community-funded', 'Mixed', 'Other'] },
            { key: 'registration_status', label: 'Registration status', type: 'select', options: ['Verified', 'Pending verification', 'Unregistered', 'Suspended'] },
            { key: 'school_mode', label: 'School mode', type: 'select', options: ['Day', 'Boarding', 'Mixed'] },
            { key: 'subcounty', label: 'Sub-county / town council', required: true },
            { key: 'parish', label: 'Parish / ward' },
            { key: 'catchment_area', label: 'Catchment / community' },
            { key: 'latitude', label: 'Latitude', type: 'number', min: -90, max: 90, step: 'any' },
            { key: 'longitude', label: 'Longitude', type: 'number', min: -180, max: 180, step: 'any' },
            { key: 'nearest_school_distance_km', label: 'Distance to nearest neighboring school (km)', type: 'number', min: 0, step: 'any' },
            { key: 'operational_status', label: 'Operational status', type: 'select', required: true, options: ['Active', 'Temporarily closed', 'Closed'] }
        ]
    },
    learners: {
        collectionKey: 'learner_emis',
        title: 'Learners, Attendance & SNE',
        description: 'Record school-level term aggregates only; do not enter learner names or identifiers.',
        singular: 'learner report',
        columns: ['school', 'academic_year', 'term', 'grade', 'enrollment_total', 'girls', 'boys', 'ovc_count', 'sne_count', 'daily_attendance_rate', 'dropouts', 'repeaters', 'transfers_in', 'transfers_out'],
        fields: [
            { key: 'school', label: 'School', required: true },
            { key: 'academic_year', label: 'Academic year', required: true },
            { key: 'term', label: 'Term', type: 'select', required: true, options: ['Term 1', 'Term 2', 'Term 3', 'Annual'] },
            { key: 'grade', label: 'Grade / class', required: true },
            { key: 'enrollment_total', label: 'Total enrollment', type: 'number', min: 0, required: true },
            { key: 'girls', label: 'Girls', type: 'number', min: 0, required: true },
            { key: 'boys', label: 'Boys', type: 'number', min: 0, required: true },
            { key: 'other_gender_or_unknown', label: 'Other / unknown gender (if approved)', type: 'number', min: 0 },
            { key: 'age_under_6', label: 'Age under 6', type: 'number', min: 0 },
            { key: 'age_6_to_12', label: 'Age 6–12', type: 'number', min: 0 },
            { key: 'age_13_to_18', label: 'Age 13–18', type: 'number', min: 0 },
            { key: 'age_over_18', label: 'Age over 18', type: 'number', min: 0 },
            { key: 'ovc_count', label: 'OVC aggregate count (authorized category only)', type: 'number', min: 0 },
            { key: 'sne_count', label: 'SNE aggregate count (approved category only)', type: 'number', min: 0 },
            { key: 'daily_attendance_rate', label: 'Average daily attendance (%)', type: 'number', min: 0, max: 100, step: 'any' },
            { key: 'dropouts', label: 'Dropouts recorded this term', type: 'number', min: 0 },
            { key: 'repeaters', label: 'Repeaters', type: 'number', min: 0 },
            { key: 'transfers_in', label: 'Transfers in', type: 'number', min: 0 },
            { key: 'transfers_out', label: 'Transfers out', type: 'number', min: 0 }
        ]
    },
    teachers: {
        collectionKey: 'teacher_tmis',
        title: 'Teacher Management (TMIS)',
        description: 'Track school-level staffing, subject coverage and attendance aggregates; no personal staff identifiers.',
        singular: 'teacher staffing report',
        columns: ['school', 'period', 'cadre', 'subject', 'approved_establishment', 'deployed_fte', 'qualified_count', 'registration_verified', 'payroll_verified', 'attendance_rate', 'leave_count'],
        fields: [
            { key: 'school', label: 'School', required: true },
            { key: 'period', label: 'Academic year / term', required: true },
            { key: 'cadre', label: 'Cadre', type: 'select', required: true, options: ['Headteacher', 'Teacher', 'Instructor', 'Support staff', 'Other'] },
            { key: 'subject', label: 'Subject / specialization' },
            { key: 'approved_establishment', label: 'Approved establishment', type: 'number', min: 0, step: 'any', required: true },
            { key: 'deployed_fte', label: 'Deployed FTE', type: 'number', min: 0, step: 'any', required: true },
            { key: 'qualified_count', label: 'Qualified teachers', type: 'number', min: 0 },
            { key: 'registration_verified', label: 'Registration verification', type: 'select', options: ['Verified', 'Pending', 'Not integrated', 'Not applicable'] },
            { key: 'payroll_verified', label: 'Payroll/IPPS verification', type: 'select', options: ['Verified', 'Pending', 'Not integrated', 'Not applicable'] },
            { key: 'attendance_rate', label: 'Attendance rate (%)', type: 'number', min: 0, max: 100, step: 'any' },
            { key: 'leave_count', label: 'Leave / absence days (aggregate)', type: 'number', min: 0 },
            { key: 'transfer_notes', label: 'Transfer / deployment note (no personal identifiers)', multiline: true }
        ]
    },
    inspections: {
        collectionKey: 'inspection_governance',
        title: 'Inspection & Governance',
        description: 'Record inspection visits, checklist scores, governance status and corrective actions.',
        singular: 'inspection record',
        columns: ['school', 'visit_date', 'inspector_role', 'visit_type', 'classroom_observation_score', 'lesson_planning_score', 'wash_score', 'safety_score', 'smc_bog_status', 'action_deadline', 'action_status'],
        fields: [
            { key: 'school', label: 'School', required: true },
            { key: 'visit_date', label: 'Visit date', type: 'date', required: true },
            { key: 'inspector_role', label: 'Inspector / CCT role', type: 'select', required: true, options: ['Inspector of Schools', 'District Inspector', 'CCT', 'Other'] },
            { key: 'visit_type', label: 'Visit type', type: 'select', required: true, options: ['Inspection', 'Academic coaching', 'Follow-up', 'Governance review'] },
            { key: 'classroom_observation_score', label: 'Classroom observation score (%)', type: 'number', min: 0, max: 100 },
            { key: 'lesson_planning_score', label: 'Lesson planning / scheme score (%)', type: 'number', min: 0, max: 100 },
            { key: 'wash_score', label: 'Hygiene / WASH score (%)', type: 'number', min: 0, max: 100 },
            { key: 'safety_score', label: 'Safety compliance score (%)', type: 'number', min: 0, max: 100 },
            { key: 'smc_bog_status', label: 'SMC / BoG status', type: 'select', options: ['Active', 'Needs follow-up', 'Not verified', 'Not applicable'] },
            { key: 'finding_summary', label: 'Finding summary (no learner-identifying details)', multiline: true },
            { key: 'corrective_action', label: 'Corrective action', multiline: true },
            { key: 'action_owner_role', label: 'Action owner role' },
            { key: 'action_deadline', label: 'Follow-up deadline', type: 'date' },
            { key: 'action_status', label: 'Action status', type: 'select', required: true, options: ['Open', 'In progress', 'Verified complete', 'Overdue'] }
        ]
    },
    infrastructure: {
        collectionKey: 'infrastructure_assets',
        title: 'Infrastructure & Assets',
        description: 'Track dated facility, textbook and project aggregates for school planning.',
        singular: 'infrastructure inventory',
        columns: ['school', 'observation_date', 'enrollment_denominator', 'classrooms_total', 'classrooms_usable', 'desks', 'latrines_boys', 'latrines_girls', 'latrines_staff', 'latrines_accessible', 'water_functional', 'textbook_pupil_ratio', 'project_status'],
        fields: [
            { key: 'school', label: 'School', required: true },
            { key: 'observation_date', label: 'Inventory date', type: 'date', required: true },
            { key: 'enrollment_denominator', label: 'Enrollment used for ratios', type: 'number', min: 0, required: true },
            { key: 'classrooms_total', label: 'Classrooms total', type: 'number', min: 0, required: true },
            { key: 'classrooms_usable', label: 'Usable classrooms', type: 'number', min: 0, required: true },
            { key: 'desks', label: 'Usable desks / seats', type: 'number', min: 0 },
            { key: 'latrines_boys', label: 'Usable latrine stances — boys', type: 'number', min: 0 },
            { key: 'latrines_girls', label: 'Usable latrine stances — girls', type: 'number', min: 0 },
            { key: 'latrines_staff', label: 'Usable latrine stances — staff', type: 'number', min: 0 },
            { key: 'latrines_accessible', label: 'Accessible stances (subset)', type: 'number', min: 0 },
            { key: 'water_source', label: 'Water source' },
            { key: 'water_functional', label: 'Water point functional', type: 'select', options: ['Yes', 'No', 'Not assessed'] },
            { key: 'textbook_pupil_ratio', label: 'Textbook-to-pupil ratio (e.g. 1:3)' },
            { key: 'maintenance_project', label: 'Maintenance / construction project' },
            { key: 'project_status', label: 'Project status', type: 'select', options: ['Not started', 'In progress', 'Completed pending verification', 'Accepted', 'Not applicable'] }
        ]
    },
    finance: {
        collectionKey: 'school_finance',
        title: 'Grants, Finance & Partners',
        description: 'Track UPE/USE allocations, releases, school accountability and aggregate partner coverage.',
        singular: 'school finance / partner record',
        columns: ['school', 'academic_year', 'term', 'funding_source', 'allocation', 'disbursement', 'expenditure', 'currency', 'partner', 'subcounty', 'status'],
        fields: [
            { key: 'school', label: 'School', required: true },
            { key: 'academic_year', label: 'Financial / academic year', required: true },
            { key: 'term', label: 'Term', type: 'select', required: true, options: ['Term 1', 'Term 2', 'Term 3', 'Annual'] },
            { key: 'funding_source', label: 'Funding source', type: 'select', required: true, options: ['UPE', 'USE', 'Other government grant', 'Partner', 'Other'] },
            { key: 'allocation', label: 'Allocation amount', type: 'number', min: 0, step: 'any', required: true },
            { key: 'disbursement', label: 'Disbursement received', type: 'number', min: 0, step: 'any', required: true },
            { key: 'expenditure', label: 'Reported expenditure', type: 'number', min: 0, step: 'any', required: true },
            { key: 'currency', label: 'Currency', type: 'select', required: true, options: ['UGX', 'Other'] },
            { key: 'accountability_status', label: 'Accountability status', type: 'select', options: ['Draft', 'Submitted', 'Reviewed', 'Returned for correction'] },
            { key: 'partner', label: 'Partner / implementing organization' },
            { key: 'intervention', label: 'Intervention (feeding, literacy, scholarships, etc.)' },
            { key: 'subcounty', label: 'Sub-county / town council' },
            { key: 'school_fees_aggregate', label: 'Published school fees / PTA levy (aggregate only)', type: 'number', min: 0, step: 'any' },
            { key: 'support_notes', label: 'Supporting reference / note (no bank credentials)', multiline: true }
        ]
    },
    assessments: {
        collectionKey: 'assessment_cocurricular',
        title: 'Assessments & Co-Curricular',
        description: 'Capture termly assessment summaries, exam aggregates and co-curricular participation.',
        singular: 'assessment / activity report',
        columns: ['school', 'academic_year', 'term', 'grade', 'subject_or_activity', 'assessment_type', 'candidates', 'pass_count', 'girls_participating', 'boys_participating', 'grade_distribution', 'event_date'],
        fields: [
            { key: 'school', label: 'School', required: true },
            { key: 'academic_year', label: 'Academic year', required: true },
            { key: 'term', label: 'Term', type: 'select', required: true, options: ['Term 1', 'Term 2', 'Term 3', 'Annual'] },
            { key: 'grade', label: 'Grade / class' },
            { key: 'subject_or_activity', label: 'Subject / exam / co-curricular activity', required: true },
            { key: 'assessment_type', label: 'Record type', type: 'select', required: true, options: ['Continuous assessment', 'Mock examination', 'National examination aggregate', 'Sports', 'Music / dance / drama', 'Science fair', 'Other activity'] },
            { key: 'candidates', label: 'Candidates / participants', type: 'number', min: 0 },
            { key: 'pass_count', label: 'Pass count (same cohort/definition)', type: 'number', min: 0 },
            { key: 'girls_participating', label: 'Girls participating', type: 'number', min: 0 },
            { key: 'boys_participating', label: 'Boys participating', type: 'number', min: 0 },
            { key: 'grade_distribution', label: 'Grade / division distribution (aggregate)', multiline: true },
            { key: 'event_date', label: 'Assessment / event date', type: 'date' },
            { key: 'source_status', label: 'Source / registration status', type: 'select', options: ['School aggregate', 'Board verified', 'Pending external confirmation', 'Not integrated'] }
        ]
    },
    analytics: {
        collectionKey: 'education_analytics',
        title: 'Analytics & Interoperability',
        description: 'Track data-quality issues, reporting indicators, code mappings and integration readiness.',
        singular: 'quality / integration record',
        columns: ['record_type', 'system', 'school_or_scope', 'period', 'dataset_or_indicator', 'issue_or_mapping', 'status', 'owner_role'],
        fields: [
            { key: 'record_type', label: 'Record type', type: 'select', required: true, options: ['Data quality issue', 'National EMIS mapping', 'Examination-board exchange', 'Payroll/IPPS verification', 'Access review', 'Offline sync issue'] },
            { key: 'system', label: 'Source / external system', required: true },
            { key: 'school_or_scope', label: 'School / cluster / district scope' },
            { key: 'period', label: 'Academic period / review date' },
            { key: 'dataset_or_indicator', label: 'Dataset / indicator / code', required: true },
            { key: 'issue_or_mapping', label: 'Issue, mapping or next action', required: true, multiline: true },
            { key: 'status', label: 'Status', type: 'select', required: true, options: ['Open', 'Under review', 'Resolved', 'Not configured'] },
            { key: 'owner_role', label: 'Responsible role / owner' }
        ]
    }
};

const moduleKey = document.body.dataset.educationModule;
const definition = moduleDefinitions[moduleKey];
if (!definition) {
    window.location.href = 'education.html';
}

const form = document.getElementById('education-record-form');
const formShell = document.getElementById('education-form-shell');
const fieldsContainer = document.getElementById('education-form-fields');
const formMessage = document.getElementById('education-form-message');
const recordBody = document.getElementById('education-record-body');
const recordHead = document.getElementById('education-record-head');
const recordCount = document.getElementById('education-record-count');
const recordStatus = document.getElementById('education-record-status');
const addButton = document.getElementById('education-add-record');
const saveButton = document.getElementById('education-save-record');

let activeUser = null;
let records = [];
let currentRecord = null;

document.getElementById('education-cancel-record').addEventListener('click', closeForm);
addButton.addEventListener('click', () => openForm());
form.addEventListener('submit', saveRecord);
document.getElementById('education-sign-out')?.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = '../../../../index.html';
});

recordHead.replaceChildren();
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
recordHead.append(headerRow);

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
            && profile.department === 'education')) {
            document.getElementById('education-record-workspace').replaceChildren();
            document.getElementById('education-record-workspace').textContent =
                'Access is restricted to Education staff and administrators.';
            return;
        }
        activeUser = user;
        if (profile.role === 'staff') {
            createStaffProfileEditor(user, profile, document.querySelector('.topbar .user-badge'));
        }
        setStatus('Loading district education records...');
        onSnapshot(
            query(collection(db, 'education_records'), where('module', '==', definition.collectionKey)),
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
        console.error('Unable to verify Education workspace access:', error);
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
            const value = key === 'status'
                ? record.status
                : Object.hasOwn(record.payload || {}, key)
                    ? record.payload[key]
                    : Object.hasOwn(record, key) ? record[key] : '';
            cell.textContent = value === undefined || value === null || value === '' ? '—' : String(value);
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
        const inputId = `education-field-${field.key}`;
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
    document.getElementById('education-record-workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
    fieldsContainer.querySelector('input, select, textarea')?.focus();
}

function closeForm() {
    form.reset();
    formShell.hidden = true;
    currentRecord = null;
    formMessage.hidden = true;
}

function formError(message) {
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

    if (moduleKey === 'learners') {
        const disaggregated = Number(payload.girls || 0) + Number(payload.boys || 0) + Number(payload.other_gender_or_unknown || 0);
        if (disaggregated > Number(payload.enrollment_total)) return 'Gender-disaggregated enrollment exceeds total enrollment.';
        const ageTotal = Number(payload.age_under_6 || 0) + Number(payload.age_6_to_12 || 0)
            + Number(payload.age_13_to_18 || 0) + Number(payload.age_over_18 || 0);
        if (ageTotal > Number(payload.enrollment_total)) return 'Age-band totals exceed total enrollment.';
        if (Number(payload.ovc_count || 0) > Number(payload.enrollment_total)
            || Number(payload.sne_count || 0) > Number(payload.enrollment_total)) {
            return 'OVC and SNE aggregate counts cannot exceed total enrollment.';
        }
    }

    if (moduleKey === 'infrastructure') {
        if (Number(payload.classrooms_usable) > Number(payload.classrooms_total)) return 'Usable classrooms cannot exceed total classrooms.';
        const latrineTotal = Number(payload.latrines_boys || 0) + Number(payload.latrines_girls || 0) + Number(payload.latrines_staff || 0);
        if (Number(payload.latrines_accessible || 0) > latrineTotal) return 'Accessible stances cannot exceed total recorded usable stances.';
    }

    if (moduleKey === 'assessments' && payload.candidates !== '' && payload.pass_count !== ''
        && Number(payload.pass_count) > Number(payload.candidates)) {
        return 'Pass count cannot exceed the reported candidate count.';
    }
    return '';
}

function qualityWarning(payload) {
    if (moduleKey === 'infrastructure' && Number(payload.enrollment_denominator) > 0) {
        if (Number(payload.classrooms_usable) === 0) return 'This reports enrolled learners but zero usable classrooms. Confirm the inventory before saving.';
        const ratio = Number(payload.enrollment_denominator) / Number(payload.classrooms_usable);
        if (ratio > 200) return `This is about ${ratio.toFixed(0)} learners per usable classroom. Verify the counts and period before saving.`;
    }
    if (moduleKey === 'learners' && Number(payload.enrollment_total) > 0 && Number(payload.enrollment_total) > 10000) {
        return 'Enrollment exceeds 10,000 for one school/class record. Verify the grade, school and reporting period.';
    }
    if (moduleKey === 'teachers' && Number(payload.deployed_fte) > Number(payload.approved_establishment)) {
        return 'Deployed FTE exceeds the approved establishment. Confirm whether an exception or additional authorization applies.';
    }
    if (moduleKey === 'finance' && Number(payload.expenditure) > Number(payload.disbursement)) {
        return 'Reported expenditure exceeds disbursement. Confirm other funding sources or timing differences.';
    }
    return '';
}

function getTitle(payload) {
    const main = payload.school || payload.school_name || payload.system || payload.subject_or_activity || definition.singular;
    const period = payload.term || payload.academic_year || payload.period || payload.visit_date || payload.observation_date || '';
    return [main, period].filter(Boolean).join(' — ').slice(0, 200);
}

async function saveRecord(event) {
    event.preventDefault();
    if (!activeUser || saveButton.disabled) return;
    const payload = readPayload();
    const error = validatePayload(payload);
    if (error) {
        formError(error);
        return;
    }
    const warning = qualityWarning(payload);
    if (warning && !window.confirm(`${warning}\n\nSave this record for review?`)) return;

    saveButton.disabled = true;
    saveButton.textContent = 'Saving...';
    setStatus('Saving record...');
    try {
        const batch = writeBatch(db);
        const recordRef = currentRecord ? doc(db, 'education_records', currentRecord.id) : doc(collection(db, 'education_records'));
        if (currentRecord && !records.some((item) => item.id === currentRecord.id)) {
            throw new Error('This record is no longer available. Reload the page and try again.');
        }
        const record = {
            module: definition.collectionKey,
            title: getTitle(payload),
            school: payload.school || payload.school_name || payload.school_or_scope || 'District',
            period: payload.term || payload.academic_year || payload.period || '',
            status: payload.status || payload.action_status || payload.operational_status || payload.accountability_status || 'Recorded',
            payload,
            created_by: currentRecord?.created_by || activeUser.uid,
            updated_by: activeUser.uid,
            created_at: currentRecord?.created_at || serverTimestamp(),
            updated_at: serverTimestamp(),
            record_version: (currentRecord?.record_version || 0) + 1
        };
        batch.set(recordRef, record);
        const auditRef = doc(collection(db, 'education_audit'));
        batch.set(auditRef, {
            action: currentRecord ? 'update' : 'create',
            module: definition.collectionKey,
            record_id: recordRef.id,
            actor_id: activeUser.uid,
            occurred_at: serverTimestamp(),
            summary: `${currentRecord ? 'Updated' : 'Created'} ${definition.singular}: ${record.title}`.slice(0, 300)
        });
        await batch.commit();
        closeForm();
        setStatus('Record saved successfully.');
    } catch (saveError) {
        console.error(`Unable to save ${definition.title} record:`, saveError);
        formError(saveError.message || 'Unable to save the record. Check your connection and permissions.');
        setStatus('Save failed; the record was not confirmed.');
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = currentRecord ? 'Save changes' : 'Save record';
    }
}
