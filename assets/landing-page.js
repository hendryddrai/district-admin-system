import './css/assets/css/branding.js';
import './site-search.js';
import './district-contacts.js';
import { loadLandingDepartmentPhotos, subscribeToLandingSlides } from './landing-gallery.js';

const gallerySection = document.getElementById('district-gallery');
const galleryCarousel = document.getElementById('gallery-showcase');
const galleryImage = document.getElementById('gallery-image');
const galleryCaption = document.getElementById('gallery-caption');
const galleryCounter = document.getElementById('gallery-counter');
const galleryDots = document.getElementById('gallery-dots');
const galleryAnnouncement = document.getElementById('gallery-announcement');
const previousButton = document.getElementById('gallery-previous');
const nextButton = document.getElementById('gallery-next');
const pauseButton = document.getElementById('gallery-pause');
const reducedMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const departmentCards = new Map(
    [...document.querySelectorAll('[data-department-card]')]
        .map((card) => [card.dataset.departmentCard, card])
);

let slides = [];
let currentIndex = 0;
let autoplayTimer = null;
let pausedByUser = reducedMotionPreference.matches;
let pausedForInteraction = false;

function updatePauseButton() {
    pauseButton.textContent = pausedByUser ? 'Play' : 'Pause';
    pauseButton.setAttribute('aria-label', pausedByUser ? 'Play slideshow' : 'Pause slideshow');
    pauseButton.setAttribute('aria-pressed', String(pausedByUser));
}

function syncAutoplay() {
    window.clearInterval(autoplayTimer);
    autoplayTimer = null;

    pauseButton.hidden = slides.length < 2 || reducedMotionPreference.matches;
    if (slides.length > 1
        && !pausedByUser
        && !pausedForInteraction
        && !reducedMotionPreference.matches
        && !document.hidden) {
        autoplayTimer = window.setInterval(() => showSlide(currentIndex + 1), 6500);
    }

    updatePauseButton();
}

function updateSlide(announce = false) {
    const slide = slides[currentIndex];
    if (!slide) return;

    galleryImage.src = slide.imageUrl;
    galleryImage.alt = slide.caption;
    galleryCaption.textContent = slide.caption;
    galleryCounter.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    galleryDots.querySelectorAll('.gallery-dot').forEach((dot, index) => {
        dot.setAttribute('aria-current', String(index === currentIndex));
    });

    if (announce) {
        galleryAnnouncement.textContent = `Photo ${currentIndex + 1} of ${slides.length}: ${slide.caption}`;
    }
}

function showSlide(index, announce = false) {
    if (slides.length === 0) return;
    currentIndex = (index + slides.length) % slides.length;
    updateSlide(announce);
}

function renderGallery(nextSlides) {
    const previousSlideId = slides[currentIndex]?.id;
    slides = nextSlides.filter((slide) => slide.imageUrl);
    gallerySection.hidden = slides.length === 0;

    if (slides.length === 0) {
        galleryDots.replaceChildren();
        syncAutoplay();
        return;
    }

    const preservedIndex = slides.findIndex((slide) => slide.id === previousSlideId);
    currentIndex = preservedIndex >= 0 ? preservedIndex : 0;
    galleryDots.replaceChildren(...slides.map((slide, index) => {
        const dot = document.createElement('button');
        dot.className = 'gallery-dot';
        dot.type = 'button';
        dot.setAttribute('aria-label', `Show photo ${index + 1}: ${slide.caption}`);
        dot.addEventListener('click', () => showSlide(index, true));
        return dot;
    }));

    const hasMultipleSlides = slides.length > 1;
    previousButton.hidden = !hasMultipleSlides;
    nextButton.hidden = !hasMultipleSlides;
    pauseButton.hidden = !hasMultipleSlides;
    updateSlide();
    syncAutoplay();
}

async function applyDepartmentCardPhotos() {
    const departmentPhotos = await loadLandingDepartmentPhotos();
    departmentPhotos.forEach(({ slug, label, imageUrl }) => {
        if (!imageUrl) return;

        const card = departmentCards.get(slug);
        const symbol = card?.querySelector('.department-symbol');
        if (!card || !symbol) {
            console.error(`The ${label} department card is missing its photo container.`);
            return;
        }

        const image = new Image();
        image.className = 'department-photo';
        image.alt = '';
        image.addEventListener('load', () => {
            symbol.replaceChildren(image);
            card.classList.add('has-photo');
        }, { once: true });
        image.addEventListener('error', () => {
            console.error(`Unable to load the ${label} department photo.`);
        }, { once: true });
        image.src = imageUrl;
    });
}

previousButton.addEventListener('click', () => showSlide(currentIndex - 1, true));
nextButton.addEventListener('click', () => showSlide(currentIndex + 1, true));
pauseButton.addEventListener('click', () => {
    pausedByUser = !pausedByUser;
    syncAutoplay();
});

galleryCarousel.addEventListener('mouseenter', () => {
    pausedForInteraction = true;
    syncAutoplay();
});
galleryCarousel.addEventListener('mouseleave', () => {
    pausedForInteraction = false;
    syncAutoplay();
});
galleryCarousel.addEventListener('focusin', () => {
    pausedForInteraction = true;
    syncAutoplay();
});
galleryCarousel.addEventListener('focusout', (event) => {
    if (!galleryCarousel.contains(event.relatedTarget)) {
        pausedForInteraction = false;
        syncAutoplay();
    }
});
document.addEventListener('visibilitychange', syncAutoplay);
reducedMotionPreference.addEventListener('change', syncAutoplay);

subscribeToLandingSlides(renderGallery, (error) => {
    console.error('Unable to load district photos for the public landing page:', error);
});
void applyDepartmentCardPhotos().catch((error) => {
    console.error('Unable to load department card photos for the public landing page:', error);
});
