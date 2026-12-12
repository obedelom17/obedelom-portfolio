CREATE TABLE public.contact_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  lang text NOT NULL DEFAULT 'fr',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contact_submissions_created_at_idx ON public.contact_submissions (created_at DESC);
GRANT ALL ON public.contact_submissions TO service_role;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;