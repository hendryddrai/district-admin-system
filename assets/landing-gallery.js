import { auth } from './firebase-config.js';
import {
    landingGalleryBucketName,
    supabasePublishableKey,
    supabaseUrl
} from './supabase-storage.js';

export const MAX_LANDING_SLIDES = 5;

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maximumInputSize = 5 * 1024 * 1024;
const maximumImageDataLength = 600000;
const maximumImageDimension = 1600;
const maximumCaptionLength = 160;
const encodedImagePattern = /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const objectPathPattern = /^landing-slides\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|webp)$/i;
const activeRefreshers = new Set();

function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('The photo could not be compressed.'));
        }, type, quality);
    });
}

function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => {
            if (typeof reader.result !== 'string') {
                reject(new Error('The compressed photo could not be read.'));
                return;
            }
            resolve(reader.result);
        });
        reader.addEventListener('error', () => reject(reader.error || new Error('The compressed photo could not be read.')));
        reader.readAsDataURL(blob);
    });
}

export async function compressLandingPhoto(file) {
    const bitmap = await createImageBitmap(file);
    try {
        let scale = Math.min(1, maximumImageDimension / Math.max(bitmap.width, bitmap.height));
        for (let attempt = 0; attempt < 5; attempt++) {
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext('2d');
            if (!context) throw new Error('The browser could not prepare the photo.');

            context.fillStyle = '#fff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

            for (const type of ['image/webp', 'image/jpeg']) {
                for (const quality of [0.82, 0.7, 0.58, 0.46, 0.36]) {
                    const blob = await canvasToBlob(canvas, type, quality);
                    if (blob.type !== type) break;

                    const imageData = await readBlobAsDataUrl(blob);
                    if (imageData.length <= maximumImageDataLength) return imageData;
                }
            }
            scale *= 0.75;
        }
        throw new Error('The photo could not be compressed enough for the gallery. Choose a smaller image.');
    } finally {
        bitmap.close();
    }
}

function getGalleryApiUrl() {
    if (!supabaseUrl || !supabasePublishableKey) {
        throw new Error('Set the Supabase project URL and publishable key in assets/supabase-storage.js.');
    }
    return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/landing-gallery`;
}

async function callGalleryApi(method, body, token) {
    const headers = { apikey: supabasePublishableKey };
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(getGalleryApiUrl(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(result?.error || `The gallery service returned HTTP ${response.status}.`);
    }
    return result;
}

function getPublicImageUrl(objectPath) {
    const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
    return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${encodeURIComponent(landingGalleryBucketName)}/${encodedPath}`;
}

async function loadSlides() {
    const result = await callGalleryApi('GET');
    if (!Array.isArray(result?.slides)) {
        throw new Error('The gallery service returned an invalid photo list.');
    }

    return result.slides.map((slide) => {
        if (typeof slide.id !== 'string'
            || typeof slide.caption !== 'string'
            || !slide.caption.trim()
            || !objectPathPattern.test(slide.object_path)) {
            throw new Error('The gallery service returned invalid photo details.');
        }

        return {
            id: slide.id,
            caption: slide.caption,
            imageUrl: getPublicImageUrl(slide.object_path)
        };
    });
}

export function subscribeToLandingSlides(onSlides, onError) {
    let active = true;
    let requestInProgress = false;

    const refresh = async () => {
        if (!active || requestInProgress) return;
        requestInProgress = true;
        try {
            const slides = await loadSlides();
            if (active) onSlides(slides);
        } catch (error) {
            if (active) onError(error);
        } finally {
            requestInProgress = false;
        }
    };

    activeRefreshers.add(refresh);
    void refresh();
    const refreshTimer = window.setInterval(refresh, 30000);

    return () => {
        active = false;
        window.clearInterval(refreshTimer);
        activeRefreshers.delete(refresh);
    };
}

async function refreshSubscribedGalleries() {
    await Promise.all([...activeRefreshers].map((refresh) => refresh()));
}

async function getAdminToken() {
    if (!auth.currentUser) {
        throw new Error('Sign in as an administrator before changing landing page photos.');
    }
    return auth.currentUser.getIdToken();
}

export async function uploadLandingSlide(file, caption) {
    if (!file || !allowedImageTypes.has(file.type)) {
        throw new Error('Choose a JPEG, PNG, or WebP photo.');
    }
    if (file.size === 0 || file.size > maximumInputSize) {
        throw new Error('Choose a photo larger than 0 bytes and no larger than 5 MB.');
    }
    if (typeof caption !== 'string' || !caption.trim() || caption.trim().length > maximumCaptionLength) {
        throw new Error(`Add a caption of up to ${maximumCaptionLength} characters.`);
    }

    const imageData = await compressLandingPhoto(file);
    if (!encodedImagePattern.test(imageData)) {
        throw new Error('The compressed photo has an unsupported format.');
    }

    await callGalleryApi('POST', {
        image_data: imageData,
        caption: caption.trim()
    }, await getAdminToken());
    await refreshSubscribedGalleries();
}

export async function deleteLandingSlide(slide) {
    if (!slide || typeof slide.id !== 'string' || !slide.id) {
        throw new Error('The selected landing photo has invalid details.');
    }

    const result = await callGalleryApi('DELETE', { id: slide.id }, await getAdminToken());
    await refreshSubscribedGalleries();
    return result;
}
