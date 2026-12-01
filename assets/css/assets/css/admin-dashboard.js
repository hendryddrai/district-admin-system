import { auth, db } from '../../../firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { isValidLogo } from './branding.js';
import './navigation.js';

const adminUserDisplay = document.getElementById('admin-user-display');
const pendingRequestsGrid = document.getElementById('admin-pending-requests');
const pendingRequestsMessage = document.getElementById('admin-pending-message');
const pendingRequestsCount = document.getElementById('admin-pending-count');
const staffGrid = document.getElementById('admin-staff-grid');
const staffMessage = document.getElementById('admin-staff-message');
const staffSearch = document.getElementById('admin-staff-search');
const departmentFilter = document.getElementById('admin-staff-department');
const addStaffButton = document.getElementById('admin-add-staff');
const signOutButton = document.getElementById('admin-sign-out');
const staffModal = document.getElementById('admin-staff-modal');
const staffForm = document.getElementById('admin-staff-form');
const staffFormMessage = document.getElementById('admin-staff-form-message');
const staffModalTitle = document.getElementById('admin-staff-modal-title');
const staffModalDescription = document.getElementById('admin-staff-modal-description');
const nameInput = document.getElementById('admin-staff-name');
const titleInput = document.getElementById('admin-staff-title');
const emailInput = document.getElementById('admin-staff-email');
const departmentInput = document.getElementById('admin-staff-department-input');
const accountAccessControls = document.getElementById('admin-account-access-controls');
const accountStatusInput = document.getElementById('admin-account-status');
const departmentApprovedInput = document.getElementById('admin-department-approved');
const saveStaffButton = document.getElementById('admin-save-staff');
const brandingPanel = document.getElementById('admin-branding-panel');
const brandingForm = document.getElementById('admin-branding-form');
const logoInput = document.getElementById('admin-logo-file');
const logoPreview = document.getElementById('admin-logo-preview');
const brandingMessage = document.getElementById('admin-branding-message');
const saveLogoButton = document.getElementById('admin-save-logo');
const removeLogoButton = document.getElementById('admin-remove-logo');
let editingRecord = null;
let staffRecords = [];
let currentLogo = '';
let selectedLogo = '';

const logoTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const maxLogoBytes = 512 * 1024;

const departmentNames = {
    district: 'District',
    health: 'Health',
    education: 'Education',
    works: 'Works & Infrastructure',
    finance: 'Finance'
};

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = 'admin-login.html';
        return;
    }

    try {
        const profile = await getDoc(doc(db, 'users', user.uid));
        if (!profile.exists() || profile.data().role !== 'admin') {
            window.location.href = 'admin-login.html';
            return;
        }

        adminUserDisplay.textContent = `${profile.data().fullname || user.email} (ADMIN)`;
        addStaffButton.hidden = false;
        brandingPanel.hidden = false;
        loadBrandingSettings();
        loadStaffDirectory();
    } catch (error) {
        console.error('Unable to verify administrator access:', error);
        staffMessage.textContent = 'Unable to verify administrator access. Check your connection and Firestore rules.';
        staffMessage.hidden = false;
    }
});

function showBrandingMessage(message, isError = false) {
    brandingMessage.textContent = message;
    brandingMessage.classList.toggle('is-error', isError);
    brandingMessage.hidden = false;
}

function updateLogoPreview(logo) {
    logoPreview.hidden = !logo;
    if (logo) logoPreview.src = logo;
    else logoPreview.removeAttribute('src');
    removeLogoButton.disabled = !currentLogo;
}

async function loadBrandingSettings() {
    try {
        const snapshot = await getDoc(doc(db, 'settings', 'branding'));
        const logo = snapshot.exists() ? snapshot.data().logo : '';
        currentLogo = isValidLogo(logo) ? logo : '';
        updateLogoPreview(currentLogo);
        if (logo && !currentLogo) {
            showBrandingMessage('The saved logo is invalid. Choose and save a new image to replace it.', true);
        }
    } catch (error) {
        console.error('Unable to load district logo settings:', error);
        showBrandingMessage('Unable to load logo settings. Check your connection and Firestore rules.', true);
    }
}

function readLogoFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => {
            if (typeof reader.result !== 'string') {
                reject(new Error('The selected image could not be read.'));
                return;
            }
            resolve(reader.result);
        });
        reader.addEventListener('error', () => reject(reader.error || new Error('The selected image could not be read.')));
        reader.readAsDataURL(file);
    });
}

async function persistLogo(logo, successMessage) {
    saveLogoButton.disabled = true;
    removeLogoButton.disabled = true;
    try {
        if (!auth.currentUser) throw new Error('Sign in as an administrator to change the logo.');
        await setDoc(doc(db, 'settings', 'branding'), {
            logo,
            updated_at: serverTimestamp(),
            updated_by: auth.currentUser.uid
        });
        currentLogo = logo;
        selectedLogo = '';
        logoInput.value = '';
        saveLogoButton.disabled = true;
        updateLogoPreview(currentLogo);
        showBrandingMessage(successMessage);
    } catch (error) {
        console.error('Unable to save district logo:', error);
        showBrandingMessage(error.message || 'Unable to save the logo. Check administrator permissions and try again.', true);
        saveLogoButton.disabled = !selectedLogo;
        removeLogoButton.disabled = !currentLogo;
    }
}

logoInput.addEventListener('change', async () => {
    const file = logoInput.files[0];
    selectedLogo = '';
    saveLogoButton.disabled = true;
    if (!file) return;

    if (!logoTypes.has(file.type)) {
        logoInput.value = '';
        updateLogoPreview(currentLogo);
        showBrandingMessage('Choose a PNG, JPEG, or WebP image.', true);
        return;
    }
    if (file.size > maxLogoBytes) {
        logoInput.value = '';
        updateLogoPreview(currentLogo);
        showBrandingMessage('The logo must be 512 KB or smaller.', true);
        return;
    }

    try {
        selectedLogo = await readLogoFile(file);
        updateLogoPreview(selectedLogo);
        saveLogoButton.disabled = false;
        showBrandingMessage('Preview ready. Save to apply this logo across district workspaces.');
    } catch (error) {
        console.error('Unable to read selected district logo:', error);
        logoInput.value = '';
        updateLogoPreview(currentLogo);
        showBrandingMessage(error.message, true);
    }
});

brandingForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!selectedLogo) {
        showBrandingMessage('Choose an image before saving.', true);
        return;
    }
    await persistLogo(selectedLogo, 'Logo saved and applied across district workspaces.');
});

removeLogoButton.addEventListener('click', async () => {
    if (!currentLogo || !window.confirm('Remove the current logo and restore the default DA mark?')) return;
    await persistLogo('', 'Logo removed. The default DA mark is now in use.');
});

signOutButton.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = 'admin-login.html';
});

function filterStaff() {
    const searchTerm = staffSearch.value.trim().toLowerCase();
    const selectedDepartment = departmentFilter.value;
    let visibleCount = 0;

    staffGrid.querySelectorAll('.staff-card').forEach((card) => {
        const matchesSearch = card.textContent.toLowerCase().includes(searchTerm);
        const matchesDepartment = selectedDepartment === 'all' || card.dataset.department === selectedDepartment;
        card.hidden = !matchesSearch || !matchesDepartment;
        if (!card.hidden) visibleCount++;
    });

    if (staffRecords.length > 0) {
        staffMessage.textContent = 'No staff match those filters.';
        staffMessage.hidden = visibleCount > 0;
    }
}

staffSearch.addEventListener('input', filterStaff);
departmentFilter.addEventListener('change', filterStaff);

function renderStaffDirectory() {
    staffGrid.replaceChildren();

    staffRecords.forEach((record) => {
        const { id, source, staff } = record;
        const department = departmentNames[staff.department];
        const name = typeof staff.full_name === 'string' ? staff.full_name : '';
        const jobTitle = typeof staff.job_title === 'string' ? staff.job_title : '';
        const email = typeof staff.email === 'string' ? staff.email : '';
        const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
        const card = document.createElement('article');
        card.className = 'staff-card';
        card.dataset.department = staff.department;

        const avatar = document.createElement('div');
        avatar.className = `staff-avatar ${staff.department}`;
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = initials;

        const info = document.createElement('div');
        info.className = 'staff-info';
        const staffName = document.createElement('h4');
        staffName.textContent = name;
        const staffTitle = document.createElement('p');
        staffTitle.textContent = jobTitle;
        const departmentLabel = document.createElement('span');
        departmentLabel.className = 'staff-department';
        departmentLabel.textContent = staff.department === 'district' ? department : `${department} Department`;
        const emailLabel = document.createElement('span');
        emailLabel.className = 'staff-email';
        emailLabel.textContent = email;
        info.append(staffName, staffTitle, departmentLabel, emailLabel);
        if (record.source === 'users') {
            const accessStatus = document.createElement('span');
            accessStatus.className = 'staff-department';
            if (staff.department_approved === true && staff.status === 'active') {
                accessStatus.textContent = 'Department access approved';
            } else if (staff.status === 'rejected') {
                accessStatus.textContent = 'Department access rejected';
            } else if (staff.status === 'suspended') {
                accessStatus.textContent = 'Account suspended';
            } else {
                accessStatus.textContent = 'Access pending approval';
            }
            info.append(accessStatus);
        }

        const actions = document.createElement('div');
        actions.className = 'staff-card-actions';
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'staff-card-action edit';
        editButton.textContent = 'Edit';
        editButton.setAttribute('aria-label', `Edit ${name || 'staff member'}`);
        editButton.title = 'Edit staff member';
        editButton.addEventListener('click', () => openEditForm(record));
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'staff-card-action delete';
        removeButton.textContent = 'Delete';
        removeButton.setAttribute('aria-label', `Delete ${name || 'staff member'}`);
        removeButton.title = 'Delete staff member';
        removeButton.addEventListener('click', () => removeStaff(record));
        actions.append(editButton, removeButton);

        card.append(avatar, info, actions);
        staffGrid.append(card);
    });

    if (staffRecords.length === 0) {
        staffMessage.textContent = 'No staff profiles found.';
        staffMessage.hidden = false;
        return;
    }

    filterStaff();
}

function renderAccessRequests() {
    const requests = staffRecords.filter(({ source, staff }) =>
        source === 'users'
        && staff.status !== 'rejected'
        && staff.status !== 'suspended'
        && (staff.status !== 'active' || staff.department_approved !== true)
    );
    pendingRequestsGrid.replaceChildren();
    pendingRequestsCount.textContent = `${requests.length} pending`;

    if (requests.length === 0) {
        pendingRequestsMessage.textContent = 'There are no department access requests awaiting review.';
        pendingRequestsMessage.hidden = false;
        return;
    }

    pendingRequestsMessage.hidden = true;
    requests.forEach((record) => {
        const { id, staff } = record;
        const name = staff.full_name || 'Unnamed staff member';
        const card = document.createElement('article');
        card.className = 'staff-card';
        card.dataset.department = staff.department;

        const avatar = document.createElement('div');
        avatar.className = `staff-avatar ${staff.department || 'district'}`;
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = name.split(/\s+/).filter(Boolean).slice(0, 2)
            .map((part) => part[0].toUpperCase()).join('');

        const info = document.createElement('div');
        info.className = 'staff-info';
        const nameHeading = document.createElement('h4');
        nameHeading.textContent = name;
        const roleLabel = document.createElement('p');
        roleLabel.textContent = staff.job_title || 'Requested staff role';
        const emailLabel = document.createElement('span');
        emailLabel.className = 'staff-email';
        emailLabel.textContent = staff.email || '';
        const departmentLabel = document.createElement('span');
        departmentLabel.className = 'staff-department';
        departmentLabel.textContent = `Requested department: ${departmentNames[staff.department] || 'Unknown'}`;
        const statusLabel = document.createElement('span');
        statusLabel.className = 'staff-department';
        statusLabel.textContent = `Account status: ${staff.status || 'pending'}`;
        info.append(nameHeading, roleLabel, emailLabel, departmentLabel, statusLabel);

        const actions = document.createElement('div');
        actions.className = 'staff-card-actions';
        const reviewButton = document.createElement('button');
        reviewButton.type = 'button';
        reviewButton.className = 'staff-card-action edit';
        reviewButton.textContent = 'Review & approve';
        reviewButton.addEventListener('click', () => openEditForm(record));
        const rejectButton = document.createElement('button');
        rejectButton.type = 'button';
        rejectButton.className = 'staff-card-action delete';
        rejectButton.textContent = 'Reject';
        rejectButton.addEventListener('click', () => rejectAccessRequest(record));
        actions.append(reviewButton, rejectButton);
        card.append(avatar, info, actions);
        pendingRequestsGrid.append(card);
    });
}

function loadStaffDirectory() {
    const roleDepartments = {
        'Health Officer': 'health',
        'Education Officer': 'education',
        'Works & Infrastructure Officer': 'works',
        'Finance Officer': 'finance'
    };
    const directoryQuery = query(collection(db, 'staff'), orderBy('created_at', 'desc'));
    const userProfilesQuery = query(collection(db, 'users'), where('role', '==', 'staff'));
    let directoryStaff = [];
    let registeredStaff = [];

    const refresh = () => {
        staffRecords = [...directoryStaff, ...registeredStaff];
        renderStaffDirectory();
        renderAccessRequests();
    };

    onSnapshot(directoryQuery, (snapshot) => {
        directoryStaff = snapshot.docs.map((item) => ({
            id: item.id,
            source: 'staff',
            staff: item.data()
        }));
        refresh();
    }, (error) => {
        console.error('Unable to load directory staff:', error);
        staffMessage.textContent = 'Unable to load directory staff. Check Firestore permissions.';
        staffMessage.hidden = false;
    });

    onSnapshot(userProfilesQuery, (snapshot) => {
        registeredStaff = snapshot.docs.map((item) => {
            const user = item.data();
            return {
                id: item.id,
                source: 'users',
                staff: {
                    full_name: user.fullname,
                    job_title: user.job_title,
                    email: user.email,
                    department: user.department || roleDepartments[user.job_title] || 'district',
                    status: user.status || 'pending',
                    department_approved: user.department_approved === true,
                    department_reviewed_by: user.department_reviewed_by || '',
                    department_reviewed_at: user.department_reviewed_at || null
                }
            };
        });
        refresh();
    }, (error) => {
        console.error('Unable to load registered staff:', error);
        staffMessage.textContent = 'Unable to load registered staff. Check permissions for the users collection.';
        staffMessage.hidden = false;
        pendingRequestsGrid.replaceChildren();
        pendingRequestsCount.textContent = 'Unavailable';
        pendingRequestsMessage.textContent = 'Access requests could not be loaded. Check administrator permissions and Firestore connection.';
        pendingRequestsMessage.hidden = false;
    });
}

function setModalVisible(visible) {
    staffModal.style.display = visible ? 'flex' : 'none';
    staffModal.setAttribute('aria-hidden', String(!visible));
    if (!visible) {
        staffForm.reset();
        staffFormMessage.hidden = true;
        staffFormMessage.textContent = '';
        editingRecord = null;
        emailInput.readOnly = false;
        accountAccessControls.hidden = true;
        staffModalTitle.textContent = 'Add Staff Member';
        staffModalDescription.textContent = 'Add a profile to the district staff directory.';
        saveStaffButton.textContent = 'Add Staff';
    }
}

function openEditForm(record) {
    editingRecord = record;
    nameInput.value = record.staff.full_name || '';
    titleInput.value = record.staff.job_title || '';
    emailInput.value = record.staff.email || '';
    departmentInput.value = record.staff.department || '';
    emailInput.readOnly = record.source === 'users';
    accountAccessControls.hidden = record.source !== 'users';
    if (record.source === 'users') {
        accountStatusInput.value = record.staff.status || 'pending';
        departmentApprovedInput.checked = record.staff.department_approved === true;
    }
    staffModalTitle.textContent = 'Edit Staff Member';
    staffModalDescription.textContent = record.source === 'users'
        ? 'Review the department assignment and explicitly approve access. Login email changes must be handled through Firebase Authentication.'
        : 'Update this staff directory profile.';
    saveStaffButton.textContent = 'Save Changes';
    setModalVisible(true);
}

async function rejectAccessRequest(record) {
    const name = record.staff.full_name || record.staff.email || 'this account';
    if (!window.confirm(`Reject department access for ${name}? They will not be able to sign in to a department workspace.`)) {
        return;
    }

    try {
        await updateDoc(doc(db, 'users', record.id), {
            status: 'rejected',
            department_approved: false,
            department_reviewed_by: auth.currentUser.uid,
            department_reviewed_at: serverTimestamp(),
            updated_at: serverTimestamp()
        });
        pendingRequestsMessage.textContent = `Access request for ${name} was rejected.`;
        pendingRequestsMessage.hidden = false;
    } catch (error) {
        console.error('Unable to reject department access request:', error);
        pendingRequestsMessage.textContent = 'Unable to reject this request. Check administrator permissions and try again.';
        pendingRequestsMessage.hidden = false;
    }
}

addStaffButton.addEventListener('click', () => setModalVisible(true));
document.getElementById('admin-close-modal').addEventListener('click', () => setModalVisible(false));
document.getElementById('admin-cancel-modal').addEventListener('click', () => setModalVisible(false));
departmentApprovedInput.addEventListener('change', () => {
    if (departmentApprovedInput.checked) accountStatusInput.value = 'active';
    else if (accountStatusInput.value === 'active') accountStatusInput.value = 'pending';
});
accountStatusInput.addEventListener('change', () => {
    if (accountStatusInput.value !== 'active') departmentApprovedInput.checked = false;
});
staffModal.addEventListener('click', (event) => {
    if (event.target === staffModal) setModalVisible(false);
});

async function removeStaff(record) {
    const name = record.staff.full_name || 'this staff profile';
    const accountNote = record.source === 'users'
        ? ' Their Firebase Authentication login remains, but without a profile they cannot access the dashboard.'
        : '';
    if (!window.confirm(`Delete ${name} from the staff directory?${accountNote}`)) return;

    try {
        await deleteDoc(doc(db, record.source, record.id));
    } catch (error) {
        console.error('Unable to remove staff profile:', error);
        staffMessage.textContent = 'Unable to remove staff profile. Check Firestore permissions.';
        staffMessage.hidden = false;
    }
}

staffForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    staffFormMessage.hidden = true;
    saveStaffButton.disabled = true;
    saveStaffButton.textContent = editingRecord ? 'Saving...' : 'Adding...';

    try {
        const fullName = nameInput.value.trim();
        const jobTitle = titleInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const department = departmentInput.value;

        if (editingRecord?.source === 'users') {
            if (departmentApprovedInput.checked
                && !['health', 'education', 'works', 'finance'].includes(department)) {
                throw new Error('Assign an approved department before activating this account.');
            }
            await updateDoc(doc(db, 'users', editingRecord.id), {
                fullname: fullName,
                job_title: jobTitle,
                department,
                department_approved: departmentApprovedInput.checked,
                status: departmentApprovedInput.checked
                    ? 'active'
                    : accountStatusInput.value === 'suspended' || accountStatusInput.value === 'rejected'
                        ? accountStatusInput.value
                        : 'pending',
                department_reviewed_by: auth.currentUser.uid,
                department_reviewed_at: serverTimestamp(),
                updated_at: serverTimestamp()
            });
        } else if (editingRecord) {
            await updateDoc(doc(db, 'staff', editingRecord.id), {
                full_name: fullName,
                job_title: jobTitle,
                email,
                department,
                updated_at: serverTimestamp()
            });
        } else {
            await addDoc(collection(db, 'staff'), {
                full_name: fullName,
                job_title: jobTitle,
                email,
                department,
                created_by: auth.currentUser.uid,
                created_at: serverTimestamp()
            });
        }

        setModalVisible(false);
    } catch (error) {
        console.error('Unable to save staff profile:', error);
        staffFormMessage.textContent = error.message || 'Unable to save staff profile. Check Firestore permissions and try again.';
        staffFormMessage.hidden = false;
    } finally {
        saveStaffButton.disabled = false;
        saveStaffButton.textContent = editingRecord ? 'Save Changes' : 'Add Staff';
    }
});