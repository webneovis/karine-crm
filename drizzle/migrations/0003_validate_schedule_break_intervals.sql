CREATE FUNCTION public.validate_schedule_break_interval() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE wd public.work_days; tz text; s timestamptz; e timestamptz;
BEGIN
PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 0));
IF NEW.end_time <= NEW.start_time THEN RAISE EXCEPTION 'Время окончания перерыва должно быть позже времени начала.'; END IF;
IF length(coalesce(NEW.title, '')) > 200 THEN RAISE EXCEPTION 'Причина перерыва должна быть не длиннее 200 символов.'; END IF;
SELECT * INTO wd FROM public.work_days WHERE user_id = NEW.user_id AND day = NEW.day;
IF FOUND THEN
IF NOT wd.is_working THEN RAISE EXCEPTION 'Этот день отмечен как выходной.'; END IF;
IF NEW.start_time < wd.start_time OR NEW.end_time > wd.end_time THEN RAISE EXCEPTION 'Перерыв должен быть в пределах рабочих часов.'; END IF;
IF wd.break_start IS NOT NULL AND wd.break_end IS NOT NULL AND NEW.start_time < wd.break_end AND NEW.end_time > wd.break_start THEN RAISE EXCEPTION 'Перерыв пересекается с другим перерывом.'; END IF;
END IF;
IF EXISTS (SELECT 1 FROM public.time_blocks b WHERE b.user_id = NEW.user_id AND b.day = NEW.day AND b.id <> NEW.id AND NEW.start_time < b.end_time AND NEW.end_time > b.start_time) THEN RAISE EXCEPTION 'Перерыв пересекается с другим перерывом.'; END IF;
SELECT timezone INTO tz FROM public.profiles WHERE id = NEW.user_id;
s := (NEW.day + NEW.start_time) AT TIME ZONE coalesce(tz, 'Europe/Kyiv');
e := (NEW.day + NEW.end_time) AT TIME ZONE coalesce(tz, 'Europe/Kyiv');
IF EXISTS (SELECT 1 FROM public.appointments a WHERE a.user_id = NEW.user_id AND a.status::text IN ('planned','completed','confirmed') AND a.starts_at < e AND a.ends_at > s) THEN RAISE EXCEPTION 'Перерыв пересекается с записью.'; END IF;
RETURN NEW;
END $$;
CREATE TRIGGER validate_schedule_break_interval BEFORE INSERT OR UPDATE ON public.time_blocks FOR EACH ROW EXECUTE FUNCTION public.validate_schedule_break_interval();
CREATE FUNCTION public.validate_appointment_break_interval() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE tz text;
BEGIN
IF NEW.status::text NOT IN ('planned','completed','confirmed') THEN RETURN NEW; END IF;
IF TG_OP = 'UPDATE' THEN
IF NEW.starts_at IS NOT DISTINCT FROM OLD.starts_at AND NEW.ends_at IS NOT DISTINCT FROM OLD.ends_at AND OLD.status::text IN ('planned','completed','confirmed') THEN RETURN NEW; END IF;
END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 0));
SELECT timezone INTO tz FROM public.profiles WHERE id = NEW.user_id;
IF EXISTS (SELECT 1 FROM public.time_blocks b WHERE b.user_id = NEW.user_id AND (b.day + b.start_time) AT TIME ZONE coalesce(tz, 'Europe/Kyiv') < NEW.ends_at AND (b.day + b.end_time) AT TIME ZONE coalesce(tz, 'Europe/Kyiv') > NEW.starts_at) THEN RAISE EXCEPTION 'Запись пересекается с перерывом.'; END IF;
RETURN NEW;
END $$;
CREATE TRIGGER validate_appointment_break_interval BEFORE INSERT OR UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.validate_appointment_break_interval();