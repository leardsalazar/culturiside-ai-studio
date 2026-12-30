-- Culturiside AI Studio: guardas de integridad editorial
-- Ejecutar en entorno de pruebas y revisar antes de aplicar en producción.

-- Bloquea inserciones concurrentes del mismo guion hasta confirmar la transacción.
-- La restricción UNIQUE (script_id, version_number) existente sigue siendo la última defensa.
CREATE OR REPLACE FUNCTION public.guard_script_version_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
  v_last_version integer;
BEGIN
  PERFORM 1 FROM public.scripts WHERE id = NEW.script_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El guion no existe o no tienes acceso.';
  END IF;
  SELECT COALESCE(MAX(version_number), 0) INTO v_last_version
  FROM public.script_versions WHERE script_id = NEW.script_id;
  IF NEW.version_number <> v_last_version + 1 THEN
    RAISE EXCEPTION 'Número de versión desactualizado. Recarga el guion y vuelve a guardar.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS script_version_insert_guard ON public.script_versions;
CREATE TRIGGER script_version_insert_guard BEFORE INSERT ON public.script_versions
FOR EACH ROW EXECUTE FUNCTION public.guard_script_version_insert();

-- Sustituye el RPC de aprobación: solo la versión más reciente puede enviarse,
-- aprobarse o recibir solicitudes de cambios. Conserva el registro histórico.
CREATE OR REPLACE FUNCTION public.review_script_version(p_version_id uuid, p_action text, p_comment text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_status text;
  v_owner uuid;
  v_version integer;
  v_script_id uuid;
  v_latest integer;
BEGIN
  SELECT script_id INTO v_script_id FROM public.script_versions WHERE id = p_version_id;
  IF v_script_id IS NULL THEN RAISE EXCEPTION 'Versión no encontrada.'; END IF;
  -- Serializa revisiones con inserciones de versiones del mismo guion.
  PERFORM 1 FROM public.scripts WHERE id = v_script_id FOR UPDATE;
  SELECT status, user_id, version_number INTO v_status, v_owner, v_version
  FROM public.script_versions WHERE id = p_version_id FOR UPDATE;
  IF NOT FOUND OR v_owner IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'No tienes acceso a esta versión.';
  END IF;
  SELECT MAX(version_number) INTO v_latest FROM public.script_versions WHERE script_id = v_script_id;
  IF v_version IS DISTINCT FROM v_latest THEN
    RAISE EXCEPTION 'No puedes revisar una versión antigua. Abre la versión más reciente.';
  END IF;
  IF p_action = 'submit' THEN
    IF v_status NOT IN ('draft', 'changes_requested') THEN
      RAISE EXCEPTION 'Solo un borrador o una versión con cambios solicitados puede enviarse a revisión.';
    END IF;
    UPDATE public.script_versions SET status = 'in_review', submitted_at = now(),
      reviewed_by = NULL, reviewed_at = NULL, review_comment = NULL WHERE id = p_version_id;
  ELSIF p_action = 'approve' THEN
    IF v_status <> 'in_review' THEN RAISE EXCEPTION 'Solo puedes aprobar la versión en revisión.'; END IF;
    UPDATE public.script_versions SET status = 'approved', reviewed_by = auth.uid(),
      reviewed_at = now(), review_comment = p_comment WHERE id = p_version_id;
  ELSIF p_action = 'request_changes' THEN
    IF v_status <> 'in_review' THEN RAISE EXCEPTION 'La versión no está en revisión.'; END IF;
    IF p_comment IS NULL OR char_length(trim(p_comment)) = 0 THEN
      RAISE EXCEPTION 'Explica los cambios necesarios.';
    END IF;
    UPDATE public.script_versions SET status = 'changes_requested', reviewed_by = auth.uid(),
      reviewed_at = now(), review_comment = p_comment WHERE id = p_version_id;
  ELSE
    RAISE EXCEPTION 'Acción de revisión no válida.';
  END IF;
  INSERT INTO public.approvals (script_version_id, user_id, reviewer_id, version_number, action, comment)
  VALUES (p_version_id, v_owner,
    CASE WHEN p_action = 'submit' THEN NULL ELSE auth.uid() END,
    v_version,
    CASE WHEN p_action = 'submit' THEN 'submitted' WHEN p_action = 'approve' THEN 'approved' ELSE 'changes_requested' END,
    p_comment);
END;
$$;
REVOKE ALL ON FUNCTION public.review_script_version(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.review_script_version(uuid, text, text) TO authenticated;
