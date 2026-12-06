import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { auth, getMediaApiUrl } from './firebase-config.js';

const profilePhotoPathPattern = /^([A-Za-z0-9_-]{1,128})\/avatar$/;
const allowedProfilePhotoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const profilePhotoUrls = new Map();
const profilePhotoRequests = new Map();

function getProfileUserId(path) {
    const match = typeof path === 'string' ? path.match(profilePhotoPathPattern) : null;
    if (!match) throw new Error('The profile photo reference is invalid.');
    return match[1];
}

async function getCurrentUserToken(userId) {
    const user = auth.currentUser;
    if (!user || user.uid !== userId) {
        throw new Error('Sign in as the profile owner before changing profile photos.');
    }
    return user.getIdToken();
}

async function getResponseError(response) {
    const result = await response.json().catch(() => null);
    return result?.error || `The media service returned HTTP ${response.status}.`;
}

function invalidateProfilePhoto(path) {
    const cachedUrl = profilePhotoUrls.get(path);
    if (cachedUrl) URL.revokeObjectURL(cachedUrl);
    profilePhotoUrls.delete(path);
}

function clearProfilePhotoCache() {
    for (const url of profilePhotoUrls.values()) URL.revokeObjectURL(url);
    profilePhotoUrls.clear();
    profilePhotoRequests.clear();
}

onAuthStateChanged(auth, clearProfilePhotoCache);

export async function uploadProfilePhoto(userId, photo) {
    const path = `${userId}/avatar`;
    const token = await getCurrentUserToken(userId);
    const response = await fetch(getMediaApiUrl(`/profile/${encodeURIComponent(userId)}`), {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': photo.type
        },
        body: photo
    });
    if (!response.ok) throw new Error(await getResponseError(response));
    invalidateProfilePhoto(path);
    return path;
}

export async function deleteProfilePhoto(path) {
    const userId = getProfileUserId(path);
    const token = await getCurrentUserToken(userId);
    const response = await fetch(getMediaApiUrl(`/profile/${encodeURIComponent(userId)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error(await getResponseError(response));
    invalidateProfilePhoto(path);
}

export async function getProfilePhotoUrl(path) {
    const userId = getProfileUserId(path);
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Sign in to view staff profile photos.');

    const cachedUrl = profilePhotoUrls.get(path);
    if (cachedUrl) return cachedUrl;

    const pendingRequest = profilePhotoRequests.get(path);
    if (pendingRequest) return pendingRequest;

    const request = (async () => {
        const token = await currentUser.getIdToken();
        const response = await fetch(getMediaApiUrl(`/profile/${encodeURIComponent(userId)}`), {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) throw new Error(await getResponseError(response));

        const photo = await response.blob();
        if (!allowedProfilePhotoTypes.has(photo.type)) {
            throw new Error('The media service returned an unsupported profile photo.');
        }

        const url = URL.createObjectURL(photo);
        if (auth.currentUser?.uid !== currentUser.uid) {
            URL.revokeObjectURL(url);
            throw new Error('Your sign-in changed while the photo was loading.');
        }

        profilePhotoUrls.set(path, url);
        return url;
    })();
    profilePhotoRequests.set(path, request);

    try {
        return await request;
    } finally {
        profilePhotoRequests.delete(path);
    }
}
