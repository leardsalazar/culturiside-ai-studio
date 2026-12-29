import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateAgent } from "@/lib/workspace.functions";
import type { Agent } from "@/lib/workspace-types";
import { errorMessage } from "@/lib/workspace-utils";

export function AgentForm({ agent, open, onOpenChange }: { agent: Agent | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [status, setStatus] = useState("configured");
  const queryClient = useQueryClient();
  const update = useServerFn(updateAgent);
  useEffect(() => { if (open && agent) { setName(agent.name); setInstructions(agent.instructions); setStatus(agent.status); } }, [open, agent]);
  const mutation = useMutation({
    mutationFn: () => update({ data: { id: agent?.id ?? "", name, instructions, status: status as "configured" | "paused" } }),
    onSuccess: async () => { toast.success("Configuración guardada"); onOpenChange(false); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(); };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="bg-card sm:max-w-xl"><DialogHeader><DialogTitle>Configurar {agent?.name}</DialogTitle><DialogDescription>Esta configuración define el rol y sus instrucciones. No conecta ni ejecuta un proveedor de IA.</DialogDescription></DialogHeader><form id="agent-form" onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="agent-name">Nombre</Label><Input id="agent-name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></div><div className="space-y-2"><Label>Estado</Label><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="configured">Configurado</SelectItem><SelectItem value="paused">Pausado</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label htmlFor="agent-instructions">Instrucciones</Label><Textarea id="agent-instructions" rows={8} maxLength={10000} value={instructions} onChange={(event) => setInstructions(event.target.value)} /></div></form><DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" form="agent-form" disabled={mutation.isPending || !name.trim()}>{mutation.isPending && <Loader2 className="animate-spin" />}Guardar configuración</Button></DialogFooter></DialogContent></Dialog>;
}
