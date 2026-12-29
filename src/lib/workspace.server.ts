import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Agent, WorkspaceData } from "./workspace-types";

type Db = SupabaseClient<Database>;

const agentCatalog = [
  { role_key: "researcher", name: "Investigador", description: "Organiza hipótesis, fuentes y líneas de investigación.", instructions: "Define preguntas, registra fuentes y separa hechos de hipótesis. No ejecutes investigación automática sin un proveedor conectado." },
  { role_key: "verifier", name: "Verificador", description: "Contrasta afirmaciones y documenta el nivel de confianza.", instructions: "Revisa cada afirmación contra las fuentes aportadas y señala las que no puedan confirmarse." },
  { role_key: "writer", name: "Guionista", description: "Estructura borradores y mantiene el tono editorial.", instructions: "Trabaja sobre briefs y fuentes existentes. Toda salida futura deberá pasar por revisión humana." },
  { role_key: "producer", name: "Productor", description: "Coordina recursos, tareas y dependencias de producción.", instructions: "Descompón el trabajo en tareas y registra responsables y fechas cuando estén disponibles." },
  { role_key: "editor", name: "Editor", description: "Revisa ritmo, continuidad y consistencia del guion.", instructions: "Propón cambios concretos sin alterar la versión aprobada; cada cambio crea una nueva versión." },
  { role_key: "seo", name: "SEO", description: "Prepara títulos, descripciones y palabras clave para revisión.", instructions: "No publiques metadatos ni contenido. Prepara recomendaciones para validación humana." },
  { role_key: "analyst", name: "Analista", description: "Define métricas y aprendizajes cuando existan datos reales.", instructions: "No inventes métricas. Trabaja únicamente con datos disponibles y documenta su procedencia." },
];

export async function getWorkspaceData(db: Db): Promise<WorkspaceData> {
  const [projects, scripts, versions, approvals, events, agents, tasks, audit] = await Promise.all([
    db.from("projects").select("*").order("updated_at", { ascending: false }),
    db.from("scripts").select("*").order("updated_at", { ascending: false }),
    db.from("script_versions").select("*").order("created_at", { ascending: false }),
    db.from("approvals").select("*").order("created_at", { ascending: false }).limit(300),
    db.from("calendar_events").select("*").order("scheduled_for", { ascending: true }),
    db.from("agents").select("*").order("created_at", { ascending: true }),
    db.from("agent_tasks").select("*").order("created_at", { ascending: false }),
    db.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(300),
  ]);
  const results = [projects, scripts, versions, approvals, events, agents, tasks, audit];
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  return {
    projects: projects.data ?? [],
    scripts: scripts.data ?? [],
    versions: versions.data ?? [],
    approvals: approvals.data ?? [],
    events: events.data ?? [],
    agents: agents.data ?? [],
    tasks: tasks.data ?? [],
    audit: audit.data ?? [],
  };
}

export async function initializeDefaultAgents(db: Db, userId: string, isDemo = false): Promise<Agent[]> {
  const existing = await db.from("agents").select("role_key").eq("user_id", userId).eq("is_demo", isDemo);
  if (existing.error) throw new Error(existing.error.message);
  const keys = new Set((existing.data ?? []).map((agent) => agent.role_key));
  const missing = agentCatalog.filter((agent) => !keys.has(agent.role_key));
  if (missing.length > 0) {
    const inserted = await db.from("agents").insert(missing.map((agent) => ({
      ...agent,
      user_id: userId,
      is_demo: isDemo,
      status: "configured",
      configuration: { language: "es", provider: "not_connected", execution: "configuration_only" },
    })));
    if (inserted.error) throw new Error(inserted.error.message);
  }
  const all = await db.from("agents").select("*").eq("user_id", userId).eq("is_demo", isDemo).order("created_at");
  if (all.error) throw new Error(all.error.message);
  return all.data ?? [];
}

export async function createDemoData(db: Db, userId: string) {
  const existing = await db.from("projects").select("id").eq("user_id", userId).eq("is_demo", true).limit(1);
  if (existing.error) throw new Error(existing.error.message);
  if ((existing.data ?? []).length > 0) throw new Error("Ya existe una demostración. Elimínala antes de cargarla de nuevo.");

  const project = await db.from("projects").insert({
    user_id: userId,
    title: "DEMO · Memoria viva de los barrios",
    description: "Proyecto audiovisual de demostración sobre historias orales y patrimonio cultural urbano.",
    format: "documental",
    status: "review",
    target_audience: "Público general interesado en cultura y memoria local",
    is_demo: true,
  }).select("id").single();
  if (project.error) throw new Error(project.error.message);

  const script = await db.from("scripts").insert({
    user_id: userId,
    project_id: project.data.id,
    title: "DEMO · Episodio 1: Las voces del mercado",
    is_demo: true,
  }).select("id").single();
  if (script.error) throw new Error(script.error.message);

  const first = await db.from("script_versions").insert({
    user_id: userId,
    script_id: script.data.id,
    version_number: 1,
    content: "INT. MERCADO CENTRAL — MAÑANA\n\nUna vendedora abre su puesto mientras el mercado despierta. Las historias del barrio aparecen en los gestos cotidianos.\n\nVENDEDORA: Cada puesto guarda una historia que merece ser escuchada.",
    sources: ["https://example.org/demo/fuente-oral", "Cuaderno de campo DEMO · entrevista simulada"],
    is_demo: true,
  }).select("id").single();
  if (first.error) throw new Error(first.error.message);
  const submitFirst = await db.rpc("review_script_version", { p_version_id: first.data.id, p_action: "submit" });
  if (submitFirst.error) throw new Error(submitFirst.error.message);
  const approveFirst = await db.rpc("review_script_version", { p_version_id: first.data.id, p_action: "approve", p_comment: "Versión demo aprobada para mostrar el flujo de revisión." });
  if (approveFirst.error) throw new Error(approveFirst.error.message);

  const second = await db.from("script_versions").insert({
    user_id: userId,
    script_id: script.data.id,
    version_number: 2,
    content: "INT. MERCADO CENTRAL — MAÑANA\n\nUna vendedora abre su puesto. Fuera, el barrio cambia; dentro, las conversaciones conservan décadas de memoria.\n\nVENDEDORA: Cada puesto guarda una historia. Esta es la nuestra.\n\nCORTE A: Detalle de fotografías antiguas junto a la caja registradora.",
    sources: ["https://example.org/demo/fuente-oral", "Cuaderno de campo DEMO · entrevista simulada"],
    is_demo: true,
  }).select("id").single();
  if (second.error) throw new Error(second.error.message);
  const submitSecond = await db.rpc("review_script_version", { p_version_id: second.data.id, p_action: "submit" });
  if (submitSecond.error) throw new Error(submitSecond.error.message);

  const agents = await initializeDefaultAgents(db, userId, true);
  const researcher = agents.find((agent) => agent.role_key === "researcher");
  const writer = agents.find((agent) => agent.role_key === "writer");
  const tasks = [
    ...(researcher ? [{ user_id: userId, agent_id: researcher.id, project_id: project.data.id, title: "DEMO · Revisar fuentes del episodio", status: "in_progress", priority: "high", is_demo: true }] : []),
    ...(writer ? [{ user_id: userId, agent_id: writer.id, project_id: project.data.id, title: "DEMO · Preparar propuesta de escena final", status: "pending", priority: "medium", is_demo: true }] : []),
  ];
  if (tasks.length > 0) {
    const inserted = await db.from("agent_tasks").insert(tasks);
    if (inserted.error) throw new Error(inserted.error.message);
  }

  const events = await db.from("calendar_events").insert([
    { user_id: userId, project_id: project.data.id, script_id: script.data.id, title: "DEMO · Revisión editorial del episodio 1", scheduled_for: new Date(Date.now() + 2 * 86400000).toISOString(), status: "planned", notes: "Evento ficticio para explorar el calendario.", is_demo: true },
    { user_id: userId, project_id: project.data.id, title: "DEMO · Sesión de entrevistas", scheduled_for: new Date(Date.now() + 7 * 86400000).toISOString(), status: "planned", notes: "No representa una publicación ni una reserva real.", is_demo: true },
  ]);
  if (events.error) throw new Error(events.error.message);
}

export async function clearDemoData(db: Db, userId: string) {
  const [projects, events, agents] = await Promise.all([
    db.from("projects").delete().eq("user_id", userId).eq("is_demo", true),
    db.from("calendar_events").delete().eq("user_id", userId).eq("is_demo", true),
    db.from("agents").delete().eq("user_id", userId).eq("is_demo", true),
  ]);
  const failed = [projects, events, agents].find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
}
