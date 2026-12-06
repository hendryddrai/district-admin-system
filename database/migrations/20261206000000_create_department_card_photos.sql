CREATE TABLE IF NOT EXISTS public.department_card_photos (
    department text PRIMARY KEY
        CHECK (department IN ('health', 'education', 'works', 'finance')),
    image_data text NOT NULL
        CHECK (
            octet_length(image_data) BETWEEN 4 AND 600000
            AND image_data ~ '^[A-Za-z0-9+/]+={0,2}$'
            AND octet_length(image_data) % 4 = 0
        ),
    image_type text NOT NULL
        CHECK (image_type IN ('image/jpeg', 'image/webp')),
    updated_at timestamptz NOT NULL DEFAULT now()
);
