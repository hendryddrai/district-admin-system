import { neon } from '@neondatabase/serverless';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const firebaseProjectId = 'dams-b3e97';
const firebaseIssuer = `https://securetoken.google.com/${firebaseProjectId}`;
const firebaseJwks = createRemoteJWKSet(new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
));
const maxGalleryImageDataLength = 600000;
const maxGalleryRequestBytes = 650000;
const maxProfilePhotoBytes = 5 * 1024 * 1024;
const galleryImagePattern = /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const allowedProfilePhotoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const departmentPhotoSlugs = new Set(['health', 'education', 'works', 'finance']);
const userIdPattern = /^[A-Za-z0-9_-]{1,128}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'X-Content-Type-Options': 'nosniff'
};

class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            ...corsHeaders,
            'Cache-Control': 'no-store',
            'Content-Type': 'application/json'
        }
    });
}

function getSql(env) {
    if (!env.NEON_DATABASE_URL) throw new Error('NEON_DATABASE_URL is not configured.');
    return neon(env.NEON_DATABASE_URL);
}

async function authenticate(request) {
    const token = request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new ApiError(401, 'Sign in to access this photo.');

    try {
        const { payload } = await jwtVerify(token, firebaseJwks, {
            algorithms: ['RS256'],
            audience: firebaseProjectId,
            issuer: firebaseIssuer
        });
        if (typeof payload.sub !== 'string' || !userIdPattern.test(payload.sub)) {
            throw new Error('Invalid Firebase user ID.');
        }
        return { uid: payload.sub, token };
    } catch {
        throw new ApiError(401, 'Your Firebase session is invalid or expired. Sign in again.');
    }
}

async function requireAdministrator(identity) {
    const profileUrl = new URL(
        `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/users/${encodeURIComponent(identity.uid)}`
    );
    const response = await fetch(profileUrl, {
        headers: { Authorization: `Bearer ${identity.token}` }
    });

    if (response.status === 401) {
        throw new ApiError(401, 'Your Firebase session is invalid or expired. Sign in again.');
    }
    if (response.status === 403 || response.status === 404) {
        throw new ApiError(403, 'Administrator access is required to manage public landing page media.');
    }
    if (!response.ok) {
        throw new ApiError(502, 'The administrator profile could not be verified.');
    }

    const profile = await response.json();
    if (profile.fields?.role?.stringValue !== 'admin') {
        throw new ApiError(403, 'Administrator access is required to manage public landing page media.');
    }
}

function hasExpectedImageSignature(image, contentType) {
    if (contentType === 'image/jpeg') {
        return image.length >= 3
            && image[0] === 0xff
            && image[1] === 0xd8
            && image[2] === 0xff;
    }
    if (contentType === 'image/png') {
        const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
        return image.length >= signature.length
            && signature.every((byte, index) => image[index] === byte);
    }
    return contentType === 'image/webp'
        && image.length >= 12
        && new TextDecoder().decode(image.subarray(0, 4)) === 'RIFF'
        && new TextDecoder().decode(image.subarray(8, 12)) === 'WEBP';
}

function decodeBase64(value) {
    let binary;
    try {
        binary = atob(value);
    } catch {
        throw new ApiError(400, 'The photo data is invalid.');
    }

    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    if (encodeBase64(bytes) !== value) {
        throw new ApiError(400, 'The photo data is invalid.');
    }
    return bytes;
}

function encodeBase64(bytes) {
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
}

async function readJson(request) {
    const contentLength = Number(request.headers.get('content-length'));
    if (contentLength > maxGalleryRequestBytes) {
        throw new ApiError(413, 'The upload request is too large.');
    }

    const body = await request.arrayBuffer();
    if (body.byteLength > maxGalleryRequestBytes) {
        throw new ApiError(413, 'The upload request is too large.');
    }

    try {
        const value = JSON.parse(new TextDecoder().decode(body));
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            throw new Error('Expected an object.');
        }
        return value;
    } catch {
        throw new ApiError(400, 'The request body must be valid JSON.');
    }
}

async function listLandingSlides(env) {
    const sql = getSql(env);
    const slides = await sql`
        SELECT id, caption
        FROM public.landing_slides
        WHERE image_data IS NOT NULL
        ORDER BY created_at DESC
        LIMIT 5
    `;
    return jsonResponse({ slides });
}

async function sendLandingImage(env, slideId) {
    if (!uuidPattern.test(slideId)) throw new ApiError(400, 'The selected photo ID is invalid.');

    const sql = getSql(env);
    const rows = await sql`
        SELECT image_data, image_type
        FROM public.landing_slides
        WHERE id = ${slideId}::uuid
          AND image_data IS NOT NULL
        LIMIT 1
    `;
    if (!rows[0]) throw new ApiError(404, 'The landing page photo was not found.');

    const image = decodeBase64(rows[0].image_data);
    return new Response(image, {
        status: 200,
        headers: {
            ...corsHeaders,
            'Cache-Control': 'public, max-age=60',
            'Content-Type': rows[0].image_type
        }
    });
}

async function createLandingSlide(request, env) {
    const identity = await authenticate(request);
    await requireAdministrator(identity);

    const payload = await readJson(request);
    const caption = typeof payload.caption === 'string' ? payload.caption.trim() : '';
    const imageData = typeof payload.image_data === 'string' ? payload.image_data : '';
    if (!caption || caption.length > 160) {
        throw new ApiError(400, 'Add a caption of up to 160 characters.');
    }
    if (imageData.length > maxGalleryImageDataLength) {
        throw new ApiError(413, 'The compressed photo is too large.');
    }

    const match = imageData.match(galleryImagePattern);
    if (!match) throw new ApiError(400, 'Choose a JPEG or WebP photo.');
    const image = decodeBase64(match[2]);
    if (image.length === 0 || !hasExpectedImageSignature(image, match[1])) {
        throw new ApiError(400, 'The compressed photo does not match its image format.');
    }

    try {
        const sql = getSql(env);
        const rows = await sql`
            SELECT id, caption
            FROM public.create_landing_slide(${caption}, ${match[2]}, ${match[1]})
        `;
        return jsonResponse({ slide: rows[0] }, 201);
    } catch (error) {
        if (error instanceof ApiError) throw error;
        if (error instanceof Error && error.message.includes('five photos')) {
            throw new ApiError(409, 'The slideshow already has five photos. Remove a photo before adding another.');
        }
        console.error('Unable to save slideshow photo in Neon.');
        throw new ApiError(500, 'The photo could not be saved in Neon.');
    }
}

async function removeLandingSlide(request, env, slideId) {
    const identity = await authenticate(request);
    await requireAdministrator(identity);
    if (!uuidPattern.test(slideId)) throw new ApiError(400, 'The selected photo ID is invalid.');

    const sql = getSql(env);
    const rows = await sql`
        DELETE FROM public.landing_slides
        WHERE id = ${slideId}::uuid
          AND image_data IS NOT NULL
        RETURNING id
    `;
    if (!rows[0]) throw new ApiError(404, 'The selected landing page photo was not found.');
    return jsonResponse({ removed: true });
}

function getDepartmentPhotoSlug(value) {
    if (!departmentPhotoSlugs.has(value)) {
        throw new ApiError(404, 'The requested department photo was not found.');
    }
    return value;
}

async function listDepartmentPhotos(env) {
    const sql = getSql(env);
    const photos = await sql`
        SELECT department
        FROM public.department_card_photos
        ORDER BY department
    `;
    return jsonResponse({ photos });
}

async function sendDepartmentPhoto(env, department) {
    const sql = getSql(env);
    const rows = await sql`
        SELECT image_data, image_type
        FROM public.department_card_photos
        WHERE department = ${department}
        LIMIT 1
    `;
    if (!rows[0]) throw new ApiError(404, 'The department photo was not found.');

    return new Response(decodeBase64(rows[0].image_data), {
        status: 200,
        headers: {
            ...corsHeaders,
            'Cache-Control': 'no-store',
            'Content-Type': rows[0].image_type
        }
    });
}

async function saveDepartmentPhoto(request, env, department) {
    const identity = await authenticate(request);
    await requireAdministrator(identity);

    const payload = await readJson(request);
    const imageData = typeof payload.image_data === 'string' ? payload.image_data : '';
    if (imageData.length > maxGalleryImageDataLength) {
        throw new ApiError(413, 'The compressed department photo is too large.');
    }

    const match = imageData.match(galleryImagePattern);
    if (!match) throw new ApiError(400, 'Choose a JPEG or WebP department photo.');
    const image = decodeBase64(match[2]);
    if (image.length === 0 || !hasExpectedImageSignature(image, match[1])) {
        throw new ApiError(400, 'The department photo does not match its image format.');
    }

    const sql = getSql(env);
    await sql`
        INSERT INTO public.department_card_photos (department, image_data, image_type, updated_at)
        VALUES (${department}, ${match[2]}, ${match[1]}, now())
        ON CONFLICT (department) DO UPDATE SET
            image_data = EXCLUDED.image_data,
            image_type = EXCLUDED.image_type,
            updated_at = now()
    `;
    return jsonResponse({ saved: true, department });
}

async function removeDepartmentPhoto(request, env, department) {
    const identity = await authenticate(request);
    await requireAdministrator(identity);

    const sql = getSql(env);
    const rows = await sql`
        DELETE FROM public.department_card_photos
        WHERE department = ${department}
        RETURNING department
    `;
    if (!rows[0]) throw new ApiError(404, 'The department photo was not found.');
    return jsonResponse({ removed: true, department });
}

function getProfileUserId(path) {
    const match = path.match(/^\/profile\/([A-Za-z0-9_-]{1,128})$/);
    if (!match || !userIdPattern.test(match[1])) {
        throw new ApiError(404, 'The requested profile photo was not found.');
    }
    return match[1];
}

async function sendProfilePhoto(request, env, userId) {
    await authenticate(request);

    const sql = getSql(env);
    const rows = await sql`
        SELECT image_data, image_type
        FROM public.profile_photos
        WHERE user_id = ${userId}
        LIMIT 1
    `;
    if (!rows[0]) throw new ApiError(404, 'The profile photo was not found.');

    const image = decodeBase64(rows[0].image_data);
    return new Response(image, {
        status: 200,
        headers: {
            ...corsHeaders,
            'Cache-Control': 'private, no-store',
            'Content-Type': rows[0].image_type
        }
    });
}

async function saveProfilePhoto(request, env, userId) {
    const identity = await authenticate(request);
    if (identity.uid !== userId) {
        throw new ApiError(403, 'You can only upload your own profile photo.');
    }

    const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (!allowedProfilePhotoTypes.has(contentType)) {
        throw new ApiError(400, 'Choose a PNG, JPEG, or WebP profile photo.');
    }

    const contentLength = Number(request.headers.get('content-length'));
    if (contentLength > maxProfilePhotoBytes) {
        throw new ApiError(413, 'The profile photo must be no larger than 5 MB.');
    }
    const image = new Uint8Array(await request.arrayBuffer());
    if (image.length === 0 || image.length > maxProfilePhotoBytes) {
        throw new ApiError(413, 'The profile photo must be larger than 0 bytes and no larger than 5 MB.');
    }
    if (!hasExpectedImageSignature(image, contentType)) {
        throw new ApiError(400, 'The uploaded file does not match its image format.');
    }

    const sql = getSql(env);
    await sql`
        INSERT INTO public.profile_photos (user_id, image_data, image_type, updated_at)
        VALUES (${userId}, ${encodeBase64(image)}, ${contentType}, now())
        ON CONFLICT (user_id) DO UPDATE SET
            image_data = EXCLUDED.image_data,
            image_type = EXCLUDED.image_type,
            updated_at = now()
    `;
    return new Response(null, {
        status: 204,
        headers: { ...corsHeaders, 'Cache-Control': 'no-store' }
    });
}

async function removeProfilePhoto(request, env, userId) {
    const identity = await authenticate(request);
    if (identity.uid !== userId) {
        throw new ApiError(403, 'You can only remove your own profile photo.');
    }

    const sql = getSql(env);
    await sql`DELETE FROM public.profile_photos WHERE user_id = ${userId}`;
    return new Response(null, {
        status: 204,
        headers: { ...corsHeaders, 'Cache-Control': 'no-store' }
    });
}

export default {
    async fetch(request, env) {
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: corsHeaders });
        }

        try {
            const path = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
            if (request.method === 'GET' && path === '/gallery') {
                return await listLandingSlides(env);
            }

            const imageMatch = path.match(/^\/gallery\/([^/]+)\/image$/);
            if (request.method === 'GET' && imageMatch) {
                return await sendLandingImage(env, imageMatch[1]);
            }
            if (request.method === 'POST' && path === '/gallery') {
                return await createLandingSlide(request, env);
            }

            const slideMatch = path.match(/^\/gallery\/([^/]+)$/);
            if (request.method === 'DELETE' && slideMatch) {
                return await removeLandingSlide(request, env, slideMatch[1]);
            }

            if (request.method === 'GET' && path === '/department-photos') {
                return await listDepartmentPhotos(env);
            }

            const departmentImageMatch = path.match(/^\/department-photos\/([^/]+)\/image$/);
            if (request.method === 'GET' && departmentImageMatch) {
                return await sendDepartmentPhoto(env, getDepartmentPhotoSlug(departmentImageMatch[1]));
            }

            const departmentPhotoMatch = path.match(/^\/department-photos\/([^/]+)$/);
            if (departmentPhotoMatch) {
                const department = getDepartmentPhotoSlug(departmentPhotoMatch[1]);
                if (request.method === 'PUT') return await saveDepartmentPhoto(request, env, department);
                if (request.method === 'DELETE') return await removeDepartmentPhoto(request, env, department);
            }

            if (path.startsWith('/profile/')) {
                const userId = getProfileUserId(path);
                if (request.method === 'GET') return await sendProfilePhoto(request, env, userId);
                if (request.method === 'PUT') return await saveProfilePhoto(request, env, userId);
                if (request.method === 'DELETE') return await removeProfilePhoto(request, env, userId);
            }

            return jsonResponse({ error: 'Endpoint or method not allowed.' }, 404);
        } catch (error) {
            if (error instanceof ApiError) {
                return jsonResponse({ error: error.message }, error.status);
            }
            console.error('Media API request failed.');
            return jsonResponse({ error: 'The media service could not complete the request.' }, 500);
        }
    }
};
