-- Culturiside AI Studio / Etapa 6
-- Aplicar despues de 0000, 0001 y 0002 en un entorno de pruebas.
-- Las funciones se ejecutan como el usuario autenticado y respetan RLS.

CREATE OR REPLACE FUNCTION public.create_script_atomic(
  p_project_id uuid, p_title text, p_content text, p_sources jsonb
)
RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_script_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Autenticacion requerida'; END IF;
  IF p_title IS NULL OR char_length(trim(p_title)) NOT BETWEEN 1 AND 180 THEN
    RAISE EXCEPTION 'Titulo invalido';
  END IF;
  IF p_content IS NULL OR char_length(p_content) > 100000 THEN
    RAISE EXCEPTION 'Contenido invalido';
  END IF;
  IF p_sources IS NULL OR jsonb_typeof(p_sources) <> 'array'
     OR jsonb_array_length(p_sources) > 30
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_sources) AS e(value)
                WHERE jsonb_typeof(e.value) <> 'string'
                   OR char_length(trim(e.value #>> '{}')) NOT BETWEEN 1 AND 500) THEN
    RAISE EXCEPTION 'Fuentes invalidas';
  END IF;
  PERFORM 1 FROM public.projects WHERE id = p_project_id AND user_id = v_user;
  IF NOT FOUND THEN RAISE EXCEPTION 'Proyecto no disponible'; END IF;

  INSERT INTO public.scripts (project_id, user_id, title)
  VALUES (p_project_id, v_user, trim(p_title)) RETURNING id INTO v_script_id;

  INSERT INTO public.script_versions (script_id, user_id, version_number, content, sources, status)
  VALUES (v_script_id, v_user, 1, p_content, p_sources, 'draft');

  RETURN v_script_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_script_version_atomic(
  p_script_id uuid, p_content text, p_sources jsonb
)
RETURNS TABLE(id uuid, version_number integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_next integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Autenticacion requerida'; END IF;
  IF p_content IS NULL OR char_length(p_content) > 100000 THEN
    RAISE EXCEPTION 'Contenido invalido';
  END IF;
  IF p_sources IS NULL OR jsonb_typeof(p_sources) <> 'array'
     OR jsonb_array_length(p_sources) > 30
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_sources) AS e(value)
                WHERE jsonb_typeof(e.value) <> 'string'
                   OR char_length(trim(e.value #>> '{}')) NOT BETWEEN 1 AND 500) THEN
    RAISE EXCEPTION 'Fuentes invalidas';
  END IF;

  -- El mismo bloqueo es utilizado por la guarda de insercion de 0001.
  PERFORM 1 FROM public.scripts WHERE scripts.id = p_script_id AND scripts.user_id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Guion no disponible'; END IF;

  SELECT COALESCE(MAX(sv.version_number), 0) + 1 INTO v_next
  FROM public.script_versions sv WHERE sv.script_id = p_script_id;

  RETURN QUERY
    INSERT INTO public.script_versions (script_id, user_id, version_number, content, sources, status)
    VALUES (p_script_id, v_user, v_next, p_content, p_sources, 'draft')
    RETURNING script_versions.id, script_versions.version_number;

  UPDATE public.scripts SET updated_at = now()
  WHERE scripts.id = p_script_id AND scripts.user_id = v_user;
END;
$$;

REVOKE ALL ON FUNCTION public.create_script_atomic(uuid, text, text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_script_version_atomic(uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_script_atomic(uuid, text, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_script_version_atomic(uuid, text, jsonb) TO authenticated;
