
BEGIN;

CREATE OR REPLACE FUNCTION public.sync_tour_kind_from_destination()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  destination_kind text;
BEGIN
  SELECT lower(trim(d.kind::text))
    INTO destination_kind
  FROM public.destinations AS d
  WHERE d.id = NEW."destinationId";

  IF destination_kind IS NULL THEN
    RAISE EXCEPTION
      'Tour destination must exist and have a classification';
  END IF;

  IF destination_kind IN ('domestic', 'india', 'national') THEN
    NEW.tour_kind := 'domestic';
  ELSIF destination_kind IN (
    'international', 'abroad', 'foreign'
  ) THEN
    NEW.tour_kind := 'international';
  ELSE
    RAISE EXCEPTION
      'Unsupported destination kind: %', destination_kind;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_tour_kind_from_destination
  ON public.tours;

CREATE TRIGGER sync_tour_kind_from_destination
BEFORE INSERT OR UPDATE OF "destinationId"
ON public.tours
FOR EACH ROW
EXECUTE FUNCTION public.sync_tour_kind_from_destination();

COMMIT;
