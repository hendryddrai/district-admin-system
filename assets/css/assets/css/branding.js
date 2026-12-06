import { db } from '../../../firebase-config.js';
import { doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const logoPattern = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

document.querySelectorAll('.sidebar-brand').forEach((brand) => {
    const homeLink = document.createElement('a');
    homeLink.className = brand.className;
    homeLink.href = '../../../../index.html';
    homeLink.setAttribute('aria-label', 'District Administration portal home');
    homeLink.append(...brand.childNodes);
    brand.replaceWith(homeLink);
});

export function isValidLogo(logo) {
    return typeof logo === 'string' && logo.length <= 700000 && logoPattern.test(logo);
}

function applyLogo(logo) {
    document.querySelectorAll('.sidebar-brand, .brand-mark').forEach((brand) => {
        const existingLogo = brand.querySelector('[data-brand-logo]');
        const isLandingBrand = brand.classList.contains('brand-mark');
        if (!logo) {
            existingLogo?.remove();
            brand.classList.remove('has-logo');
            if (isLandingBrand) brand.querySelector('svg')?.removeAttribute('hidden');
            return;
        }

        const image = existingLogo || document.createElement('img');
        image.dataset.brandLogo = '';
        image.className = isLandingBrand ? 'landing-brand-logo' : 'sidebar-brand-logo';
        image.alt = '';
        image.src = logo;
        if (!existingLogo) brand.insertBefore(image, brand.firstChild);
        brand.classList.add('has-logo');
        if (isLandingBrand) brand.querySelector('svg')?.setAttribute('hidden', '');
    });
}

onSnapshot(doc(db, 'settings', 'branding'), (snapshot) => {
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
