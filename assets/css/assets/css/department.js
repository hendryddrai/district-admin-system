import { auth, db } from '../../../firebase-config.js';
import './branding.js';
import './navigation.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    orderBy,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const departmentConfig = {
    health: { name: 'Health', requestName: 'Health', letter: 'H', description: 'Medical services, public health and citizen care.' },
    education: { name: 'Education', requestName: 'Education', letter: 'E', description: 'Schools, learning programmes and educational services.' },
    works: { name: 'Works & Infrastructure', requestName: 'Works', letter: 'W', description: 'Roads, utilities and infrastructure projects.' },
    finance: { name: 'Finance', requestName: 'Finance', letter: 'F', description: 'Budget, planning and financial administration.' }
};

const slug = document.body.dataset.department;
const department = departmentConfig[slug];
if (!department) {
    window.location.href = 'dashboard.html';
}

const userDisplay = document.getElementById('department-user');
const logoutButton = document.getElementById('department-logout');
const staffGrid = document.getElementById('department-staff-grid');
const staffMessage = document.getElementById('department-staff-message');
const tableBody = document.getElementById('department-requests-body');

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../../../index.html';
        return;
    }

    try {
        const profileSnapshot = await getDoc(doc(db, 'users', user.uid));
        if (!profileSnapshot.exists()) {
            await signOut(auth);
            window.location.href = '../../../../index.html';
            return;
        }

        const profile = profileSnapshot.data();
        if (profile.role !== 'admin') {
            const approvedDepartment = profile.role === 'staff'
                && profile.status === 'active'
                && profile.department_approved === true
                && departmentConfig[profile.department];
            if (!approvedDepartment) {
                await signOut(auth);
                window.location.href = '../../../../index.html';
                return;
            }
            if (profile.department !== slug) {
                window.location.href = `${profile.department}.html`;
                return;
            }
        }

        userDisplay.textContent = `${profile.fullname || user.email} (${profile.role.toUpperCase()})`;
        loadDepartmentStaff();
        loadDepartmentRequests();
    } catch (error) {
        console.error('Unable to verify department access:', error);
        userDisplay.textContent = 'Unable to verify department access.';
        staffGrid.replaceChildren();
        staffMessage.hidden = false;
        staffMessage.textContent = 'Access could not be verified. Reload or contact the system administrator.';
    }
});

logoutButton.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = '../../../../index.html';
});

function loadDepartmentStaff() {
    const staffQuery = query(collection(db, 'staff'), where('department', '==', slug), orderBy('created_at', 'desc'));
    const userQuery = query(
        collection(db, 'users'),
        where('role', '==', 'staff'),
        where('status', '==', 'active'),
        where('department_approved', '==', true),
        where('department', '==', slug)
    );

    let directoryStaff = [];
    let registeredStaff = [];

    function render() {
        const records = [...directoryStaff, ...registeredStaff];
        staffGrid.replaceChildren();

        records.forEach((record) => {
            const name = record.full_name || record.fullname || '';
            const title = record.job_title || '';
            const email = record.email || '';
            const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
            const card = document.createElement('article');
            card.className = 'staff-card';
            const avatar = document.createElement('div');
            avatar.className = `staff-avatar ${slug}`;
            avatar.setAttribute('aria-hidden', 'true');
            avatar.textContent = initials;
            const info = document.createElement('div');
            info.className = 'staff-info';
            const staffName = document.createElement('h4');
            staffName.textContent = name || 'Unnamed staff member';
            const staffTitle = document.createElement('p');
            staffTitle.textContent = title || 'Department staff';
            const departmentLabel = document.createElement('span');
            departmentLabel.className = 'staff-department';
            departmentLabel.textContent = `${department.name} Department`;
            const emailLabel = document.createElement('span');
            emailLabel.className = 'staff-email';
            emailLabel.textContent = email;
            info.append(staffName, staffTitle, departmentLabel, emailLabel);
            card.append(avatar, info);
            staffGrid.append(card);
        });

        staffMessage.hidden = records.length > 0;
        staffMessage.textContent = records.length === 0 ? 'No staff are assigned to this department yet.' : '';
    }

    onSnapshot(staffQuery, (snapshot) => {
        directoryStaff = snapshot.docs.map((item) => item.data());
        render();
    }, (error) => console.error('Unable to load department staff:', error));

    onSnapshot(userQuery, (snapshot) => {
        registeredStaff = snapshot.docs.map((item) => item.data());
        render();
    }, (error) => console.error('Unable to load registered department staff:', error));
}

function loadDepartmentRequests() {
    const requestsQuery = query(
        collection(db, 'service_requests'),
        where('dept_id', '==', department.requestName),
        orderBy('created_at', 'desc')
    );

    onSnapshot(requestsQuery, (snapshot) => {
        const counts = { total: 0, pending: 0, progress: 0, resolved: 0 };
        tableBody.replaceChildren();

        snapshot.forEach((requestSnapshot) => {
            const request = requestSnapshot.data();
            counts.total++;
            if (request.status === 'Pending') counts.pending++;
            if (request.status === 'In Progress') counts.progress++;
            if (request.status === 'Resolved') counts.resolved++;

            const row = document.createElement('tr');
            const badgeClass = request.status === 'Pending'
                ? 'badge-pending'
                : request.status === 'In Progress' ? 'badge-progress' : 'badge-resolved';
            const codeCell = document.createElement('td');
            const code = document.createElement('strong');
            code.textContent = request.tracking_code || '-';
            codeCell.append(code);
            const citizenCell = document.createElement('td');
            citizenCell.textContent = request.citizen_name || '-';
            const subjectCell = document.createElement('td');
            subjectCell.textContent = request.subject || '-';
            const statusCell = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = `badge ${badgeClass}`;
            badge.textContent = request.status || 'Pending';
            statusCell.append(badge);
            row.append(codeCell, citizenCell, subjectCell, statusCell);
            tableBody.append(row);
        });

        if (snapshot.empty) {
            tableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No service requests for this department.</td></tr>';
        }
        document.getElementById('department-total').textContent = counts.total;
        document.getElementById('department-pending').textContent = counts.pending;
        document.getElementById('department-progress').textContent = counts.progress;
        document.getElementById('department-resolved').textContent = counts.resolved;
    }, (error) => {
        console.error('Unable to load department requests:', error);
        tableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Unable to load department requests.</td></tr>';
    });
}
