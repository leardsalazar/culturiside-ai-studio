import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clearDemoData, createDemoData, getWorkspaceData, initializeDefaultAgents } from "./workspace.server";

const id = z.string().uuid();
const projectFields = {
  title: z.string().trim().min(1, "Escribe un título").max(160),
  description: z.string().trim().max(2000),
  format: z.enum(["video", "documental", "podcast", "short", "serie"]),
  status: z.enum(["planning", "production", "review", "completed", "archived"]),
  targetAudience: z.string().trim().max(300),
};
const sourcesSchema = z.array(z.string().trim().min(1).max(500)).max(30);
const eventFields = {
  projectId: id.nullable(),
  scriptId: id.nullable(),
  title: z.string().trim().min(1).max(180),
  scheduledFor: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Fecha no válida"),
  status: z.enum(["planned", "in_production", "ready", "completed"]),
  notes: z.string().trim().max(2000),
};

export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => getWorkspaceData(context.supabase));

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object(projectFields).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("projects").insert({
      user_id: context.userId,
      title: data.title,
      description: data.description,
      format: data.format,
      status: data.status,
      target_audience: data.targetAudience,
    }).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const updateProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id, ...projectFields }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("projects").update({
      title: data.title,
      description: data.description,
      format: data.format,
      status: data.status,
      target_audience: data.targetAudience,
    }).eq("id", data.id).eq("user_id", context.userId).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("projects").delete().eq("id", data.id).eq("user_id", context.userId);
    if (result.error) throw new Error(result.error.message);
  });

export const createScript = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    projectId: id,
    title: z.string().trim().min(1).max(180),
    content: z.string().max(100000),
    sources: sourcesSchema,
  }).parse(data))
  .handler(async ({ data, context }) => {
    const script = await context.supabase.from("scripts").insert({
      user_id: context.userId,
      project_id: data.projectId,
      title: data.title,
    }).select("id").single();
    if (script.error) throw new Error(script.error.message);
    const version = await context.supabase.from("script_versions").insert({
      user_id: context.userId,
      script_id: script.data.id,
      version_number: 1,
      content: data.content,
      sources: data.sources,
    });
    if (version.error) {
      await context.supabase.from("scripts").delete().eq("id", script.data.id).eq("user_id", context.userId);
      throw new Error(version.error.message);
    }
    return script.data;
  });

export const saveScriptVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    scriptId: id,
    content: z.string().max(100000),
    sources: sourcesSchema,
  }).parse(data))
  .handler(async ({ data, context }) => {
    const script = await context.supabase.from("scripts").select("id").eq("id", data.scriptId).eq("user_id", context.userId).single();
    if (script.error) throw new Error("El guion no existe o no tienes acceso.");
    const latest = await context.supabase.from("script_versions").select("version_number").eq("script_id", data.scriptId).eq("user_id", context.userId).order("version_number", { ascending: false }).limit(1).maybeSingle();
    if (latest.error) throw new Error(latest.error.message);
    const nextVersion = (latest.data?.version_number ?? 0) + 1;
    const result = await context.supabase.from("script_versions").insert({
      user_id: context.userId,
      script_id: data.scriptId,
      version_number: nextVersion,
      content: data.content,
      sources: data.sources,
      status: "draft",
    }).select("id, version_number").single();
    if (result.error) throw new Error(result.error.message);
    await context.supabase.from("scripts").update({ updated_at: new Date().toISOString() }).eq("id", data.scriptId).eq("user_id", context.userId);
    return result.data;
  });

export const deleteScript = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("scripts").delete().eq("id", data.id).eq("user_id", context.userId);
    if (result.error) throw new Error(result.error.message);
  });

export const reviewVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    versionId: id,
    action: z.enum(["submit", "approve", "request_changes"]),
    comment: z.string().trim().max(2000).optional(),
  }).parse(data))
  .handler(async ({ data, context }) => {
    const args = { p_version_id: data.versionId, p_action: data.action };
    const result = await context.supabase.rpc("review_script_version", data.comment ? { ...args, p_comment: data.comment } : args);
    if (result.error) throw new Error(result.error.message);
  });

export const createEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object(eventFields).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("calendar_events").insert({
      user_id: context.userId,
      project_id: data.projectId,
      script_id: data.scriptId,
      title: data.title,
      scheduled_for: new Date(data.scheduledFor).toISOString(),
      status: data.status,
      notes: data.notes,
    }).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const updateEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id, ...eventFields }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("calendar_events").update({
      project_id: data.projectId,
      script_id: data.scriptId,
      title: data.title,
      scheduled_for: new Date(data.scheduledFor).toISOString(),
      status: data.status,
      notes: data.notes,
    }).eq("id", data.id).eq("user_id", context.userId).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const deleteEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("calendar_events").delete().eq("id", data.id).eq("user_id", context.userId);
    if (result.error) throw new Error(result.error.message);
  });

export const initializeAgents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => initializeDefaultAgents(context.supabase, context.userId));

export const updateAgent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id,
    name: z.string().trim().min(1).max(100),
    instructions: z.string().trim().max(10000),
    status: z.enum(["configured", "paused"]),
  }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("agents").update({ name: data.name, instructions: data.instructions, status: data.status }).eq("id", data.id).eq("user_id", context.userId).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const deleteAgent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("agents").delete().eq("id", data.id).eq("user_id", context.userId);
    if (result.error) throw new Error(result.error.message);
  });

export const createAgentTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    agentId: id,
    projectId: id.nullable(),
    title: z.string().trim().min(1).max(180),
    priority: z.enum(["low", "medium", "high"]),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("agent_tasks").insert({
      user_id: context.userId,
      agent_id: data.agentId,
      project_id: data.projectId,
      title: data.title,
      priority: data.priority,
      due_date: data.dueDate,
    }).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const updateAgentTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id, status: z.enum(["pending", "in_progress", "completed"]) }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("agent_tasks").update({ status: data.status }).eq("id", data.id).eq("user_id", context.userId).select("id").single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const deleteAgentTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id }).parse(data))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("agent_tasks").delete().eq("id", data.id).eq("user_id", context.userId);
    if (result.error) throw new Error(result.error.message);
  });

export const loadDemo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => createDemoData(context.supabase, context.userId));

export const clearDemo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => clearDemoData(context.supabase, context.userId));
