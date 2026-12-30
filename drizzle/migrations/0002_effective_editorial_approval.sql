-- Culturiside AI Studio: aprobación vigente derivada de la última versión.
-- Aplicar después de 0000 y 0001; probar primero en un entorno de pruebas.
-- No modifica ni elimina aprobaciones históricas.

CREATE OR REPLACE VIEW public.current_script_approval
WITH (security_invoker = true)
AS
SELECT
  s.id AS script_id,
  v.id AS latest_version_id,
  v.version_number AS latest_version_number,
  v.status AS latest_version_status,
  (v.status = 'approved' AND v.reviewed_by IS NOT NULL AND v.reviewed_at IS NOT NULL) AS is_currently_approved,
  CASE WHEN v.status = 'approved' THEN v.reviewed_by ELSE NULL END AS approved_by,
  CASE WHEN v.status = 'approved' THEN v.reviewed_at ELSE NULL END AS approved_at
FROM public.scripts s
JOIN LATERAL (
  SELECT sv.id, sv.version_number, sv.status, sv.reviewed_by, sv.reviewed_at
  FROM public.script_versions sv
  WHERE sv.script_id = s.id AND sv.user_id = s.user_id
  ORDER BY sv.version_number DESC
  LIMIT 1
) v ON true;

REVOKE ALL ON public.current_script_approval FROM PUBLIC, anon;
GRANT SELECT ON public.current_script_approval TO authenticated;

COMMENT ON VIEW public.current_script_approval IS
'Only the latest script version can carry effective approval; earlier approvals remain in audit history.';
