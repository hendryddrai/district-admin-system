import { db } from './firebase-config.js';
import {
    collection,
    deleteDoc,
    doc,
    limit,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

export const MAX_LANDING_SLIDES = 5;

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maximumInputSize = 5 * 1024 * 1024;
const maximumImageDataLength = 600000;
const maximumImageDimension = 1600;
const maximumCaptionLength = 160;
const encodedImagePattern = /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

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

export function subscribeToLandingSlides(onSlides, onError) {
    const slidesQuery = query(
        collection(db, 'landing_slides'),
        orderBy('created_at', 'desc'),
        limit(MAX_LANDING_SLIDES)
    );

    return onSnapshot(slidesQuery, (snapshot) => {
        const slides = snapshot.docs.map((slideSnapshot) => {
            const data = slideSnapshot.data();
            if (typeof data.caption !== 'string'
                || typeof data.image_data !== 'string'
                || data.image_data.length > maximumImageDataLength
                || !encodedImagePattern.test(data.image_data)) {
                console.error(`Landing slide ${slideSnapshot.id} has invalid image data or caption.`);
                return {
                    id: slideSnapshot.id,
                    caption: typeof data.caption === 'string' ? data.caption : 'District photo',
                    imageUrl: ''
                };
            }

            return {
                id: slideSnapshot.id,
                caption: data.caption,
                imageUrl: data.image_data
            };
        });

        onSlides(slides);
    }, onError);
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
    const slideDocument = doc(collection(db, 'landing_slides'));
    await setDoc(slideDocument, {
        image_data: imageData,
        caption: caption.trim(),
        created_at: serverTimestamp()
    });
}

export async function deleteLandingSlide(slide) {
    if (!slide || typeof slide.id !== 'string' || !slide.id) {
        throw new Error('The selected landing photo has invalid details.');
    }
    await deleteDoc(doc(db, 'landing_slides', slide.id));
}
