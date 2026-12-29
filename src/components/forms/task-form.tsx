import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createAgentTask } from "@/lib/workspace.functions";
import type { Agent, Project } from "@/lib/workspace-types";
import { errorMessage } from "@/lib/workspace-utils";

export function TaskForm({ agents, projects, initialAgentId, open, onOpenChange }: { agents: Agent[]; projects: Project[]; initialAgentId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [agentId, setAgentId] = useState("");
  const [projectId, setProjectId] = useState("none");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const queryClient = useQueryClient();
  const create = useServerFn(createAgentTask);
  useEffect(() => { if (open) { setAgentId(initialAgentId || agents[0]?.id || ""); setProjectId("none"); setTitle(""); setPriority("medium"); setDueDate(""); } }, [open, initialAgentId, agents]);
  const mutation = useMutation({
    mutationFn: () => create({ data: { agentId, projectId: projectId === "none" ? null : projectId, title, priority: priority as "low" | "medium" | "high", dueDate: dueDate || null } }),
    onSuccess: async () => { toast.success("Tarea creada"); onOpenChange(false); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(); };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="bg-card"><DialogHeader><DialogTitle>Nueva tarea</DialogTitle><DialogDescription>Asigna trabajo manual a un rol configurado. No es una ejecución de IA.</DialogDescription></DialogHeader><form id="task-form" onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label>Agente</Label><Select value={agentId} onValueChange={setAgentId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{agents.map((agent) => <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="task-title">Tarea</Label><Input id="task-title" required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Describe el trabajo pendiente" /></div><div className="space-y-2"><Label>Proyecto</Label><Select value={projectId} onValueChange={setProjectId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sin proyecto</SelectItem>{projects.map((project) => <SelectItem key={project.id} value={project.id}>{project.title}</SelectItem>)}</SelectContent></Select></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Prioridad</Label><Select value={priority} onValueChange={setPriority}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="low">Baja</SelectItem><SelectItem value="medium">Media</SelectItem><SelectItem value="high">Alta</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label htmlFor="task-date">Fecha límite</Label><Input id="task-date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div></div></form><DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" form="task-form" disabled={mutation.isPending || !agentId || !title.trim()}>{mutation.isPending && <Loader2 className="animate-spin" />}Crear tarea</Button></DialogFooter></DialogContent></Dialog>;
}
