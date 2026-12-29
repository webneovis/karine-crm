ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT 'home';
