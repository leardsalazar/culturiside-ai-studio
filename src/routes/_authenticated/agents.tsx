import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bot, CheckCircle2, Edit3, Loader2, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { DemoControls } from "@/components/demo-controls";
import { AgentForm } from "@/components/forms/agent-form";
import { TaskForm } from "@/components/forms/task-form";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { deleteAgent, deleteAgentTask, initializeAgents, updateAgentTask } from "@/lib/workspace.functions";
import { errorMessage, formatDate } from "@/lib/workspace-utils";
import type { Agent } from "@/lib/workspace-types";

export const Route = createFileRoute("/_authenticated/agents")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Agentes · Culturiside AI Studio" },
    { name: "description", content: "Configura roles editoriales y gestiona sus tareas sin simular ejecuciones de IA." },
    { property: "og:title", content: "Agentes · Culturiside AI Studio" },
    { property: "og:description", content: "Roles, instrucciones y tareas con ejecución honesta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AgentsPage,
});

function AgentsPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Agent | null>(null);
  const [taskAgent, setTaskAgent] = useState("");
  const [taskOpen, setTaskOpen] = useState(false);
  const initFn = useServerFn(initializeAgents);
  const updateTaskFn = useServerFn(updateAgentTask);
  const deleteTaskFn = useServerFn(deleteAgentTask);
  const deleteAgentFn = useServerFn(deleteAgent);
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["workspace"] }); };
  const initialize = useMutation({ mutationFn: () => initFn(), onSuccess: async () => { toast.success("Los 7 roles están configurados"); await refresh(); }, onError: (error) => toast.error(errorMessage(error)) });
  const updateTask = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) => updateTaskFn({ data: { id, status: status as "pending" | "in_progress" | "completed" } }), onSuccess: refresh, onError: (error) => toast.error(errorMessage(error)) });
  const deleteTask = useMutation({ mutationFn: (id: string) => deleteTaskFn({ data: { id } }), onSuccess: refresh, onError: (error) => toast.error(errorMessage(error)) });
  const removeAgent = useMutation({ mutationFn: (id: string) => deleteAgentFn({ data: { id } }), onSuccess: async () => { toast.success("Agente eliminado"); await refresh(); }, onError: (error) => toast.error(errorMessage(error)) });
  const hasDemo = data.projects.some((project) => project.is_demo) || data.agents.some((agent) => agent.is_demo);
  const realAgents = data.agents.filter((agent) => !agent.is_demo);
  const agents = realAgents.length > 0 ? realAgents : data.agents;

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Configuración editorial" title="Agentes y tareas" description="Define roles, instrucciones y trabajo pendiente. En fase 1 no hay proveedores conectados ni ejecuciones reales de IA." actions={<><DemoControls hasDemo={hasDemo} /><Button size="sm" variant="outline" disabled={initialize.isPending} onClick={() => initialize.mutate()}>{initialize.isPending ? <Loader2 className="animate-spin" /> : <Settings2 />}Completar catálogo</Button><Button size="sm" disabled={agents.length === 0} onClick={() => { setTaskAgent(agents[0]?.id ?? ""); setTaskOpen(true); }}><Plus />Nueva tarea</Button></>} />
      <div className="rounded-xl border border-info/20 bg-info/5 p-4 text-sm leading-6 text-info"><strong className="font-semibold">Configurado no significa ejecutado.</strong> Los estados indican disponibilidad de la configuración. Las tareas son registros de trabajo; ninguna se presenta como generación automática.</div>
      {agents.length === 0 ? (
        <EmptyState icon={Bot} title="Configura tu equipo editorial" description="Crea los siete roles iniciales: investigador, verificador, guionista, productor, editor, SEO y analista."><Button onClick={() => initialize.mutate()} disabled={initialize.isPending}>{initialize.isPending ? <Loader2 className="animate-spin" /> : <Bot />}Configurar los 7 agentes</Button></EmptyState>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">{agents.map((agent) => {
          const tasks = data.tasks.filter((task) => task.agent_id === agent.id);
          const completed = tasks.filter((task) => task.status === "completed").length;
          return <Card key={agent.id} className="bg-card/70"><CardHeader><div className="flex items-start justify-between gap-3"><div className="flex gap-3"><div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Bot className="size-5" /></div><div><div className="flex items-center gap-2"><CardTitle className="font-display text-base">{agent.name}</CardTitle>{agent.is_demo && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">DEMO</span>}</div><p className="mt-1 text-xs leading-5 text-muted-foreground">{agent.description}</p></div></div><StatusBadge status={agent.status} /></div></CardHeader><CardContent>
            <div className="rounded-lg bg-background/45 p-3"><p className="line-clamp-2 text-xs leading-5 text-muted-foreground">{agent.instructions}</p></div>
            <div className="mt-4 flex items-center justify-between"><p className="text-xs text-muted-foreground"><CheckCircle2 className="mr-1 inline size-3.5 text-success" />{completed}/{tasks.length} tareas completadas</p><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => { setTaskAgent(agent.id); setTaskOpen(true); }}><Plus />Tarea</Button><Button size="icon-sm" variant="ghost" aria-label={`Configurar ${agent.name}`} onClick={() => setEditing(agent)}><Edit3 /></Button><Button size="icon-sm" variant="ghost" aria-label={`Eliminar ${agent.name}`} onClick={() => { if (window.confirm(`¿Eliminar ${agent.name} y sus tareas?`)) removeAgent.mutate(agent.id); }}><Trash2 className="text-destructive" /></Button></div></div>
            {tasks.length > 0 && <div className="mt-4 space-y-2 border-t pt-4">{tasks.slice(0, 4).map((task) => <div key={task.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-background/30 p-3"><div className="min-w-0"><p className={`truncate text-xs font-medium ${task.status === "completed" ? "line-through text-muted-foreground" : ""}`}>{task.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{task.due_date ? `Vence ${formatDate(task.due_date)}` : "Sin fecha"} · {task.priority === "high" ? "Alta" : task.priority === "low" ? "Baja" : "Media"}</p></div><div className="flex items-center gap-1"><Select value={task.status} onValueChange={(status) => updateTask.mutate({ id: task.id, status })}><SelectTrigger size="sm" className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">Pendiente</SelectItem><SelectItem value="in_progress">En curso</SelectItem><SelectItem value="completed">Completada</SelectItem></SelectContent></Select><Button variant="ghost" size="icon-sm" aria-label="Eliminar tarea" onClick={() => deleteTask.mutate(task.id)}><Trash2 /></Button></div></div>)}</div>}
          </CardContent></Card>;
        })}</div>
      )}
      <AgentForm agent={editing} open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }} />
      <TaskForm agents={agents} projects={data.projects} initialAgentId={taskAgent} open={taskOpen} onOpenChange={setTaskOpen} />
    </div>
  );
}
