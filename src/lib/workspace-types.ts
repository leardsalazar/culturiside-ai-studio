import type { Tables } from "@/integrations/supabase/types";

export type Project = Tables<"projects">;
export type Script = Tables<"scripts">;
export type ScriptVersion = Tables<"script_versions">;
export type Approval = Tables<"approvals">;
export type CalendarEvent = Tables<"calendar_events">;
export type Agent = Tables<"agents">;
export type AgentTask = Tables<"agent_tasks">;
export type AuditLog = Tables<"audit_logs">;

export type WorkspaceData = {
  projects: Project[];
  scripts: Script[];
  versions: ScriptVersion[];
  approvals: Approval[];
  events: CalendarEvent[];
  agents: Agent[];
  tasks: AgentTask[];
  audit: AuditLog[];
};

export const projectStatusLabels: Record<string, string> = {
  planning: "Planificación",
  production: "En producción",
  review: "En revisión",
  completed: "Completado",
  archived: "Archivado",
};

export const versionStatusLabels: Record<string, string> = {
  draft: "Borrador",
  in_review: "En revisión",
  changes_requested: "Cambios solicitados",
  approved: "Aprobado",
};

export const eventStatusLabels: Record<string, string> = {
  planned: "Planificado",
  in_production: "En producción",
  ready: "Listo",
  completed: "Completado",
};

export const entityLabels: Record<string, string> = {
  projects: "Proyecto",
  scripts: "Guion",
  script_versions: "Versión de guion",
  approvals: "Revisión",
  calendar_events: "Evento editorial",
  agents: "Agente",
  agent_tasks: "Tarea de agente",
};
