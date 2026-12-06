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
import {
    deleteLandingDepartmentPhoto,
    deleteLandingSlide,
    loadLandingDepartmentPhotos,
    MAX_LANDING_SLIDES,
    subscribeToLandingSlides,
    uploadLandingDepartmentPhoto,
    uploadLandingSlide
} from '../../../landing-gallery.js';
import './navigation.js';
import { createStaffAvatar, renderSignedInUserBadge } from './staff-avatar.js';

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
const adminContactsPanel = document.getElementById('admin-contacts-panel');
const adminContactsForm = document.getElementById('admin-contact-form');
const adminContactName = document.getElementById('admin-contact-name');
const adminContactTitle = document.getElementById('admin-contact-title');
const adminContactPhone = document.getElementById('admin-contact-phone');
const adminContactEmail = document.getElementById('admin-contact-email');
const adminContactAddress = document.getElementById('admin-contact-address');
const adminContactMessage = document.getElementById('admin-contact-message');
const adminContactSubmit = document.getElementById('admin-contact-submit');
const adminContactCancel = document.getElementById('admin-contact-cancel');
const adminContactList = document.getElementById('admin-contact-list');
const galleryPanel = document.getElementById('admin-gallery-panel');
const galleryForm = document.getElementById('admin-gallery-form');
const galleryFileInput = document.getElementById('admin-gallery-file');
const galleryCaptionInput = document.getElementById('admin-gallery-caption');
const gallerySubmitButton = document.getElementById('admin-gallery-submit');
const galleryMessage = document.getElementById('admin-gallery-message');
const galleryCount = document.getElementById('admin-gallery-count');
const galleryList = document.getElementById('admin-gallery-list');
const departmentPhotoPanel = document.getElementById('admin-department-photo-panel');
const departmentPhotoGrid = document.getElementById('admin-department-photo-grid');
const departmentPhotoMessage = document.getElementById('admin-department-photo-message');
const districtContactsCollection = collection(db, 'settings', 'district-administrator-contacts', 'contacts');
let editingRecord = null;
let staffRecords = [];
let currentLogo = '';
let selectedLogo = '';
let gallerySlides = [];
let stopWatchingGallery = null;
let stopWatchingContacts = null;
let editingContactId = '';
const departmentPhotoPreviewUrls = new Set();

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

        renderSignedInUserBadge(adminUserDisplay, profile.data(), user.email);
        addStaffButton.hidden = false;
        brandingPanel.hidden = false;
        adminContactsPanel.hidden = false;
        galleryPanel.hidden = false;
        departmentPhotoPanel.hidden = false;
        loadBrandingSettings();
        loadDistrictAdministratorContacts();
        loadLandingGallery();
        loadDepartmentPhotoManager();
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

function showGalleryMessage(message, isError = false) {
    galleryMessage.textContent = message;
    galleryMessage.classList.toggle('is-error', isError);
    galleryMessage.hidden = false;
}

function renderLandingGallery(slides) {
    gallerySlides = slides;
    galleryList.replaceChildren();
    galleryCount.textContent = `${slides.length} of ${MAX_LANDING_SLIDES} photos`;
    gallerySubmitButton.disabled = slides.length >= MAX_LANDING_SLIDES;
    if (slides.some((slide) => !slide.imageUrl)) {
        showGalleryMessage('One or more saved photos could not be loaded. Remove the unavailable photo and upload it again.', true);
    }

    if (slides.length === 0) {
        const emptyState = document.createElement('p');
        emptyState.className = 'staff-empty-state';
        emptyState.textContent = 'No landing page photos yet. Add a photo above to start the slideshow.';
        galleryList.append(emptyState);
        return;
    }

    slides.forEach((slide) => {
        const card = document.createElement('article');
        card.className = 'landing-gallery-card';

        if (slide.imageUrl) {
            const image = document.createElement('img');
            image.className = 'landing-gallery-thumb';
            image.src = slide.imageUrl;
            image.alt = '';
            card.append(image);
        } else {
            const unavailable = document.createElement('div');
            unavailable.className = 'landing-gallery-thumb landing-gallery-unavailable';
            unavailable.textContent = 'Photo unavailable';
            card.append(unavailable);
        }

        const caption = document.createElement('p');
        caption.className = 'landing-gallery-card-caption';
        caption.textContent = slide.caption;

        const removeButton = document.createElement('button');
        removeButton.className = 'btn-secondary landing-gallery-remove';
        removeButton.type = 'button';
        removeButton.textContent = 'Remove';
        removeButton.setAttribute('aria-label', `Remove photo: ${slide.caption}`);
        removeButton.addEventListener('click', async () => {
            if (!window.confirm(`Remove this photo from the public landing page?\n\n${slide.caption}`)) return;
            removeButton.disabled = true;
            try {
                const result = await deleteLandingSlide(slide);
                showGalleryMessage(
                    result.warning || 'Photo removed from the public slideshow.',
                    Boolean(result.warning)
                );
            } catch (error) {
                console.error('Unable to remove landing page photo:', error);
                showGalleryMessage(error.message || 'Unable to remove the photo. Check your connection and try again.', true);
                removeButton.disabled = false;
            }
        });

        const details = document.createElement('div');
        details.className = 'landing-gallery-card-details';
        details.append(caption, removeButton);
        card.append(details);
        galleryList.append(card);
    });
}

function loadLandingGallery() {
    if (stopWatchingGallery) stopWatchingGallery();
    galleryList.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'staff-loading';
    loading.textContent = 'Loading landing page photos...';
    galleryList.append(loading);

    stopWatchingGallery = subscribeToLandingSlides(renderLandingGallery, (error) => {
        console.error('Unable to load landing page photos:', error);
        galleryCount.textContent = 'Unable to load photos';
        galleryList.replaceChildren();
        const errorMessage = document.createElement('p');
        errorMessage.className = 'staff-empty-state';
        errorMessage.textContent = 'Landing photos could not be loaded. Check the Cloudflare Worker, Neon database, and your connection.';
        galleryList.append(errorMessage);
        gallerySubmitButton.disabled = true;
        showGalleryMessage('The slideshow requires a deployed Cloudflare Worker and a configured Neon database.', true);
    });
}

function showAdminContactMessage(message, isError = false) {
    adminContactMessage.textContent = message;
    adminContactMessage.classList.toggle('is-error', isError);
    adminContactMessage.hidden = !message;
}

function resetAdminContactForm() {
    adminContactsForm.reset();
    editingContactId = '';
    adminContactSubmit.textContent = 'Add contact';
    adminContactCancel.hidden = true;
    showAdminContactMessage('');
}

function appendAdminContactDetail(details, label, value, href = '') {
    if (!value) return;

    const row = document.createElement('p');
    const labelElement = document.createElement('strong');
    labelElement.textContent = `${label}: `;
    row.append(labelElement);
    if (href) {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = value;
        row.append(link);
    } else {
        row.append(document.createTextNode(value));
    }
    details.append(row);
}

function renderAdminContactList(contacts) {
    adminContactList.replaceChildren();
    if (contacts.length === 0) {
        const emptyState = document.createElement('p');
        emptyState.className = 'staff-empty-state';
        emptyState.textContent = 'No district administrator contacts have been added yet.';
        adminContactList.append(emptyState);
        return;
    }

    contacts.forEach((contact) => {
        const card = document.createElement('article');
        card.className = 'admin-contact-card';

        const details = document.createElement('div');
        details.className = 'admin-contact-card-details';
        const name = document.createElement('h4');
        name.textContent = contact.name;
        const title = document.createElement('p');
        title.className = 'admin-contact-card-title';
        title.textContent = contact.title;
        details.append(name, title);
        appendAdminContactDetail(details, 'Phone', contact.phone, contact.phone ? `tel:${contact.phone.replace(/[^0-9+*#]/g, '')}` : '');
        appendAdminContactDetail(details, 'Email', contact.email, contact.email ? `mailto:${contact.email}` : '');
        appendAdminContactDetail(details, 'Address', contact.address);

        const actions = document.createElement('div');
        actions.className = 'admin-contact-card-actions';
        const editButton = document.createElement('button');
        editButton.className = 'btn-secondary';
        editButton.type = 'button';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', () => {
            editingContactId = contact.id;
            adminContactName.value = contact.name;
            adminContactTitle.value = contact.title;
            adminContactPhone.value = contact.phone;
            adminContactEmail.value = contact.email;
            adminContactAddress.value = contact.address;
            adminContactSubmit.textContent = 'Save changes';
            adminContactCancel.hidden = false;
            showAdminContactMessage(`Editing ${contact.name}.`);
            adminContactName.focus();
            adminContactsForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });

        const removeButton = document.createElement('button');
        removeButton.className = 'btn-secondary admin-contact-remove';
        removeButton.type = 'button';
        removeButton.textContent = 'Remove';
        removeButton.addEventListener('click', async () => {
            if (!window.confirm(`Remove ${contact.name} from the public contact list?`)) return;
            removeButton.disabled = true;
            try {
                await deleteDoc(doc(districtContactsCollection, contact.id));
                if (editingContactId === contact.id) resetAdminContactForm();
                showAdminContactMessage(`${contact.name} was removed from the public contact list.`);
            } catch (error) {
                console.error(`Unable to remove ${contact.name} from the public contact list:`, error);
                showAdminContactMessage(error.message || 'Unable to remove this contact. Check administrator permissions and try again.', true);
                removeButton.disabled = false;
            }
        });
        actions.append(editButton, removeButton);
        card.append(details, actions);
        adminContactList.append(card);
    });
}

function loadDistrictAdministratorContacts() {
    if (stopWatchingContacts) stopWatchingContacts();
    adminContactList.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'staff-loading';
    loading.textContent = 'Loading district administrator contacts...';
    adminContactList.append(loading);

    stopWatchingContacts = onSnapshot(districtContactsCollection, (snapshot) => {
        try {
            const contacts = snapshot.docs.map((contactSnapshot) => {
                const data = contactSnapshot.data();
                const contact = {
                    id: contactSnapshot.id,
                    name: data.name,
                    title: data.title,
                    phone: data.phone,
                    email: data.email,
                    address: data.address
                };
                if (typeof contact.name !== 'string'
                    || typeof contact.title !== 'string'
                    || typeof contact.phone !== 'string'
                    || typeof contact.email !== 'string'
                    || typeof contact.address !== 'string') {
                    throw new Error('A saved administrator contact has invalid details.');
                }
                return contact;
            });
            contacts.sort((left, right) => left.name.localeCompare(right.name));
            renderAdminContactList(contacts);
        } catch (error) {
            console.error('Unable to render district administrator contacts:', error);
            adminContactList.replaceChildren();
            const errorMessage = document.createElement('p');
            errorMessage.className = 'staff-empty-state';
            errorMessage.textContent = 'A saved contact could not be displayed. Review the contact data or remove the invalid entry.';
            adminContactList.append(errorMessage);
            showAdminContactMessage(error.message || 'Contact details are invalid.', true);
        }
    }, (error) => {
        console.error('Unable to load district administrator contacts:', error);
        adminContactList.replaceChildren();
        const errorMessage = document.createElement('p');
        errorMessage.className = 'staff-empty-state';
        errorMessage.textContent = 'Contacts could not be loaded. Check your connection and publish the latest Firestore rules.';
        adminContactList.append(errorMessage);
        showAdminContactMessage('Unable to load the public contact list.', true);
    });
}

adminContactsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = adminContactName.value.trim();
    const title = adminContactTitle.value.trim();
    const phone = adminContactPhone.value.trim();
    const email = adminContactEmail.value.trim();
    const address = adminContactAddress.value.trim();

    if (!name || !title) {
        showAdminContactMessage('Enter the administrator name and title.', true);
        return;
    }
    if (!phone && !email) {
        showAdminContactMessage('Add an official phone number or email address so visitors can reach this administrator.', true);
        return;
    }
    if (phone && (!/^[+0-9(). -]{1,40}$/.test(phone) || !/\d/.test(phone))) {
        showAdminContactMessage('Enter a valid phone number using digits, spaces, parentheses, plus signs, dots, or hyphens.', true);
        return;
    }
    if (!auth.currentUser) {
        showAdminContactMessage('Sign in as an administrator to manage public contacts.', true);
        return;
    }

    adminContactSubmit.disabled = true;
    adminContactCancel.disabled = true;
    try {
        const contactData = {
            name,
            title,
            phone,
            email,
            address,
            updated_at: serverTimestamp(),
            updated_by: auth.currentUser.uid
        };
        if (editingContactId) {
            await updateDoc(doc(districtContactsCollection, editingContactId), contactData);
        } else {
            await addDoc(districtContactsCollection, {
                ...contactData,
                created_at: serverTimestamp()
            });
        }
        const message = editingContactId ? `${name} was updated.` : `${name} was added to the public contact list.`;
        resetAdminContactForm();
        showAdminContactMessage(message);
    } catch (error) {
        console.error('Unable to save district administrator contact:', error);
        showAdminContactMessage(error.message || 'Unable to save this contact. Check administrator permissions and try again.', true);
    } finally {
        adminContactSubmit.disabled = false;
        adminContactCancel.disabled = false;
    }
});

adminContactCancel.addEventListener('click', resetAdminContactForm);

function showDepartmentPhotoMessage(message, isError = false) {
    departmentPhotoMessage.textContent = message;
    departmentPhotoMessage.classList.toggle('is-error', isError);
    departmentPhotoMessage.hidden = !message;
}

function clearDepartmentPhotoPreviewUrls() {
    departmentPhotoPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    departmentPhotoPreviewUrls.clear();
}

function renderDepartmentPhotoManager(departments) {
    departmentPhotoGrid.replaceChildren();

    departments.forEach((department) => {
        const card = document.createElement('article');
        card.className = 'department-photo-card';

        const heading = document.createElement('h4');
        heading.className = 'department-photo-heading';
        heading.textContent = department.label;

        const preview = document.createElement('div');
        preview.className = 'department-photo-preview';
        const showSavedPhoto = () => {
            preview.replaceChildren();
            if (department.imageUrl) {
                preview.classList.remove('department-photo-placeholder');
                const image = document.createElement('img');
                image.src = department.imageUrl;
                image.alt = `${department.label} department photo`;
                preview.append(image);
            } else {
                preview.classList.add('department-photo-placeholder');
                preview.textContent = 'No photo uploaded';
            }
        };
        showSavedPhoto();

        const inputId = `admin-department-photo-${department.slug}`;
        const field = document.createElement('div');
        field.className = 'form-group department-photo-field';
        const label = document.createElement('label');
        label.htmlFor = inputId;
        label.textContent = department.imageUrl ? 'Replace photo' : 'Choose photo';
        const fileInput = document.createElement('input');
        fileInput.id = inputId;
        fileInput.className = 'form-control';
        fileInput.type = 'file';
        fileInput.accept = 'image/jpeg,image/png,image/webp';
        field.append(label, fileInput);

        const help = document.createElement('p');
        help.className = 'branding-help';
        help.textContent = 'JPEG, PNG, or WebP up to 5 MB. The image is compressed before upload.';

        const message = document.createElement('p');
        message.className = 'branding-message department-photo-card-message';
        message.setAttribute('role', 'status');
        message.setAttribute('aria-live', 'polite');
        message.hidden = true;

        const actions = document.createElement('div');
        actions.className = 'department-photo-actions';
        const saveButton = document.createElement('button');
        saveButton.className = 'btn-primary';
        saveButton.type = 'button';
        saveButton.textContent = department.imageUrl ? 'Save replacement' : 'Save photo';
        saveButton.disabled = true;
        const removeButton = document.createElement('button');
        removeButton.className = 'btn-secondary department-photo-remove';
        removeButton.type = 'button';
        removeButton.textContent = 'Remove';
        removeButton.disabled = !department.imageUrl;
        actions.append(saveButton, removeButton);

        let selectedFile = null;
        let previewUrl = '';
        fileInput.addEventListener('change', () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                departmentPhotoPreviewUrls.delete(previewUrl);
                previewUrl = '';
            }
            selectedFile = fileInput.files[0] || null;
            if (!selectedFile) {
                showSavedPhoto();
                saveButton.disabled = true;
                message.hidden = true;
                return;
            }
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(selectedFile.type)) {
                fileInput.value = '';
                selectedFile = null;
                showSavedPhoto();
                message.textContent = 'Choose a JPEG, PNG, or WebP photo.';
                message.classList.add('is-error');
                message.hidden = false;
                saveButton.disabled = true;
                return;
            }
            if (selectedFile.size === 0 || selectedFile.size > 5 * 1024 * 1024) {
                fileInput.value = '';
                selectedFile = null;
                showSavedPhoto();
                message.textContent = 'Choose a photo larger than 0 bytes and no larger than 5 MB.';
                message.classList.add('is-error');
                message.hidden = false;
                saveButton.disabled = true;
                return;
            }

            previewUrl = URL.createObjectURL(selectedFile);
            departmentPhotoPreviewUrls.add(previewUrl);
            const image = document.createElement('img');
            image.src = previewUrl;
            image.alt = `${department.label} photo preview`;
            preview.classList.remove('department-photo-placeholder');
            preview.replaceChildren(image);
            message.textContent = '';
            message.classList.remove('is-error');
            message.hidden = true;
            saveButton.disabled = false;
        });

        saveButton.addEventListener('click', async () => {
            if (!selectedFile) return;
            saveButton.disabled = true;
            removeButton.disabled = true;
            try {
                await uploadLandingDepartmentPhoto(department.slug, selectedFile);
                const refreshed = await loadDepartmentPhotoManager();
                showDepartmentPhotoMessage(
                    refreshed
                        ? `${department.label} photo saved and shown on the public landing page.`
                        : `${department.label} photo was saved, but the list could not be refreshed. Reload the dashboard.`,
                    !refreshed
                );
            } catch (error) {
                console.error(`Unable to save the ${department.label} department photo:`, error);
                message.textContent = error.message || 'Unable to save this photo. Check your connection and try again.';
                message.classList.add('is-error');
                message.hidden = false;
            } finally {
                if (card.isConnected) {
                    saveButton.disabled = !selectedFile;
                    removeButton.disabled = !department.imageUrl;
                }
            }
        });

        removeButton.addEventListener('click', async () => {
            if (!department.imageUrl) return;
            if (!window.confirm(`Remove the ${department.label} photo from the public landing page?`)) return;
            saveButton.disabled = true;
            removeButton.disabled = true;
            try {
                await deleteLandingDepartmentPhoto(department.slug);
                const refreshed = await loadDepartmentPhotoManager();
                showDepartmentPhotoMessage(
                    refreshed
                        ? `${department.label} photo removed. The default card icon is shown again.`
                        : `${department.label} photo was removed, but the list could not be refreshed. Reload the dashboard.`,
                    !refreshed
                );
            } catch (error) {
                console.error(`Unable to remove the ${department.label} department photo:`, error);
                message.textContent = error.message || 'Unable to remove this photo. Check your connection and try again.';
                message.classList.add('is-error');
                message.hidden = false;
            } finally {
                if (card.isConnected) {
                    saveButton.disabled = !selectedFile;
                    removeButton.disabled = !department.imageUrl;
                }
            }
        });

        card.append(heading, preview, field, help, message, actions);
        departmentPhotoGrid.append(card);
    });
}

async function loadDepartmentPhotoManager() {
    clearDepartmentPhotoPreviewUrls();
    departmentPhotoGrid.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'staff-loading';
    loading.textContent = 'Loading department photos...';
    departmentPhotoGrid.append(loading);

    try {
        const departments = await loadLandingDepartmentPhotos();
        renderDepartmentPhotoManager(departments);
        return true;
    } catch (error) {
        console.error('Unable to load department card photos:', error);
        departmentPhotoGrid.replaceChildren();
        const errorMessage = document.createElement('p');
        errorMessage.className = 'staff-empty-state';
        errorMessage.textContent = 'Department photos could not be loaded. Check the Cloudflare Worker, Neon database, and your connection.';
        departmentPhotoGrid.append(errorMessage);
        showDepartmentPhotoMessage(error.message || 'Unable to load department photos.', true);
        return false;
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

galleryForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = galleryFileInput.files[0];
    if (!file) {
        showGalleryMessage('Choose a photo before uploading.', true);
        return;
    }
    if (!auth.currentUser) {
        showGalleryMessage('Sign in as an administrator before uploading a photo.', true);
        return;
    }

    gallerySubmitButton.disabled = true;
    gallerySubmitButton.textContent = 'Uploading photo...';
    try {
        await uploadLandingSlide(file, galleryCaptionInput.value);
        galleryForm.reset();
        showGalleryMessage('Photo added. It is now available in the public landing page slideshow.');
    } catch (error) {
        console.error('Unable to upload landing page photo:', error);
        showGalleryMessage(error.message || 'Unable to upload the photo. Check your connection and try again.', true);
    } finally {
        gallerySubmitButton.disabled = gallerySlides.length >= MAX_LANDING_SLIDES;
        gallerySubmitButton.textContent = 'Add photo to slideshow';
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
        const card = document.createElement('article');
        card.className = 'staff-card';
        card.dataset.department = staff.department;

        const avatar = createStaffAvatar(name, staff.department, staff.profile_photo);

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

        const avatar = createStaffAvatar(name, staff.department, staff.profile_photo);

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
                    profile_photo: user.profile_photo,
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