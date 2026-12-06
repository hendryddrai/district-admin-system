import { auth, db } from '../../../firebase-config.js';
import { updateDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { uploadProfilePhoto } from '../../../firebase-media.js';
import { createStaffAvatar, renderSignedInUserBadge } from './staff-avatar.js';

const profilePhotoTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const maxProfilePhotoBytes = 5 * 1024 * 1024;

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function setMessage(element, message, type) {
    element.textContent = message;
    element.className = `staff-profile-message${type ? ` ${type}` : ''}`;
}

export function createStaffProfileEditor(user, profile, userDisplay) {
    const topbar = document.querySelector('.topbar');
    const navLinks = document.querySelector('.sidebar .nav-links');
    if (!topbar || !navLinks || !userDisplay) throw new Error('Department navigation is incomplete.');
    if (document.getElementById('staff-profile-dialog')) return;
    renderSignedInUserBadge(userDisplay, profile, user.email);

    let openButton = topbar.querySelector('.staff-profile-open');
    if (!openButton) {
        openButton = createElement('button', 'btn-action staff-profile-open', 'Edit my profile');
        topbar.append(openButton);
    }
    openButton.type = 'button';
    openButton.textContent = 'Edit my profile';
    openButton.setAttribute('aria-haspopup', 'dialog');
    openButton.setAttribute('aria-controls', 'staff-profile-dialog');

    const dialog = createElement('dialog', 'staff-profile-dialog');
    dialog.id = 'staff-profile-dialog';
    dialog.setAttribute('aria-labelledby', 'staff-profile-title');
    const canEditJobTitle = profile.role === 'staff';
    const form = createElement('form', 'staff-profile-form');
    const heading = createElement('h2', '', 'Update your profile');
    heading.id = 'staff-profile-title';
    const description = createElement(
        'p',
        'staff-profile-description',
        canEditJobTitle
            ? 'Update your name, job title, and profile photo. Email, department, and account access are managed by an administrator.'
            : 'Update your name and profile photo. Email and account access are managed by an administrator.'
    );

    const photoRow = createElement('div', 'staff-profile-photo-row');
    const photoPreview = createElement('div', 'staff-profile-photo-preview');
    const photoLabel = createElement('label', 'staff-profile-photo-label', 'Profile photo');
    const photoInput = document.createElement('input');
    photoInput.type = 'file';
    photoInput.accept = 'image/png,image/jpeg,image/webp';
    photoLabel.append(photoInput);
    photoRow.append(photoPreview, photoLabel);

    const nameLabel = createElement('label', 'staff-profile-field', 'Full name');
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.required = true;
    nameInput.maxLength = 120;
    nameLabel.append(nameInput);

    const jobTitleLabel = createElement('label', 'staff-profile-field', 'Job title');
    const jobTitleInput = document.createElement('input');
    jobTitleInput.type = 'text';
    jobTitleInput.required = canEditJobTitle;
    jobTitleInput.maxLength = 120;
    jobTitleLabel.append(jobTitleInput);
    jobTitleLabel.hidden = !canEditJobTitle;

    const message = createElement('p', 'staff-profile-message');
    message.setAttribute('role', 'status');
    message.setAttribute('aria-live', 'polite');

    const actions = createElement('div', 'staff-profile-actions');
    const cancelButton = createElement('button', 'btn-secondary', 'Cancel');
    cancelButton.type = 'button';
    const saveButton = createElement('button', 'btn-primary', 'Save changes');
    saveButton.type = 'submit';
    actions.append(cancelButton, saveButton);

    form.append(heading, description, photoRow, nameLabel, jobTitleLabel, message, actions);
    dialog.append(form);
    document.body.append(dialog);

    const profileNavItem = createElement('li', 'staff-profile-nav-item');
    const profileNavButton = createElement('button', 'staff-profile-nav-button');
    profileNavButton.type = 'button';
    profileNavButton.setAttribute('aria-haspopup', 'dialog');
    profileNavButton.setAttribute('aria-controls', dialog.id);
    const profileNavIcon = createElement('span', 'staff-profile-nav-icon', '✎');
    profileNavIcon.setAttribute('aria-hidden', 'true');
    const profileNavCopy = createElement('span', 'staff-profile-nav-copy');
    profileNavCopy.append(
        createElement('strong', '', 'Edit my profile'),
        createElement('small', '', 'Name, job title & photo')
    );
    profileNavButton.append(profileNavIcon, profileNavCopy);
    profileNavItem.append(profileNavButton);
    navLinks.prepend(profileNavItem);

    let previewObjectUrl = '';
    function renderCurrentPhoto(photoReference) {
        photoPreview.replaceChildren(createStaffAvatar(
            nameInput.value || profile.fullname || '',
            profile.department,
            photoReference
        ));
    }

    function releasePreviewObjectUrl() {
        if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = '';
    }

    function renderSelectedPhoto(file) {
        releasePreviewObjectUrl();
        const avatar = createStaffAvatar(nameInput.value || profile.fullname || '', profile.department, '');
        const initials = avatar.textContent;
        const image = document.createElement('img');
        previewObjectUrl = URL.createObjectURL(file);
        image.src = previewObjectUrl;
        image.alt = '';
        image.addEventListener('error', () => {
            avatar.replaceChildren();
            avatar.textContent = initials;
        }, { once: true });
        avatar.replaceChildren(image);
        photoPreview.replaceChildren(avatar);
    }

    function openProfileDialog() {
        nameInput.value = profile.fullname || '';
        jobTitleInput.value = profile.job_title || '';
        photoInput.value = '';
        setMessage(message, '');
        renderCurrentPhoto(profile.profile_photo);
        dialog.showModal();
        nameInput.focus();
    }

    openButton.addEventListener('click', openProfileDialog);
    profileNavButton.addEventListener('click', openProfileDialog);
    cancelButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', (event) => {
        if (saveButton.disabled) event.preventDefault();
    });
    dialog.addEventListener('close', releasePreviewObjectUrl);

    photoInput.addEventListener('change', () => {
        const file = photoInput.files[0];
        if (!file) {
            releasePreviewObjectUrl();
            renderCurrentPhoto(profile.profile_photo);
            return;
        }
        if (!profilePhotoTypes.has(file.type)) {
            photoInput.value = '';
            releasePreviewObjectUrl();
            renderCurrentPhoto(profile.profile_photo);
            setMessage(message, 'Choose a PNG, JPEG, or WebP profile photo.', 'error');
            return;
        }
        if (file.size > maxProfilePhotoBytes) {
            photoInput.value = '';
            releasePreviewObjectUrl();
            renderCurrentPhoto(profile.profile_photo);
            setMessage(message, 'The profile photo must be 5 MB or smaller.', 'error');
            return;
        }
        setMessage(message, '');
        renderSelectedPhoto(file);
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (saveButton.disabled) return;

        const fullname = nameInput.value.trim();
        const jobTitle = jobTitleInput.value.trim();
        const photo = photoInput.files[0];
        if (!fullname || (canEditJobTitle && !jobTitle)) {
            setMessage(message, canEditJobTitle
                ? 'Enter both your full name and job title.'
                : 'Enter your full name.', 'error');
            return;
        }
        if (photo && (!profilePhotoTypes.has(photo.type) || photo.size > maxProfilePhotoBytes)) {
            setMessage(message, 'Choose a PNG, JPEG, or WebP profile photo no larger than 5 MB.', 'error');
            return;
        }
        if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
            setMessage(message, 'Your sign-in has expired. Sign in again before saving your profile.', 'error');
            return;
        }

        saveButton.disabled = true;
        cancelButton.disabled = true;
        nameInput.disabled = true;
        jobTitleInput.disabled = true;
        photoInput.disabled = true;
        setMessage(message, photo ? 'Uploading your profile photo...' : 'Saving your profile...', 'info');
        try {
            const updates = {
                fullname,
                profile_updated_at: serverTimestamp()
            };
            if (canEditJobTitle) updates.job_title = jobTitle;
            if (photo) {
                updates.profile_photo = await uploadProfilePhoto(user.uid, photo);
            }

            setMessage(message, photo ? 'Saving your profile...' : 'Updating your profile...', 'info');
            await updateDoc(doc(db, 'users', user.uid), updates);
            profile.fullname = fullname;
            if (canEditJobTitle) profile.job_title = jobTitle;
            if (updates.profile_photo) profile.profile_photo = updates.profile_photo;
            renderSignedInUserBadge(userDisplay, profile, user.email);
            photoInput.value = '';
            releasePreviewObjectUrl();
            renderCurrentPhoto(profile.profile_photo);
            setMessage(message, 'Your profile has been updated.', 'success');
        } catch (error) {
            console.error('Unable to update staff profile:', error);
            setMessage(message, `Profile update failed: ${error.message || 'Check your connection and try again.'}`, 'error');
        } finally {
            saveButton.disabled = false;
            cancelButton.disabled = false;
            nameInput.disabled = false;
            jobTitleInput.disabled = false;
            photoInput.disabled = false;
        }
    });
}
