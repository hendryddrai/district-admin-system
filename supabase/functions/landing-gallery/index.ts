import { neon } from 'npm:@neondatabase/serverless@1.0.2';

const maxSlides = 5;
const maxImageDataLength = 600000;
const maxRequestBodyLength = 650000;
const maxCaptionLength = 160;
const allowedImageTypes = new Set(['image/jpeg', 'image/webp']);
const imageDataPattern = /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Cache-Control': 'no-store'
};

class HttpError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

function requiredEnv(name: string): string {
    const value = Deno.env.get(name);
    if (!value) throw new Error(`Missing server configuration: ${name}.`);
    return value;
}

function requiredProjectId(): string {
    const value = Deno.env.get('FIREBASE_PROJECT_ID');
    if (!value) throw new Error('Missing server configuration: FIREBASE_PROJECT_ID.');
    return value;
}

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

function getSupabaseUrl(): string {
    const url = new URL(requiredEnv('SUPABASE_URL'));
    if (url.protocol !== 'https:') throw new Error('SUPABASE_URL must use HTTPS.');
    return url.origin;
}

function getStorageHeaders(contentType?: string): Record<string, string> {
    const serviceKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
    const headers: Record<string, string> = {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`
    };
    if (contentType) headers['Content-Type'] = contentType;
    return headers;
}

function getEncodedObjectPath(path: string): string {
    return path.split('/').map(encodeURIComponent).join('/');
}

function getBucketName(): string {
    return Deno.env.get('SUPABASE_GALLERY_BUCKET') || 'Uploads';
}

async function getRequestJson(request: Request): Promise<Record<string, unknown>> {
    const body = await request.text();
    if (body.length > maxRequestBodyLength) {
        throw new HttpError(413, 'The upload request is too large.');
    }
    try {
        const parsed = JSON.parse(body);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Expected a JSON object.');
        }
        return parsed as Record<string, unknown>;
    } catch {
        throw new HttpError(400, 'The request body must be valid JSON.');
    }
}

async function requireFirebaseAdmin(request: Request): Promise<void> {
    const firebaseProjectId = requiredProjectId();
    const authorization = request.headers.get('Authorization') || '';
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new HttpError(401, 'Sign in as an administrator to manage slideshow photos.');

    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
        throw new HttpError(401, 'Your Firebase session is invalid or expired. Sign in again.');
    }

    let claims: Record<string, unknown>;
    try {
        const payload = tokenParts[1].replace(/-/g, '+').replace(/_/g, '/');
        claims = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    } catch {
        throw new HttpError(401, 'Your Firebase session is invalid or expired. Sign in again.');
    }

    const userId = claims.sub;
    if (claims.aud !== firebaseProjectId
        || claims.iss !== `https://securetoken.google.com/${firebaseProjectId}`
        || typeof userId !== 'string'
        || !userId
        || typeof claims.exp !== 'number'
        || claims.exp <= Date.now() / 1000) {
        throw new HttpError(401, 'Your Firebase session is invalid or expired. Sign in again.');
    }

    const profileUrl = new URL(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/(default)/documents/users/${encodeURIComponent(userId)}`
    );
    const profileResponse = await fetch(profileUrl, { headers: { Authorization: `Bearer ${token}` } });
    if (!profileResponse.ok) {
        if (profileResponse.status === 401) {
            throw new HttpError(401, 'Your Firebase session is invalid or expired. Sign in again.');
        }
        if (profileResponse.status === 403 || profileResponse.status === 404) {
            throw new HttpError(403, 'Administrator access is required to manage slideshow photos.');
        }
        throw new HttpError(502, 'The administrator profile could not be verified.');
    }

    const profile = await profileResponse.json();
    if (profile.fields?.role?.stringValue !== 'admin') {
        throw new HttpError(403, 'Administrator access is required to manage slideshow photos.');
    }
}

async function deleteStorageObject(objectPath: string): Promise<void> {
    const response = await fetch(
        `${getSupabaseUrl()}/storage/v1/object/${encodeURIComponent(getBucketName())}`,
        {
            method: 'DELETE',
            headers: {
                ...getStorageHeaders('application/json')
            },
            body: JSON.stringify({ prefixes: [objectPath] })
        }
    );
    if (!response.ok) {
        throw new Error(`Supabase Storage returned HTTP ${response.status} while deleting the photo.`);
    }
}

function getSql() {
    return neon(requiredEnv('NEON_DATABASE_URL'));
}

async function listSlides(): Promise<Response> {
    const sql = getSql();
    const slides = await sql`
        SELECT id, caption, object_path, created_at
        FROM public.landing_slides
        ORDER BY created_at DESC
        LIMIT ${maxSlides}
    `;
    return jsonResponse({ slides });
}

async function uploadSlide(request: Request): Promise<Response> {
    await requireFirebaseAdmin(request);
    const payload = await getRequestJson(request);
    const caption = typeof payload.caption === 'string' ? payload.caption.trim() : '';
    const imageData = typeof payload.image_data === 'string' ? payload.image_data : '';

    if (!caption || caption.length > maxCaptionLength) {
        throw new HttpError(400, `Add a caption of up to ${maxCaptionLength} characters.`);
    }
    if (imageData.length > maxImageDataLength) {
        throw new HttpError(413, 'The compressed photo is too large.');
    }

    const imageMatch = imageData.match(imageDataPattern);
    if (!imageMatch || !allowedImageTypes.has(imageMatch[1])) {
        throw new HttpError(400, 'Choose a JPEG, PNG, or WebP photo.');
    }

    let binary: string;
    try {
        binary = atob(imageMatch[2]);
    } catch {
        throw new HttpError(400, 'The compressed photo data is invalid.');
    }
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    if (bytes.length === 0 || bytes.length > 3 * 1024 * 1024) {
        throw new HttpError(413, 'The compressed photo must be smaller than 3 MB.');
    }

    const contentType = imageMatch[1];
    const extension = contentType === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `landing-slides/${crypto.randomUUID()}.${extension}`;
    const storageUrl = `${getSupabaseUrl()}/storage/v1/object/${encodeURIComponent(getBucketName())}/${getEncodedObjectPath(objectPath)}`;
    const storageResponse = await fetch(storageUrl, {
        method: 'POST',
        headers: {
            ...getStorageHeaders(contentType),
            'Cache-Control': 'max-age=3600',
            'x-upsert': 'false'
        },
        body: bytes
    });
    if (!storageResponse.ok) {
        console.error('Supabase Storage upload failed:', await storageResponse.text());
        throw new HttpError(502, 'The photo could not be stored. Check the Supabase bucket configuration.');
    }

    try {
        const sql = getSql();
        const rows = await sql`
            SELECT *
            FROM public.create_landing_slide(${caption}, ${objectPath})
        `;
        return jsonResponse({ slide: rows[0] }, 201);
    } catch (error) {
        try {
            await deleteStorageObject(objectPath);
        } catch (cleanupError) {
            console.error('Unable to remove the photo after its Neon record failed:', cleanupError);
        }
        if (error instanceof Error && error.message.includes('five photos')) {
            throw new HttpError(409, 'The slideshow already has five photos. Remove a photo before adding another.');
        }
        console.error('Unable to save slideshow metadata in Neon:', error);
        throw new HttpError(500, 'The photo was uploaded, but its details could not be saved in Neon.');
    }
}

async function removeSlide(request: Request): Promise<Response> {
    await requireFirebaseAdmin(request);
    const payload = await getRequestJson(request);
    const id = typeof payload.id === 'string' ? payload.id : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        throw new HttpError(400, 'The selected photo has an invalid ID.');
    }

    const sql = getSql();
    const rows = await sql`
        DELETE FROM public.landing_slides
        WHERE id = ${id}::uuid
        RETURNING id, caption, object_path
    `;
    const slide = rows[0];
    if (!slide) throw new HttpError(404, 'The selected photo was not found.');

    try {
        await deleteStorageObject(slide.object_path);
        return jsonResponse({ removed: true });
    } catch (error) {
        console.error('The photo record was removed, but its storage object could not be deleted:', error);
        return jsonResponse({
            removed: true,
            warning: 'The photo was removed from the slideshow, but its stored file could not be deleted.'
        });
    }
}

Deno.serve(async (request) => {
    if (request.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        if (request.method === 'GET') return await listSlides();
        if (request.method === 'POST') return await uploadSlide(request);
        if (request.method === 'DELETE') return await removeSlide(request);
        return jsonResponse({ error: 'Method not allowed.' }, 405);
    } catch (error) {
        if (error instanceof HttpError) {
            return jsonResponse({ error: error.message }, error.status);
        }
        console.error('Landing gallery request failed:', error);
        return jsonResponse({ error: 'The gallery service could not complete the request.' }, 500);
    }
});
