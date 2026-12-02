CREATE OR REPLACE FUNCTION public.prevent_nonempty_category_delete() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.services WHERE category_id = OLD.id) THEN
  RAISE EXCEPTION 'category_has_services: Сначала перенесите или удалите услуги категории.' USING ERRCODE = '23503';
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER categories_prevent_nonempty_delete BEFORE DELETE ON public.service_categories FOR EACH ROW EXECUTE FUNCTION public.prevent_nonempty_category_delete();