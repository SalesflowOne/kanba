-- Fix project create: INSERT...RETURNING must pass SELECT RLS.
-- Direct owner check avoids STABLE helper lookup against the row being inserted.

CREATE OR REPLACE FUNCTION public.kb_is_project_member(p_project_id uuid)
RETURNS boolean
LANGUAGE sql
VOLATILE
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

DROP POLICY IF EXISTS kb_projects_select ON public.kb_projects;
CREATE POLICY kb_projects_select ON public.kb_projects
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.kb_is_project_member(id)
    OR public_share_token IS NOT NULL
  );

-- Owner can always manage members (bootstrap first membership row)
DROP POLICY IF EXISTS kb_members_all ON public.kb_project_members;
DROP POLICY IF EXISTS kb_members_select ON public.kb_project_members;
DROP POLICY IF EXISTS kb_members_insert ON public.kb_project_members;
DROP POLICY IF EXISTS kb_members_update ON public.kb_project_members;
DROP POLICY IF EXISTS kb_members_delete ON public.kb_project_members;

CREATE POLICY kb_members_select ON public.kb_project_members
  FOR SELECT TO authenticated
  USING (public.kb_is_project_member(project_id));

CREATE POLICY kb_members_insert ON public.kb_project_members
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.kb_projects p
      WHERE p.id = project_id AND p.user_id = auth.uid()
    )
    OR public.kb_is_project_member(project_id)
  );

CREATE POLICY kb_members_update ON public.kb_project_members
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.kb_projects p
      WHERE p.id = project_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY kb_members_delete ON public.kb_project_members
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.kb_projects p
      WHERE p.id = project_id AND p.user_id = auth.uid()
    )
    OR auth.uid() = user_id
  );

-- Auto-add owner as project member on create
CREATE OR REPLACE FUNCTION public.kb_add_project_owner_member()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.kb_project_members (project_id, user_id, role)
  VALUES (NEW.id, NEW.user_id, 'owner')
  ON CONFLICT (project_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS kb_projects_add_owner_member ON public.kb_projects;
CREATE TRIGGER kb_projects_add_owner_member
  AFTER INSERT ON public.kb_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.kb_add_project_owner_member();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_columns TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_project_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_bookmarks TO authenticated;
