/*
  Kanba on One OS (OWeb shared Supabase)

  - Namespaces all Kanba domain tables as kb_* so they do not collide with
    One OS `profiles` / other constellation tables.
  - Auth remains shared Supabase Auth (auth.oweb.one / ebjzdcnphkfpxfldnatm).
  - Does NOT attach a global auth.users trigger (would fire for every OWeb user).
    The app upserts kb_profiles on first authenticated visit.
*/

-- Enums (namespaced)
DO $$ BEGIN
  CREATE TYPE kb_subscription_status AS ENUM ('free', 'pro');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE kb_task_priority AS ENUM ('low', 'medium', 'high');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE kb_project_member_role AS ENUM ('owner', 'admin', 'member');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE kb_stripe_subscription_status AS ENUM (
    'not_started', 'incomplete', 'incomplete_expired', 'trialing',
    'active', 'past_due', 'canceled', 'unpaid', 'paused'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE kb_stripe_order_status AS ENUM ('pending', 'completed', 'canceled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Profiles (id = auth.users.id)
CREATE TABLE IF NOT EXISTS public.kb_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  subscription_status kb_subscription_status DEFAULT 'free',
  stripe_customer_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  slug text UNIQUE,
  user_id uuid NOT NULL REFERENCES public.kb_profiles(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.kb_profiles(id),
  updated_by uuid REFERENCES public.kb_profiles(id),
  public_share_token text UNIQUE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  project_id uuid NOT NULL REFERENCES public.kb_projects(id) ON DELETE CASCADE,
  position integer NOT NULL,
  created_by uuid REFERENCES public.kb_profiles(id),
  updated_by uuid REFERENCES public.kb_profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  column_id uuid NOT NULL REFERENCES public.kb_columns(id) ON DELETE CASCADE,
  position integer NOT NULL,
  priority kb_task_priority DEFAULT 'medium',
  due_date timestamptz,
  is_done boolean DEFAULT false,
  created_by uuid REFERENCES public.kb_profiles(id),
  updated_by uuid REFERENCES public.kb_profiles(id),
  assigned_to uuid REFERENCES public.kb_profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_project_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.kb_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.kb_profiles(id) ON DELETE CASCADE,
  role kb_project_member_role DEFAULT 'member',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.kb_task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.kb_tasks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.kb_profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.kb_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.kb_profiles(id) ON DELETE CASCADE,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.kb_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL,
  read boolean DEFAULT false,
  data jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kb_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.kb_profiles(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.kb_projects(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, project_id)
);

CREATE TABLE IF NOT EXISTS public.kb_stripe_customers (
  id bigserial PRIMARY KEY,
  user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id),
  customer_id text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.kb_stripe_subscriptions (
  id bigserial PRIMARY KEY,
  customer_id text UNIQUE NOT NULL,
  subscription_id text,
  price_id text,
  current_period_start bigint,
  current_period_end bigint,
  cancel_at_period_end boolean DEFAULT false,
  payment_method_brand text,
  payment_method_last4 text,
  status kb_stripe_subscription_status NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.kb_stripe_orders (
  id bigserial PRIMARY KEY,
  checkout_session_id text UNIQUE NOT NULL,
  payment_intent_id text UNIQUE NOT NULL,
  customer_id text NOT NULL,
  amount_subtotal bigint NOT NULL,
  amount_total bigint NOT NULL,
  currency text NOT NULL,
  payment_status text NOT NULL,
  status kb_stripe_order_status DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);

-- Views
CREATE OR REPLACE VIEW public.kb_project_members_with_profiles
WITH (security_invoker = true) AS
SELECT
  pm.id,
  pm.project_id,
  pm.user_id,
  pm.role,
  pm.created_at,
  pm.updated_at,
  p.email,
  p.full_name,
  p.avatar_url
FROM public.kb_project_members pm
JOIN public.kb_profiles p ON p.id = pm.user_id;

CREATE OR REPLACE VIEW public.kb_user_search
WITH (security_invoker = true) AS
SELECT
  id,
  email,
  COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)) AS full_name,
  raw_user_meta_data->>'avatar_url' AS avatar_url
FROM auth.users;

CREATE OR REPLACE VIEW public.kb_stripe_user_subscriptions
WITH (security_invoker = true) AS
SELECT
  c.customer_id,
  s.subscription_id,
  s.status AS subscription_status,
  s.price_id,
  s.current_period_start,
  s.current_period_end,
  s.cancel_at_period_end,
  s.payment_method_brand,
  s.payment_method_last4
FROM public.kb_stripe_customers c
LEFT JOIN public.kb_stripe_subscriptions s ON c.customer_id = s.customer_id
WHERE c.user_id = auth.uid()
  AND c.deleted_at IS NULL
  AND (s.deleted_at IS NULL OR s.id IS NULL);

GRANT SELECT ON public.kb_project_members_with_profiles TO authenticated;
GRANT SELECT ON public.kb_user_search TO authenticated;
GRANT SELECT ON public.kb_stripe_user_subscriptions TO authenticated;

-- RLS
ALTER TABLE public.kb_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_stripe_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_stripe_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_stripe_orders ENABLE ROW LEVEL SECURITY;

-- Helper: project membership check
CREATE OR REPLACE FUNCTION public.kb_is_project_member(p_project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.kb_projects pr
    WHERE pr.id = p_project_id AND pr.user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.kb_project_members pm
    WHERE pm.project_id = p_project_id AND pm.user_id = auth.uid()
  );
$$;

-- Profiles policies
DROP POLICY IF EXISTS kb_profiles_select_own ON public.kb_profiles;
CREATE POLICY kb_profiles_select_own ON public.kb_profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS kb_profiles_update_own ON public.kb_profiles;
CREATE POLICY kb_profiles_update_own ON public.kb_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS kb_profiles_insert_own ON public.kb_profiles;
CREATE POLICY kb_profiles_insert_own ON public.kb_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Projects
DROP POLICY IF EXISTS kb_projects_select ON public.kb_projects;
CREATE POLICY kb_projects_select ON public.kb_projects
  FOR SELECT TO authenticated
  USING (public.kb_is_project_member(id) OR public_share_token IS NOT NULL);

DROP POLICY IF EXISTS kb_projects_select_anon_share ON public.kb_projects;
CREATE POLICY kb_projects_select_anon_share ON public.kb_projects
  FOR SELECT TO anon
  USING (public_share_token IS NOT NULL);

DROP POLICY IF EXISTS kb_projects_insert ON public.kb_projects;
CREATE POLICY kb_projects_insert ON public.kb_projects
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS kb_projects_update ON public.kb_projects;
CREATE POLICY kb_projects_update ON public.kb_projects
  FOR UPDATE TO authenticated USING (public.kb_is_project_member(id));

DROP POLICY IF EXISTS kb_projects_delete ON public.kb_projects;
CREATE POLICY kb_projects_delete ON public.kb_projects
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Columns
DROP POLICY IF EXISTS kb_columns_all ON public.kb_columns;
CREATE POLICY kb_columns_all ON public.kb_columns
  FOR ALL TO authenticated
  USING (public.kb_is_project_member(project_id))
  WITH CHECK (public.kb_is_project_member(project_id));

DROP POLICY IF EXISTS kb_columns_anon_share ON public.kb_columns;
CREATE POLICY kb_columns_anon_share ON public.kb_columns
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.kb_projects p
    WHERE p.id = project_id AND p.public_share_token IS NOT NULL
  ));

-- Tasks
DROP POLICY IF EXISTS kb_tasks_all ON public.kb_tasks;
CREATE POLICY kb_tasks_all ON public.kb_tasks
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.kb_columns c
    WHERE c.id = column_id AND public.kb_is_project_member(c.project_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.kb_columns c
    WHERE c.id = column_id AND public.kb_is_project_member(c.project_id)
  ));

DROP POLICY IF EXISTS kb_tasks_anon_share ON public.kb_tasks;
CREATE POLICY kb_tasks_anon_share ON public.kb_tasks
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.kb_columns c
    JOIN public.kb_projects p ON p.id = c.project_id
    WHERE c.id = column_id AND p.public_share_token IS NOT NULL
  ));

-- Members
DROP POLICY IF EXISTS kb_members_all ON public.kb_project_members;
CREATE POLICY kb_members_all ON public.kb_project_members
  FOR ALL TO authenticated
  USING (public.kb_is_project_member(project_id))
  WITH CHECK (public.kb_is_project_member(project_id));

-- Comments
DROP POLICY IF EXISTS kb_comments_all ON public.kb_task_comments;
CREATE POLICY kb_comments_all ON public.kb_task_comments
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.kb_tasks t
    JOIN public.kb_columns c ON c.id = t.column_id
    WHERE t.id = task_id AND public.kb_is_project_member(c.project_id)
  ))
  WITH CHECK (auth.uid() = user_id);

-- Activity
DROP POLICY IF EXISTS kb_activity_all ON public.kb_activity_logs;
CREATE POLICY kb_activity_all ON public.kb_activity_logs
  FOR ALL TO authenticated
  USING (public.kb_is_project_member(project_id))
  WITH CHECK (auth.uid() = user_id);

-- Notifications
DROP POLICY IF EXISTS kb_notifications_own ON public.kb_notifications;
CREATE POLICY kb_notifications_own ON public.kb_notifications
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Bookmarks
DROP POLICY IF EXISTS kb_bookmarks_own ON public.kb_bookmarks;
CREATE POLICY kb_bookmarks_own ON public.kb_bookmarks
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Stripe tables: no direct client access (service role only)
DROP POLICY IF EXISTS kb_stripe_customers_deny ON public.kb_stripe_customers;
CREATE POLICY kb_stripe_customers_deny ON public.kb_stripe_customers
  FOR ALL TO authenticated USING (false);

DROP POLICY IF EXISTS kb_stripe_subscriptions_deny ON public.kb_stripe_subscriptions;
CREATE POLICY kb_stripe_subscriptions_deny ON public.kb_stripe_subscriptions
  FOR ALL TO authenticated USING (false);

DROP POLICY IF EXISTS kb_stripe_orders_deny ON public.kb_stripe_orders;
CREATE POLICY kb_stripe_orders_deny ON public.kb_stripe_orders
  FOR ALL TO authenticated USING (false);

-- Optional app_access grant helper for constellation catalog
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'app_access'
  ) THEN
    -- no-op seed; grants happen at login via app code if desired
    NULL;
  END IF;
END $$;
