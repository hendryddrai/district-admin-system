import { app, db } from './firebase-config.js';
import {
    deleteObject,
    getDownloadURL,
    getStorage,
    ref,
    uploadBytes
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js';
import {
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const storage = getStorage(app);
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maximumImageSize = 5 * 1024 * 1024;
const maximumCaptionLength = 160;

export function subscribeToLandingSlides(onSlides, onError) {
    let latestSnapshot = 0;
    const slidesQuery = query(collection(db, 'landing_slides'), orderBy('created_at', 'desc'));

    return onSnapshot(slidesQuery, async (snapshot) => {
        const snapshotVersion = ++latestSnapshot;
        const slides = await Promise.all(snapshot.docs.map(async (slideSnapshot) => {
            const data = slideSnapshot.data();
            const storagePath = `landing-slides/${slideSnapshot.id}`;
            if (data.storage_path !== storagePath || typeof data.caption !== 'string') {
                console.error(`Landing slide ${slideSnapshot.id} has invalid metadata.`);
                return null;
            }

            try {
                const imageUrl = await getDownloadURL(ref(storage, storagePath));
                return {
                    id: slideSnapshot.id,
                    storagePath,
                    caption: data.caption,
                    imageUrl
                };
            } catch (error) {
                console.error(`Unable to load landing slide ${slideSnapshot.id}:`, error);
                return {
                    id: slideSnapshot.id,
                    storagePath,
                    caption: data.caption,
                    imageUrl: ''
                };
            }
        }));

        if (snapshotVersion === latestSnapshot) {
            onSlides(slides.filter(Boolean));
        }
    }, onError);
}

export async function uploadLandingSlide(file, caption) {
    if (!file || !allowedImageTypes.has(file.type)) {
        throw new Error('Choose a JPEG, PNG, or WebP photo.');
    }
    if (file.size > maximumImageSize) {
        throw new Error('Photos must be 5 MB or smaller.');
    }
    if (typeof caption !== 'string' || !caption.trim() || caption.trim().length > maximumCaptionLength) {
        throw new Error(`Add a caption of up to ${maximumCaptionLength} characters.`);
    }
    const slideDocument = doc(collection(db, 'landing_slides'));
    const storagePath = `landing-slides/${slideDocument.id}`;
    const imageRef = ref(storage, storagePath);
    await uploadBytes(imageRef, file, {
        contentType: file.type,
        cacheControl: 'public,max-age=3600'
    });

    try {
        await setDoc(slideDocument, {
            storage_path: storagePath,
            caption: caption.trim(),
            created_at: serverTimestamp()
        });
    } catch (error) {
        try {
            await deleteObject(imageRef);
        } catch (cleanupError) {
            console.error('Unable to remove the uploaded photo after its gallery record failed to save:', cleanupError);
        }
        throw error;
    }
}

export async function deleteLandingSlide(slide) {
    if (!slide || slide.storagePath !== `landing-slides/${slide.id}`) {
        throw new Error('The selected landing photo has invalid storage details.');
    }

    try {
        await deleteObject(ref(storage, slide.storagePath));
    } catch (error) {
        if (error.code !== 'storage/object-not-found') throw error;
    }
    await deleteDoc(doc(db, 'landing_slides', slide.id));
}
