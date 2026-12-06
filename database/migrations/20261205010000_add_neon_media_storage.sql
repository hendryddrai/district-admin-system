ALTER TABLE public.landing_slides
    ADD COLUMN IF NOT EXISTS image_data text,
    ADD COLUMN IF NOT EXISTS image_type text;

ALTER TABLE public.landing_slides
    ALTER COLUMN object_path DROP NOT NULL;

ALTER TABLE public.landing_slides
    DROP CONSTRAINT IF EXISTS landing_slides_object_path_check;

ALTER TABLE public.landing_slides
    ADD CONSTRAINT landing_slides_object_path_check
        CHECK (
            object_path IS NULL
            OR object_path ~ '^landing-slides/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|webp)$'
        );

ALTER TABLE public.landing_slides
    DROP CONSTRAINT IF EXISTS landing_slides_image_data_check;

ALTER TABLE public.landing_slides
    ADD CONSTRAINT landing_slides_image_data_check
        CHECK (
            (image_data IS NULL AND image_type IS NULL)
            OR (
                image_data IS NOT NULL
                AND image_data ~ '^[A-Za-z0-9+/]+={0,2}$'
                AND octet_length(image_data) <= 600000
                AND octet_length(image_data) % 4 = 0
                AND image_type IS NOT NULL
                AND image_type IN ('image/jpeg', 'image/webp')
            )
        );

CREATE TABLE IF NOT EXISTS public.profile_photos (
    user_id text PRIMARY KEY
        CHECK (user_id ~ '^[A-Za-z0-9_-]{1,128}$'),
    image_data text NOT NULL
        CHECK (
            octet_length(image_data) BETWEEN 4 AND 6990508
            AND image_data ~ '^[A-Za-z0-9+/]+={0,2}$'
            AND octet_length(image_data) % 4 = 0
        ),
    image_type text NOT NULL
        CHECK (image_type IN ('image/jpeg', 'image/png', 'image/webp')),
    updated_at timestamptz NOT NULL DEFAULT now()
);

DROP FUNCTION IF EXISTS public.create_landing_slide(text, text);

CREATE OR REPLACE FUNCTION public.create_landing_slide(
    p_caption text,
    p_image_data text,
    p_image_type text
)
RETURNS public.landing_slides
LANGUAGE plpgsql
AS $$
DECLARE
    new_slide public.landing_slides;
BEGIN
    IF p_caption IS NULL OR char_length(btrim(p_caption)) NOT BETWEEN 1 AND 160 THEN
        RAISE EXCEPTION 'The photo caption must contain 1 to 160 characters.'
            USING ERRCODE = '22023';
    END IF;

    IF p_image_data IS NULL
        OR p_image_data !~ '^[A-Za-z0-9+/]+={0,2}$'
        OR octet_length(p_image_data) > 600000
        OR octet_length(p_image_data) % 4 <> 0
        OR p_image_type IS NULL
        OR p_image_type NOT IN ('image/jpeg', 'image/webp') THEN
        RAISE EXCEPTION 'The photo data or format is invalid.'
            USING ERRCODE = '22023';
    END IF;

    PERFORM pg_advisory_xact_lock(901202612);

    IF (
        SELECT count(*)
        FROM public.landing_slides
        WHERE image_data IS NOT NULL
    ) >= 5 THEN
        RAISE EXCEPTION 'The slideshow already contains five photos.'
            USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.landing_slides (caption, image_data, image_type)
    VALUES (btrim(p_caption), p_image_data, p_image_type)
    RETURNING * INTO new_slide;

    RETURN new_slide;
END;
$$;
