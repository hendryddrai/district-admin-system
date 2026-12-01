// assets/js/dashboard.js
import { auth, db } from '../../../firebase-config.js';
import './branding.js';
import './navigation.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { 
    addDoc, collection, onSnapshot, query, orderBy, doc, getDoc, serverTimestamp, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// DOM Elements
const userDisplay = document.getElementById('user-display');
const dashboardApp = document.getElementById('dashboard-app');
const logoutBtn = document.getElementById('logout-btn');
const tableBody = document.getElementById('requests-table-body');
const modal = document.getElementById('request-modal');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const newRequestForm = document.getElementById('new-request-form');
const staffSearch = document.getElementById('staff-search');
const staffDepartment = document.getElementById('staff-department');
const staffEmptyState = document.getElementById('staff-empty-state');
const staffGrid = document.querySelector('.staff-grid');

const departmentNames = {
    district: 'District',
    health: 'Health',
    education: 'Education',
    works: 'Works & Infrastructure',
    finance: 'Finance'
};
let registeredStaffLoadError = false;

// 1. Route Protection & User Profile Check
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../../../index.html';
        return;
    }

    try {
        const userSnap = await getDoc(doc(db, "users", user.uid));
        if (!userSnap.exists()) {
            window.location.href = '../../../../index.html';
            return;
        }

        const data = userSnap.data();
        if (data.role === 'staff'
            && data.status === 'active'
            && data.department_approved === true
            && ['health', 'education', 'works', 'finance'].includes(data.department)) {
            window.location.href = `${data.department}.html`;
            return;
        }
        if (data.role !== 'admin') {
            await signOut(auth);
            window.location.href = '../../../../index.html';
            return;
        }

        userDisplay.textContent = `${data.fullname || user.email} (ADMIN)`;
        dashboardApp.hidden = false;
        loadLiveRequests();
        loadLiveStaff();
    } catch (error) {
        console.error('Unable to verify dashboard access:', error);
        window.location.href = '../../../../index.html';
    }
});

// 2. Sign Out
logoutBtn.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = '../../../../index.html';
});

// Filter the visible staff directory without hiding any dashboard sections.
function filterStaff() {
    const searchTerm = staffSearch.value.trim().toLowerCase();
    const selectedDepartment = staffDepartment.value;
    const staffCards = document.querySelectorAll('.staff-card');
    let visibleCount = 0;

    staffCards.forEach((card) => {
        const matchesSearch = card.textContent.toLowerCase().includes(searchTerm);
        const matchesDepartment = selectedDepartment === 'all' || card.dataset.department === selectedDepartment;
        const isVisible = matchesSearch && matchesDepartment;
        card.hidden = !isVisible;
        if (isVisible) visibleCount++;
    });

    staffEmptyState.hidden = visibleCount > 0 && !registeredStaffLoadError;
    if (registeredStaffLoadError) {
        staffEmptyState.textContent = 'Registered profiles could not be loaded. Check Firestore permissions for the users collection.';
    }
}

staffSearch.addEventListener('input', filterStaff);
staffDepartment.addEventListener('change', filterStaff);

function loadLiveStaff() {
    const staffQuery = query(collection(db, 'staff'), orderBy('created_at', 'desc'));
    const registeredUsersQuery = query(collection(db, 'users'), where('role', '==', 'staff'));
    let directoryStaff = [];
    let registeredStaff = [];

    function renderStaffDirectory() {
        const staffRecords = [...directoryStaff, ...registeredStaff];
        staffGrid.replaceChildren();

        staffRecords.forEach(({ id, staff }) => {
            const department = departmentNames[staff.department];
            if (!department) {
                console.warn(`Staff record ${id} has an unknown department.`);
                return;
            }

            const name = typeof staff.full_name === 'string' ? staff.full_name : '';
            const jobTitle = typeof staff.job_title === 'string' ? staff.job_title : '';
            const email = typeof staff.email === 'string' ? staff.email : '';
            const initials = name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0].toUpperCase())
                .join('');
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
            const title = document.createElement('p');
            title.textContent = jobTitle;
            const departmentLabel = document.createElement('span');
            departmentLabel.className = 'staff-department';
            departmentLabel.textContent = staff.department === 'district' ? department : `${department} Department`;
            const emailLabel = document.createElement('span');
            emailLabel.className = 'staff-email';
            emailLabel.textContent = email;

            info.append(staffName, title, departmentLabel, emailLabel);

            const status = document.createElement('span');
            status.className = 'mini-badge success';
            const statusDot = document.createElement('span');
            statusDot.className = 'status-dot';
            status.append(statusDot, document.createTextNode('Registered'));

            card.append(avatar, info, status);
            staffGrid.append(card);
        });

        filterStaff();
        if (registeredStaffLoadError) {
            staffEmptyState.textContent = 'Registered profiles could not be loaded. Check Firestore permissions for the users collection.';
            staffEmptyState.hidden = false;
        } else if (staffRecords.length === 0) {
            staffEmptyState.textContent = 'No staff registered yet. Use “Register Staff” to add the first profile.';
            staffEmptyState.hidden = false;
        } else {
            staffEmptyState.textContent = 'No staff match those filters.';
        }
    }

    onSnapshot(staffQuery, (snapshot) => {
        directoryStaff = snapshot.docs.map((staffSnapshot) => ({
            id: staffSnapshot.id,
            staff: staffSnapshot.data()
        }));
        renderStaffDirectory();
    }, (error) => {
        console.error('Unable to load staff directory:', error);
        if (directoryStaff.length === 0 && registeredStaff.length === 0) {
            staffEmptyState.textContent = 'Unable to load staff. Please check your connection and permissions.';
            staffEmptyState.hidden = false;
        }
    });

    onSnapshot(registeredUsersQuery, (snapshot) => {
        const roleDepartments = {
            'Health Officer': 'health',
            'Education Officer': 'education',
            'Works & Infrastructure Officer': 'works',
            'Finance Officer': 'finance'
        };

        registeredStaff = snapshot.docs.map((userSnapshot) => {
            const user = userSnapshot.data();
            return {
                id: userSnapshot.id,
                staff: {
                    full_name: user.fullname,
                    job_title: user.job_title,
                    email: user.email,
                    department: user.department || roleDepartments[user.job_title] || 'district'
                }
            };
        });
        registeredStaffLoadError = false;
        renderStaffDirectory();
    }, (error) => {
        console.error('Unable to load registered staff profiles:', error);
        registeredStaffLoadError = true;
        renderStaffDirectory();
    });
}

// 3. Real-Time Firestore Listener for Service Requests
function loadLiveRequests() {
    const q = query(collection(db, "service_requests"), orderBy("created_at", "desc"));

    onSnapshot(q, (snapshot) => {
        let total = 0, pending = 0, progress = 0, resolved = 0;
        tableBody.innerHTML = '';

        if (snapshot.empty) {
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No service requests found.</td></tr>`;
        }

        snapshot.forEach((docSnap) => {
            const req = docSnap.data();
            total++;

            if (req.status === 'Pending') pending++;
            if (req.status === 'In Progress') progress++;
            if (req.status === 'Resolved') resolved++;

            const badgeClass = 
                req.status === 'Pending' ? 'badge-pending' :
                req.status === 'In Progress' ? 'badge-progress' : 'badge-resolved';

            const row = `
                <tr>
                    <td><strong>${req.tracking_code}</strong></td>
                    <td>${req.citizen_name}</td>
                    <td>${req.dept_id}</td>
                    <td>${req.subject}</td>
                    <td><span class="badge ${badgeClass}">${req.status}</span></td>
                </tr>
            `;
            tableBody.insertAdjacentHTML('beforeend', row);
        });

        // Update Summary Counters
        document.getElementById('stat-total').textContent = total;
        document.getElementById('stat-pending').textContent = pending;
        document.getElementById('stat-progress').textContent = progress;
        document.getElementById('stat-resolved').textContent = resolved;
    });
}

// 4. Modal Controls
openModalBtn.addEventListener('click', () => modal.style.display = 'flex');
closeModalBtn.addEventListener('click', () => modal.style.display = 'none');

// 5. Submit New Request to Firestore
newRequestForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const randomCode = 'DIST-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);

    try {
        await addDoc(collection(db, "service_requests"), {
            tracking_code: randomCode,
            citizen_name: document.getElementById('citizen_name').value,
            contact_info: document.getElementById('contact_info').value,
            dept_id: document.getElementById('dept_id').value,
            subject: document.getElementById('subject').value,
            details: document.getElementById('details').value,
            status: 'Pending',
            created_at: serverTimestamp()
        });

        newRequestForm.reset();
        modal.style.display = 'none';
    } catch (error) {
        console.error("Error adding document: ", error);
        alert("Failed to submit request. Check console for details.");
    }
});