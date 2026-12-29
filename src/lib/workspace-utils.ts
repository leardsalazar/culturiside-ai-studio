import type { ScriptVersion } from "./workspace-types";

export function latestVersionsByScript(versions: ScriptVersion[]) {
  const map = new Map<string, ScriptVersion>();
  for (const version of versions) {
    const current = map.get(version.script_id);
    if (!current || version.version_number > current.version_number) map.set(version.script_id, version);
  }
  return map;
}

export function formatDate(value: string | null, withTime = false) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-ES", withTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Ha ocurrido un error inesperado";
}
