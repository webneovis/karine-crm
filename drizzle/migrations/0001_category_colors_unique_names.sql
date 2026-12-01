ALTER TABLE public.service_categories ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '#8aa6c1';
CREATE UNIQUE INDEX IF NOT EXISTS service_categories_user_name_uniq ON public.service_categories (user_id, lower(btrim(name)));
CREATE UNIQUE INDEX IF NOT EXISTS services_user_name_uniq ON public.services (user_id, lower(btrim(name)));

CREATE OR REPLACE FUNCTION public.sync_service_color() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.category_id IS NULL THEN
    NEW.color := '#7c8ea3';
  ELSE
    SELECT color INTO NEW.color FROM public.service_categories WHERE id = NEW.category_id;
    NEW.color := coalesce(NEW.color, '#7c8ea3');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER services_sync_color BEFORE INSERT OR UPDATE OF category_id, color ON public.services FOR EACH ROW EXECUTE FUNCTION public.sync_service_color();

CREATE OR REPLACE FUNCTION public.propagate_category_color() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.services SET color = NEW.color WHERE category_id = NEW.id;
  RETURN NEW;
END $$;
CREATE TRIGGER categories_propagate_color AFTER UPDATE OF color ON public.service_categories FOR EACH ROW EXECUTE FUNCTION public.propagate_category_color();

UPDATE public.service_categories c SET color = s.color FROM (SELECT DISTINCT ON (category_id) category_id, color FROM public.services WHERE category_id IS NOT NULL ORDER BY category_id, created_at) s WHERE s.category_id = c.id;
UPDATE public.services SET color = color;