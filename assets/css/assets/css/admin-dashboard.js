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
    updateDoc,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const adminUserDisplay = document.getElementById('admin-user-display');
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
const saveStaffButton = document.getElementById('admin-save-staff');
let editingRecord = null;
let staffRecords = [];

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
        loadStaffDirectory();
    } catch (error) {
        console.error('Unable to verify administrator access:', error);
        staffMessage.textContent = 'Unable to verify administrator access. Check your connection and Firestore rules.';
        staffMessage.hidden = false;
    }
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
                    department: user.department || roleDepartments[user.job_title] || 'district'
                }
            };
        });
        refresh();
    }, (error) => {
        console.error('Unable to load registered staff:', error);
        staffMessage.textContent = 'Unable to load registered staff. Check permissions for the users collection.';
        staffMessage.hidden = false;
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
    staffModalTitle.textContent = 'Edit Staff Member';
    staffModalDescription.textContent = record.source === 'users'
        ? 'Update profile details. Login email changes must be handled through Firebase Authentication.'
        : 'Update this staff directory profile.';
    saveStaffButton.textContent = 'Save Changes';
    setModalVisible(true);
}

addStaffButton.addEventListener('click', () => setModalVisible(true));
document.getElementById('admin-close-modal').addEventListener('click', () => setModalVisible(false));
document.getElementById('admin-cancel-modal').addEventListener('click', () => setModalVisible(false));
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
            await updateDoc(doc(db, 'users', editingRecord.id), {
                fullname: fullName,
                job_title: jobTitle,
                department,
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
        staffFormMessage.textContent = 'Unable to save staff profile. Check Firestore permissions and try again.';
        staffFormMessage.hidden = false;
    } finally {
        saveStaffButton.disabled = false;
        saveStaffButton.textContent = editingRecord ? 'Save Changes' : 'Add Staff';
    }
});