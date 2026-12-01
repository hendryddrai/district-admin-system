import { auth, db } from '../../../firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const logoPattern = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
let stopWatchingBranding = null;

export function isValidLogo(logo) {
    return typeof logo === 'string' && logo.length <= 700000 && logoPattern.test(logo);
}

function applyLogo(logo) {
    document.querySelectorAll('.sidebar-brand').forEach((brand) => {
        const existingLogo = brand.querySelector('[data-brand-logo]');
        if (!logo) {
            existingLogo?.remove();
            brand.classList.remove('has-logo');
            return;
        }

        const image = existingLogo || document.createElement('img');
        image.dataset.brandLogo = '';
        image.className = 'sidebar-brand-logo';
        image.alt = '';
        image.src = logo;
        if (!existingLogo) brand.insertBefore(image, brand.firstChild);
        brand.classList.add('has-logo');
    });
}

onAuthStateChanged(auth, (user) => {
    if (stopWatchingBranding) {
        stopWatchingBranding();
        stopWatchingBranding = null;
    }
    if (!user) {
        applyLogo('');
        return;
    }

    stopWatchingBranding = onSnapshot(doc(db, 'settings', 'branding'), (snapshot) => {
        const logo = snapshot.exists() ? snapshot.data().logo : '';
        if (isValidLogo(logo)) {
            applyLogo(logo);
        } else {
            if (logo) console.error('District logo setting has an unsupported image format.');
            applyLogo('');
        }
    }, (error) => {
        console.error('Unable to load district logo:', error);
    });
});
