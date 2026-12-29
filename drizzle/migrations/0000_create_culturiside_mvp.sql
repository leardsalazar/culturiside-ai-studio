CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  format text NOT NULL DEFAULT 'video' CHECK (format IN ('video', 'documental', 'podcast', 'short', 'serie')),
  status text NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'production', 'review', 'completed', 'archived')),
  target_audience text NOT NULL DEFAULT '' CHECK (char_length(target_audience) <= 300),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "projects_owner_all" ON public.projects FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.scripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scripts TO authenticated;
GRANT ALL ON public.scripts TO service_role;
ALTER TABLE public.scripts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scripts_owner_all" ON public.scripts FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())
  ));

CREATE TABLE public.script_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id uuid NOT NULL REFERENCES public.scripts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  version_number integer NOT NULL CHECK (version_number > 0),
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 100000),
  sources jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sources) = 'array'),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'changes_requested', 'approved')),
  review_comment text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  submitted_at timestamptz,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (script_id, version_number)
);
GRANT SELECT, INSERT ON public.script_versions TO authenticated;
GRANT ALL ON public.script_versions TO service_role;
ALTER TABLE public.script_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "script_versions_owner_select" ON public.script_versions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "script_versions_owner_insert" ON public.script_versions FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND status = 'draft' AND EXISTS (
    SELECT 1 FROM public.scripts s WHERE s.id = script_id AND s.user_id = (select auth.uid())
  ));

CREATE TABLE public.approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  script_version_id uuid NOT NULL REFERENCES public.script_versions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reviewer_id uuid,
  version_number integer NOT NULL,
  action text NOT NULL CHECK (action IN ('submitted', 'approved', 'changes_requested')),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.approvals TO authenticated;
GRANT ALL ON public.approvals TO service_role;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "approvals_owner_select" ON public.approvals FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE TABLE public.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  script_id uuid REFERENCES public.scripts(id) ON DELETE SET NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  scheduled_for timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_production', 'ready', 'completed')),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendar_events TO authenticated;
GRANT ALL ON public.calendar_events TO service_role;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "calendar_events_owner_all" ON public.calendar_events FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND (project_id IS NULL OR EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())
  )));

CREATE TABLE public.agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role_key text NOT NULL CHECK (role_key IN ('researcher', 'verifier', 'writer', 'producer', 'editor', 'seo', 'analyst')),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  instructions text NOT NULL DEFAULT '' CHECK (char_length(instructions) <= 10000),
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(configuration) = 'object'),
  status text NOT NULL DEFAULT 'configured' CHECK (status IN ('configured', 'paused')),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agents TO authenticated;
GRANT ALL ON public.agents TO service_role;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "agents_owner_all" ON public.agents FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.agent_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  due_date date,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agent_tasks TO authenticated;
GRANT ALL ON public.agent_tasks TO service_role;
ALTER TABLE public.agent_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "agent_tasks_owner_all" ON public.agent_tasks FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND EXISTS (
    SELECT 1 FROM public.agents a WHERE a.id = agent_id AND a.user_id = (select auth.uid())
  ) AND (project_id IS NULL OR EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())
  )));

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_logs_owner_select" ON public.audit_logs FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE INDEX projects_user_updated_idx ON public.projects (user_id, updated_at DESC);
CREATE INDEX projects_status_idx ON public.projects (status);
CREATE INDEX scripts_user_updated_idx ON public.scripts (user_id, updated_at DESC);
CREATE INDEX scripts_project_id_idx ON public.scripts (project_id);
CREATE INDEX script_versions_user_created_idx ON public.script_versions (user_id, created_at DESC);
CREATE INDEX script_versions_script_id_idx ON public.script_versions (script_id);
CREATE INDEX script_versions_status_idx ON public.script_versions (status);
CREATE INDEX approvals_user_created_idx ON public.approvals (user_id, created_at DESC);
CREATE INDEX approvals_version_id_idx ON public.approvals (script_version_id);
CREATE INDEX calendar_events_user_date_idx ON public.calendar_events (user_id, scheduled_for);
CREATE INDEX calendar_events_project_id_idx ON public.calendar_events (project_id);
CREATE INDEX calendar_events_script_id_idx ON public.calendar_events (script_id);
CREATE INDEX agents_user_updated_idx ON public.agents (user_id, updated_at DESC);
CREATE INDEX agent_tasks_user_due_idx ON public.agent_tasks (user_id, due_date);
CREATE INDEX agent_tasks_agent_id_idx ON public.agent_tasks (agent_id);
CREATE INDEX agent_tasks_project_id_idx ON public.agent_tasks (project_id);
CREATE INDEX audit_logs_user_created_idx ON public.audit_logs (user_id, created_at DESC);
CREATE INDEX audit_logs_entity_idx ON public.audit_logs (entity_type, entity_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER scripts_set_updated_at BEFORE UPDATE ON public.scripts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER calendar_events_set_updated_at BEFORE UPDATE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER agents_set_updated_at BEFORE UPDATE ON public.agents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER agent_tasks_set_updated_at BEFORE UPDATE ON public.agent_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.capture_audit_log()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  row_user_id uuid;
  row_id uuid;
  row_details jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    row_user_id := OLD.user_id;
    row_id := OLD.id;
    row_details := jsonb_build_object('operation', TG_OP);
  ELSE
    row_user_id := NEW.user_id;
    row_id := NEW.id;
    row_details := jsonb_build_object('operation', TG_OP);
  END IF;
  INSERT INTO public.audit_logs (user_id, entity_type, entity_id, action, details)
  VALUES (row_user_id, TG_TABLE_NAME, row_id, lower(TG_OP), row_details);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.capture_audit_log() FROM public, anon, authenticated;

CREATE TRIGGER projects_audit AFTER INSERT OR UPDATE OR DELETE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();
CREATE TRIGGER scripts_audit AFTER INSERT OR UPDATE OR DELETE ON public.scripts
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();
CREATE TRIGGER script_versions_audit AFTER INSERT OR UPDATE OR DELETE ON public.script_versions
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();
CREATE TRIGGER approvals_audit AFTER INSERT OR UPDATE OR DELETE ON public.approvals
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();
CREATE TRIGGER calendar_events_audit AFTER INSERT OR UPDATE OR DELETE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();
CREATE TRIGGER agents_audit AFTER INSERT OR UPDATE OR DELETE ON public.agents
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();
CREATE TRIGGER agent_tasks_audit AFTER INSERT OR UPDATE OR DELETE ON public.agent_tasks
  FOR EACH ROW EXECUTE FUNCTION public.capture_audit_log();

CREATE OR REPLACE FUNCTION public.review_script_version(p_version_id uuid, p_action text, p_comment text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_status text;
  v_owner uuid;
  v_version integer;
BEGIN
  SELECT status, user_id, version_number INTO v_status, v_owner, v_version
  FROM public.script_versions WHERE id = p_version_id FOR UPDATE;

  IF NOT FOUND OR v_owner IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'No tienes acceso a esta versión.';
  END IF;

  IF p_action = 'submit' THEN
    IF v_status NOT IN ('draft', 'changes_requested') THEN
      RAISE EXCEPTION 'Solo un borrador o una versión con cambios solicitados puede enviarse a revisión.';
    END IF;
    UPDATE public.script_versions
      SET status = 'in_review', submitted_at = now(), reviewed_by = NULL, reviewed_at = NULL, review_comment = NULL
      WHERE id = p_version_id;
  ELSIF p_action = 'approve' THEN
    IF v_status <> 'in_review' THEN
      RAISE EXCEPTION 'Solo puedes aprobar la versión que está actualmente en revisión.';
    END IF;
    UPDATE public.script_versions
      SET status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), review_comment = p_comment
      WHERE id = p_version_id;
  ELSIF p_action = 'request_changes' THEN
    IF v_status <> 'in_review' THEN
      RAISE EXCEPTION 'Solo puedes solicitar cambios sobre la versión que está en revisión.';
    END IF;
    IF p_comment IS NULL OR char_length(trim(p_comment)) = 0 THEN
      RAISE EXCEPTION 'Explica los cambios necesarios.';
    END IF;
    UPDATE public.script_versions
      SET status = 'changes_requested', reviewed_by = auth.uid(), reviewed_at = now(), review_comment = p_comment
      WHERE id = p_version_id;
  ELSE
    RAISE EXCEPTION 'Acción de revisión no válida.';
  END IF;

  INSERT INTO public.approvals (script_version_id, user_id, reviewer_id, version_number, action, comment)
  VALUES (
    p_version_id,
    v_owner,
    CASE WHEN p_action = 'submit' THEN NULL ELSE auth.uid() END,
    v_version,
    CASE WHEN p_action = 'submit' THEN 'submitted' WHEN p_action = 'approve' THEN 'approved' ELSE 'changes_requested' END,
    p_comment
  );
END;
$$;
REVOKE ALL ON FUNCTION public.review_script_version(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.review_script_version(uuid, text, text) TO authenticated;
