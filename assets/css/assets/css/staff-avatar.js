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

export function createStaffAvatar(name, department, photoUrl) {
    const avatar = document.createElement('div');
    avatar.className = `staff-avatar ${department || 'district'}`;
    avatar.setAttribute('aria-hidden', 'true');

    const initials = (name || '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');

    if (isProfilePhotoUrl(photoUrl)) {
        const image = document.createElement('img');
        image.src = photoUrl;
        image.alt = '';
        image.loading = 'lazy';
        image.referrerPolicy = 'no-referrer';
        image.addEventListener('error', () => {
            avatar.replaceChildren();
            avatar.textContent = initials;
        }, { once: true });
        avatar.append(image);
    } else {
        avatar.textContent = initials;
    }

    return avatar;
}
