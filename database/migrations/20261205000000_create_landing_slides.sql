CREATE TABLE IF NOT EXISTS public.landing_slides (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    caption text NOT NULL
        CHECK (char_length(btrim(caption)) BETWEEN 1 AND 160),
    object_path text NOT NULL UNIQUE
        CHECK (object_path ~ '^landing-slides/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|webp)$'),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS landing_slides_created_at_idx
    ON public.landing_slides (created_at DESC);

CREATE OR REPLACE FUNCTION public.create_landing_slide(
    p_caption text,
    p_object_path text
)
RETURNS public.landing_slides
LANGUAGE plpgsql
AS $$
DECLARE
    new_slide public.landing_slides;
BEGIN
    PERFORM pg_advisory_xact_lock(901202612);

    IF (SELECT count(*) FROM public.landing_slides) >= 5 THEN
        RAISE EXCEPTION 'The slideshow already contains five photos.'
            USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.landing_slides (caption, object_path)
    VALUES (btrim(p_caption), p_object_path)
    RETURNING * INTO new_slide;

    RETURN new_slide;
END;
$$;
