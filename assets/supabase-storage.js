import { auth } from './firebase-config.js';

export const supabaseUrl = 'https://lqeytpwcgbqkutvlxwhp.supabase.co';
export const supabasePublishableKey = '';
export const profilePhotoBucketName = 'profile-photos';
export const landingGalleryBucketName = 'Uploads';
const signedUrlLifetimeSeconds = 15 * 60;
let supabaseClientPromise;
const signedUrlCache = new Map();
const signedUrlRequests = new Map();

async function getStorage() {
    if (!supabaseUrl || !supabasePublishableKey) {
        throw new Error('Set the Supabase project URL and publishable key in assets/supabase-storage.js.');
    }

    if (!supabaseClientPromise) {
        supabaseClientPromise = import("https://esm.sh/@supabase/supabase-js@2")
            .then(({ createClient }) => createClient(supabaseUrl, supabasePublishableKey, {
                accessToken: async () => {
                    const user = auth.currentUser;
                    if (!user) {
                        throw new Error('Sign in with Firebase before accessing profile photo storage.');
                    }
                    return user.getIdToken();
                },
                auth: {
                    autoRefreshToken: false,
                    detectSessionInUrl: false,
                    persistSession: false
                }
            }))
            .catch((error) => {
                supabaseClientPromise = null;
                throw error;
            });
    }

    const client = await supabaseClientPromise;
    return client.storage.from(profilePhotoBucketName);
}

export async function uploadProfilePhoto(userId, photo) {
    const path = `${userId}/avatar`;
    const storage = await getStorage();
    const { error } = await storage.upload(path, photo, {
        cacheControl: '0',
        contentType: photo.type,
        upsert: true
    });
    if (error) throw error;
    signedUrlCache.delete(path);
    return path;
}

export async function deleteProfilePhoto(path) {
    const storage = await getStorage();
    const { error } = await storage.remove([path]);
    if (error) throw error;
}

export async function getProfilePhotoUrl(path) {
    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt > Date.now()) return cached.url;

    const pendingRequest = signedUrlRequests.get(path);
    if (pendingRequest) return pendingRequest;

    const request = (async () => {
        const storage = await getStorage();
        const { data, error } = await storage.createSignedUrl(path, signedUrlLifetimeSeconds);
        if (error) throw error;
        if (!data || !data.signedUrl) {
            throw new Error('Supabase did not return a signed profile photo URL.');
        }

        signedUrlCache.set(path, {
            url: data.signedUrl,
            expiresAt: Date.now() + (signedUrlLifetimeSeconds - 30) * 1000
        });
        return data.signedUrl;
    })();
    signedUrlRequests.set(path, request);

    try {
        return await request;
    } finally {
        signedUrlRequests.delete(path);
    }
}
