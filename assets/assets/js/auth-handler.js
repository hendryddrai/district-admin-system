// assets/js/auth-handler.js
import { auth, db, storage } from '../../firebase-config.js';
import {
    createUserWithEmailAndPassword,
    deleteUser,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
    deleteObject,
    getDownloadURL,
    ref,
    uploadBytesResumable
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

const loginForm = document.getElementById('login-form');
const registrationForm = document.getElementById('registration-form');
const loginMessage = document.getElementById('login-message');
const registrationMessage = document.getElementById('registration-message');
const authDescription = document.getElementById('auth-description');
const showLoginButton = document.getElementById('show-login-button');
const showRegistrationButton = document.getElementById('show-registration-button');
const loginSubmit = loginForm.querySelector('button[type="submit"]');
const registerSubmit = document.getElementById('register-submit');
const profilePhotoInput = document.getElementById('register-photo');
const profilePhotoPreview = document.getElementById('register-photo-preview');
const departmentSlugs = new Set(['health', 'education', 'works', 'finance']);
const profilePhotoTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const maxProfilePhotoBytes = 5 * 1024 * 1024;
const maxStoredProfilePhotoBytes = 512 * 1024;
const maxProfilePhotoDimension = 512;
let profilePhotoPreviewUrl = '';
let preparedProfilePhoto = null;

function showMessage(element, message, type) {
    element.textContent = message;
    element.className = `auth-message ${type}`;
}

function getRegistrationErrorMessage(error) {
    const messages = {
        'storage/unauthorized': 'Firebase Storage denied the photo upload. Publish storage.rules and confirm profile-photos uploads are allowed.',
        'storage/bucket-not-found': 'Firebase Storage could not find the configured bucket. Enable Storage and verify the bucket name in Firebase Console.',
        'storage/project-not-found': 'Firebase Storage could not find the project. Verify the Firebase configuration.',
        'storage/unauthenticated': 'The Firebase sign-in expired during the photo upload. Sign in again and retry.',
        'storage/retry-limit-exceeded': 'The photo upload stopped after repeated network retries. Check the connection and try again.',
        'storage/canceled': 'The photo upload timed out after 20 seconds. Check Firebase Storage setup and your connection, then retry.',
        'permission-denied': 'Firestore denied the profile save. Publish the updated firestore.rules and try again.'
    };
    return messages[error.code]
        || `Registration failed (${error.code || 'unknown error'}). ${error.message || 'Please try again or contact the administrator.'}`;
}

function setRegistrationMode(enabled) {
    loginForm.hidden = enabled;
    registrationForm.hidden = !enabled;
    loginMessage.textContent = '';
    registrationMessage.textContent = '';
    loginMessage.className = 'auth-message';
    registrationMessage.className = 'auth-message';
    authDescription.textContent = enabled
        ? 'Request access to the district administration portal'
        : 'Sign in to your official administrative account';
    showLoginButton.setAttribute('aria-pressed', String(!enabled));
    showRegistrationButton.setAttribute('aria-pressed', String(enabled));
}

showLoginButton.addEventListener('click', () => setRegistrationMode(false));
showRegistrationButton.addEventListener('click', () => setRegistrationMode(true));

function clearProfilePhotoPreview() {
    if (profilePhotoPreviewUrl) URL.revokeObjectURL(profilePhotoPreviewUrl);
    profilePhotoPreviewUrl = '';
    preparedProfilePhoto = null;
    profilePhotoPreview.removeAttribute('src');
    profilePhotoPreview.hidden = true;
}

function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('The profile photo could not be compressed.'));
        }, type, quality);
    });
}

async function encodeProfilePhoto(canvas) {
    for (const type of ['image/webp', 'image/jpeg']) {
        for (const quality of [0.82, 0.68, 0.55]) {
            const blob = await canvasToBlob(canvas, type, quality);
            if (blob.type !== type) break;
            if (blob.size <= maxStoredProfilePhotoBytes) return blob;
        }
    }
    return null;
}

async function prepareProfilePhoto(file) {
    const bitmap = await createImageBitmap(file);
    try {
        let scale = Math.min(1, maxProfilePhotoDimension / Math.max(bitmap.width, bitmap.height));
        for (let attempt = 0; attempt < 4; attempt++) {
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext('2d');
            if (!context) throw new Error('The browser could not prepare the profile photo.');

            context.fillStyle = '#fff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            const photo = await encodeProfilePhoto(canvas);
            if (photo) return photo;
            scale *= 0.75;
        }
        throw new Error('The photo could not be reduced enough. Choose a smaller image and try again.');
    } finally {
        bitmap.close();
    }
}

function uploadProfilePhoto(photoRef, photo, onProgress) {
    return new Promise((resolve, reject) => {
        const uploadTask = uploadBytesResumable(photoRef, photo, { contentType: photo.type });
        const timeoutId = window.setTimeout(() => uploadTask.cancel(), 20000);

        uploadTask.on('state_changed', (snapshot) => {
            const progress = snapshot.totalBytes === 0
                ? 0
                : Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            onProgress(progress);
        }, (error) => {
            window.clearTimeout(timeoutId);
            reject(error);
        }, () => {
            window.clearTimeout(timeoutId);
            resolve(uploadTask.snapshot);
        });
    });
}

profilePhotoInput.addEventListener('change', async () => {
    clearProfilePhotoPreview();
    const file = profilePhotoInput.files[0];
    if (!file) return;

    if (!profilePhotoTypes.has(file.type)) {
        profilePhotoInput.value = '';
        showMessage(registrationMessage, 'Choose a PNG, JPEG, or WebP profile photo.', 'error');
        return;
    }
    if (file.size > maxProfilePhotoBytes) {
        profilePhotoInput.value = '';
        showMessage(registrationMessage, 'The profile photo must be 5 MB or smaller.', 'error');
        return;
    }

    profilePhotoInput.disabled = true;
    registerSubmit.disabled = true;
    registerSubmit.textContent = 'Preparing photo...';
    showMessage(registrationMessage, 'Resizing and compressing your photo for faster upload...', 'info');
    try {
        preparedProfilePhoto = await prepareProfilePhoto(file);
        profilePhotoPreviewUrl = URL.createObjectURL(preparedProfilePhoto);
        profilePhotoPreview.src = profilePhotoPreviewUrl;
        profilePhotoPreview.hidden = false;
        showMessage(
            registrationMessage,
            `Photo ready (${Math.max(1, Math.round(preparedProfilePhoto.size / 1024))} KB).`,
            'info'
        );
    } catch (error) {
        console.error('Unable to prepare profile photo:', error);
        profilePhotoInput.value = '';
        showMessage(registrationMessage, error.message || 'Unable to prepare the profile photo.', 'error');
    } finally {
        profilePhotoInput.disabled = false;
        registerSubmit.disabled = false;
        registerSubmit.textContent = 'Request an Account';
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    loginMessage.textContent = '';
    loginMessage.className = 'auth-message';
    loginSubmit.disabled = true;
    loginSubmit.textContent = 'Signing in...';
    showMessage(loginMessage, 'Signing in...', 'info');
    let authenticatedUser = null;

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        authenticatedUser = user;
        showMessage(loginMessage, 'Signed in. Checking your profile...', 'info');
        const userDocRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            const profile = userDoc.data();
            if (profile.role !== 'admin'
                && !(profile.role === 'staff'
                    && profile.status === 'active'
                    && profile.department_approved === true
                    && departmentSlugs.has(profile.department))) {
                await signOut(auth);
                showMessage(
                    loginMessage,
                    'Your account is awaiting department access approval. Contact the system administrator.',
                    'error'
                );
                return;
            }
            sessionStorage.setItem('dams-login-notice', 'Login successful. Welcome to the dashboard.');
            window.location.href = 'assets/css/assets/css/dashboard.html';
        } else {
            await signOut(auth);
            showMessage(loginMessage, "User record not found. Please contact the system administrator.", 'error');
        }

    } catch (error) {
        console.error("Login Error:", error.code);
        if (authenticatedUser) {
            try {
                await signOut(auth);
            } catch (signOutError) {
                console.error('Unable to sign out after profile verification failed:', signOutError);
            }
        }
        const messages = {
            'auth/invalid-email': 'Enter a valid email address.',
            'auth/invalid-credential': 'Email or password is incorrect.',
            'auth/wrong-password': 'Email or password is incorrect.',
            'auth/user-not-found': 'No account was found for this email address.',
            'auth/too-many-requests': 'Too many sign-in attempts. Please wait and try again.',
            'auth/network-request-failed': 'Network error. Check your connection and try again.',
            'auth/configuration-not-found': 'Firebase Authentication is not set up for this project.',
            'auth/operation-not-allowed': 'Email/Password sign-in is disabled in Firebase Console.',
            'permission-denied': 'Sign-in succeeded, but Firestore rules do not allow this profile to be read.'
        };
        showMessage(
            loginMessage,
            error.code === 'unavailable' && authenticatedUser
                ? 'Sign-in succeeded, but Firebase could not reach Cloud Firestore to verify your profile. Check your connection and confirm a Firestore database exists for this project.'
                : messages[error.code] || `Unable to sign in (${error.code || 'unknown error'}). Check your details and try again.`,
            'error'
        );
    } finally {
        loginSubmit.disabled = false;
        loginSubmit.textContent = 'Sign In';
    }
});

registrationForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (registerSubmit.disabled) return;
    registrationMessage.textContent = '';
    registrationMessage.className = 'auth-message';

    const fullName = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim().toLowerCase();
    const jobTitle = document.getElementById('register-role').value.trim();
    const roleDepartments = {
        'Health Officer': 'health',
        'Education Officer': 'education',
        'Works & Infrastructure Officer': 'works',
        'Finance Officer': 'finance'
    };
    const department = roleDepartments[jobTitle] || 'district';
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const profilePhotoFile = profilePhotoInput.files[0];
    const profilePhoto = preparedProfilePhoto;

    if (profilePhotoFile && !profilePhoto) {
        showMessage(registrationMessage, 'Wait for the profile photo to finish preparing, or remove it to continue without a photo.', 'error');
        return;
    }
    if (profilePhotoFile && !profilePhotoTypes.has(profilePhotoFile.type)) {
        showMessage(registrationMessage, 'Choose a PNG, JPEG, or WebP profile photo.', 'error');
        return;
    }
    if (profilePhotoFile && profilePhotoFile.size > maxProfilePhotoBytes) {
        showMessage(registrationMessage, 'The profile photo must be 5 MB or smaller.', 'error');
        return;
    }
    if (password.length < 6) {
        showMessage(registrationMessage, 'Choose a password with at least 6 characters.', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showMessage(registrationMessage, 'Passwords do not match.', 'error');
        return;
    }

    registerSubmit.disabled = true;
    registerSubmit.textContent = 'Creating account...';
    profilePhotoInput.disabled = true;
    let createdUser = null;
    let uploadedPhotoRef = null;
    let photoUploaded = false;
    let photoUploadFailed = false;
    let profileSaved = false;
    let photoUploadProgress = 0;
    let registrationStep = 'create your account';
    const pendingTimer = window.setTimeout(() => {
        if (!registerSubmit.disabled) return;
        const message = registrationStep === 'upload your profile photo'
            ? `Optional photo upload is still in progress (${photoUploadProgress}%). If it remains at 0%, verify Firebase Storage is enabled and storage.rules is published. The upload will stop after 20 seconds.`
            : registrationStep === 'save your profile'
                ? 'Account created, but Firestore has not acknowledged the profile save. Check your connection, confirm a Firestore database exists, and verify its security rules. Do not retry yet; this account may already exist.'
                : `Still waiting for Firebase to ${registrationStep}. Check your connection and Firebase configuration.`;
        showMessage(registrationMessage, message, 'info');
    }, 15000);

    try {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        createdUser = credential.user;

        registrationStep = 'upload your profile photo';
        let profilePhotoUrl = '';
        if (profilePhoto) {
            registerSubmit.textContent = 'Uploading photo...';
            showMessage(
                registrationMessage,
                `Account created. Uploading optional photo (${Math.max(1, Math.round(profilePhoto.size / 1024))} KB)...`,
                'info'
            );
            uploadedPhotoRef = ref(storage, `profile-photos/${createdUser.uid}`);
            try {
                await uploadProfilePhoto(uploadedPhotoRef, profilePhoto, (progress) => {
                    photoUploadProgress = progress;
                    showMessage(
                        registrationMessage,
                        `Uploading optional photo (${Math.max(1, Math.round(profilePhoto.size / 1024))} KB): ${progress}%`,
                        'info'
                    );
                });
                photoUploaded = true;
                profilePhotoUrl = await getDownloadURL(uploadedPhotoRef);
            } catch (photoError) {
                console.error('Unable to upload optional profile photo:', photoError.code || photoError);
                photoUploadFailed = true;
                if (photoUploaded) {
                    try {
                        await deleteObject(uploadedPhotoRef);
                        photoUploaded = false;
                    } catch (cleanupError) {
                        console.error('Unable to remove the incomplete profile photo upload:', cleanupError);
                    }
                }
                showMessage(registrationMessage, 'Photo upload did not complete. Continuing registration without a photo.', 'info');
            }
        }

        registrationStep = 'save your profile';
        registerSubmit.textContent = 'Saving profile...';
        showMessage(registrationMessage, 'Account created. Saving your district profile...', 'info');
        const profile = {
            fullname: fullName,
            email,
            job_title: jobTitle,
            department,
            role: 'staff',
            status: 'pending',
            department_approved: false,
            created_at: serverTimestamp()
        };
        if (profilePhotoUrl) profile.profile_photo = profilePhotoUrl;
        await setDoc(doc(db, 'users', createdUser.uid), profile);
        profileSaved = true;

        registrationStep = 'sign you out';
        registerSubmit.textContent = 'Finishing registration...';
        showMessage(registrationMessage, 'Profile saved. Finishing registration...', 'info');
        await signOut(auth);
        registrationForm.reset();
        clearProfilePhotoPreview();
        document.getElementById('email').value = email;
        setRegistrationMode(false);
        showMessage(
            loginMessage,
            photoUploadFailed
                ? 'Registration request submitted without a profile photo. Department access remains disabled until an administrator reviews and approves your assignment.'
                : 'Registration request submitted. Department access remains disabled until an administrator reviews and approves your assignment.',
            'success'
        );
    } catch (error) {
        console.error('Registration Error:', error.code || error);
        let accountRemoved = false;
        if (createdUser && !profileSaved) {
            if (photoUploaded && uploadedPhotoRef) {
                try {
                    await deleteObject(uploadedPhotoRef);
                } catch (cleanupError) {
                    console.error('Unable to remove the incomplete profile photo upload:', cleanupError);
                }
            }
            try {
                await deleteUser(createdUser);
                createdUser = null;
                accountRemoved = true;
            } catch (cleanupError) {
                console.error('Unable to remove the incomplete authentication account:', cleanupError);
            }
        }
        if (createdUser) {
            registrationStep = 'sign out the new account';
            try {
                await signOut(auth);
            } catch (signOutError) {
                console.error('Unable to sign out after incomplete registration:', signOutError);
            }
            if (profileSaved) {
                showMessage(
                    registrationMessage,
                    'Your registration was saved, but sign-out failed. Reload the page before continuing.',
                    'error'
                );
            } else {
                showMessage(
                    registrationMessage,
                    `Your login was created, but registration did not finish. ${getRegistrationErrorMessage(error)} Contact the administrator before retrying.`,
                    'error'
                );
            }
        } else if (accountRemoved) {
            showMessage(
                registrationMessage,
                `${getRegistrationErrorMessage(error)} The incomplete account was removed; you can safely retry after correcting the issue.`,
                'error'
            );
        } else if (error.code === 'auth/email-already-in-use') {
            showMessage(registrationMessage, 'An account already exists for this email. Try signing in instead.', 'error');
        } else if (error.code === 'auth/weak-password') {
            showMessage(registrationMessage, 'Choose a stronger password with at least 6 characters.', 'error');
        } else if (error.code === 'auth/operation-not-allowed') {
            showMessage(
                registrationMessage,
                'Email/Password sign-up is disabled. Enable it in Firebase Console under Authentication > Sign-in method.',
                'error'
            );
        } else if (error.code === 'auth/configuration-not-found') {
            showMessage(
                registrationMessage,
                'Firebase Authentication is not set up for this project. In Firebase Console, open Authentication and select Get started, then enable Email/Password under Sign-in method.',
                'error'
            );
        } else if (error.code === 'auth/invalid-email') {
            showMessage(registrationMessage, 'Enter a valid email address.', 'error');
        } else {
            showMessage(registrationMessage, getRegistrationErrorMessage(error), 'error');
        }
    } finally {
        window.clearTimeout(pendingTimer);
        registerSubmit.disabled = false;
        registerSubmit.textContent = 'Request an Account';
        profilePhotoInput.disabled = false;
    }
});