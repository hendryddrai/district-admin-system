import { getProfilePhotoUrl } from '../../../supabase-storage.js';

function isProfilePhotoUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:'
            && url.hostname === 'firebasestorage.googleapis.com'
            && url.pathname.toLowerCase().includes('/o/profile-photos%2f');
    } catch {
        return false;
    }
}

function isSupabaseProfilePhotoPath(value) {
    return typeof value === 'string'
        && /^[A-Za-z0-9_-]+\/avatar$/.test(value);
}

function addProfilePhoto(avatar, url, initials) {
    const image = document.createElement('img');
    image.src = url;
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
        avatar.replaceChildren();
        avatar.textContent = initials;
    }, { once: true });
    avatar.replaceChildren(image);
}

export function createStaffAvatar(name, department, photoReference) {
    const avatar = document.createElement('div');
    avatar.className = `staff-avatar ${department || 'district'}`;
    avatar.setAttribute('aria-hidden', 'true');

    const initials = (name || '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');

    avatar.textContent = initials;

    if (isProfilePhotoUrl(photoReference)) {
        addProfilePhoto(avatar, photoReference, initials);
    } else if (isSupabaseProfilePhotoPath(photoReference)) {
        getProfilePhotoUrl(photoReference).then((url) => {
            if (avatar.isConnected) addProfilePhoto(avatar, url, initials);
        }).catch((error) => {
            console.error('Unable to load staff profile photo from Supabase Storage:', error);
        });
    }

    return avatar;
}
