import { auth, getMediaApiUrl } from './firebase-config.js';

export const MAX_LANDING_SLIDES = 5;
export const LANDING_DEPARTMENT_CARDS = [
    { slug: 'health', label: 'Health' },
    { slug: 'education', label: 'Education' },
    { slug: 'works', label: 'Works & Infrastructure' },
    { slug: 'finance', label: 'Finance & Planning' }
];

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const departmentPhotoSlugs = new Set(LANDING_DEPARTMENT_CARDS.map(({ slug }) => slug));
const maximumInputSize = 5 * 1024 * 1024;
const maximumImageDataLength = 600000;
const maximumImageDimension = 1600;
const maximumCaptionLength = 160;
const encodedImagePattern = /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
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
        throw new Error('The photo could not be compressed enough for upload. Choose a smaller image.');
    } finally {
        bitmap.close();
    }
}

async function callMediaApi(path, method, body, token) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(getMediaApiUrl(path), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(result?.error || `The media service returned HTTP ${response.status}.`);
    }
    return result;
}

async function loadSlides() {
    const result = await callMediaApi('/gallery', 'GET');
    if (!Array.isArray(result?.slides)) {
        throw new Error('The gallery service returned an invalid photo list.');
    }

    return result.slides.map((slide) => {
        if (typeof slide.id !== 'string'
            || typeof slide.caption !== 'string'
            || !slide.caption.trim()) {
            throw new Error('The gallery service returned invalid photo details.');
        }

        return {
            id: slide.id,
            caption: slide.caption,
            imageUrl: getMediaApiUrl(`/gallery/${encodeURIComponent(slide.id)}/image`)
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
        throw new Error('Sign in as an administrator before changing public landing page photos.');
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

    await callMediaApi('/gallery', 'POST', {
        image_data: imageData,
        caption: caption.trim()
    }, await getAdminToken());
    await refreshSubscribedGalleries();
}

export async function deleteLandingSlide(slide) {
    if (!slide || typeof slide.id !== 'string' || !slide.id) {
        throw new Error('The selected landing photo has invalid details.');
    }

    const result = await callMediaApi(
        `/gallery/${encodeURIComponent(slide.id)}`,
        'DELETE',
        null,
        await getAdminToken()
    );
    await refreshSubscribedGalleries();
    return result;
}

export async function loadLandingDepartmentPhotos() {
    const result = await callMediaApi('/department-photos', 'GET');
    if (!Array.isArray(result?.photos)) {
        throw new Error('The media service returned an invalid department photo list.');
    }

    const savedDepartments = new Set();
    result.photos.forEach((photo) => {
        if (!photo || !departmentPhotoSlugs.has(photo.department)) {
            throw new Error('The media service returned an invalid department photo.');
        }
        savedDepartments.add(photo.department);
    });

    return LANDING_DEPARTMENT_CARDS.map(({ slug, label }) => ({
        slug,
        label,
        imageUrl: savedDepartments.has(slug)
            ? getMediaApiUrl(`/department-photos/${slug}/image`)
            : ''
    }));
}

export async function uploadLandingDepartmentPhoto(department, file) {
    if (!departmentPhotoSlugs.has(department)) {
        throw new Error('Choose a valid department card.');
    }
    if (!file || !allowedImageTypes.has(file.type)) {
        throw new Error('Choose a JPEG, PNG, or WebP photo.');
    }
    if (file.size === 0 || file.size > maximumInputSize) {
        throw new Error('Choose a photo larger than 0 bytes and no larger than 5 MB.');
    }

    const imageData = await compressLandingPhoto(file);
    if (!encodedImagePattern.test(imageData)) {
        throw new Error('The compressed photo has an unsupported format.');
    }

    await callMediaApi(
        `/department-photos/${department}`,
        'PUT',
        { image_data: imageData },
        await getAdminToken()
    );
}

export async function deleteLandingDepartmentPhoto(department) {
    if (!departmentPhotoSlugs.has(department)) {
        throw new Error('Choose a valid department card.');
    }

    await callMediaApi(
        `/department-photos/${department}`,
        'DELETE',
        null,
        await getAdminToken()
    );
}
