import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createEvent, updateEvent } from "@/lib/workspace.functions";
import type { CalendarEvent, Project, Script } from "@/lib/workspace-types";
import { errorMessage } from "@/lib/workspace-utils";

export function EventForm({ event, projects, scripts, open, onOpenChange, onDelete }: { event: CalendarEvent | null; projects: Project[]; scripts: Script[]; open: boolean; onOpenChange: (open: boolean) => void; onDelete: () => void }) {
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("none");
  const [scriptId, setScriptId] = useState("none");
  const [scheduledFor, setScheduledFor] = useState("");
  const [status, setStatus] = useState("planned");
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();
  const create = useServerFn(createEvent);
  const update = useServerFn(updateEvent);
  useEffect(() => {
    if (!open) return;
    setTitle(event?.title ?? "");
    setProjectId(event?.project_id ?? "none");
    setScriptId(event?.script_id ?? "none");
    setScheduledFor(event ? format(new Date(event.scheduled_for), "yyyy-MM-dd'T'HH:mm") : format(new Date(), "yyyy-MM-dd'T'09:00"));
    setStatus(event?.status ?? "planned");
    setNotes(event?.notes ?? "");
  }, [open, event]);
  const mutation = useMutation({
    mutationFn: () => {
      const data = { title, projectId: projectId === "none" ? null : projectId, scriptId: scriptId === "none" ? null : scriptId, scheduledFor, status: status as "planned" | "in_production" | "ready" | "completed", notes };
      return event ? update({ data: { ...data, id: event.id } }) : create({ data });
    },
    onSuccess: async () => { toast.success(event ? "Evento actualizado" : "Evento planificado"); onOpenChange(false); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const availableScripts = scripts.filter((script) => projectId === "none" || script.project_id === projectId);
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-xl">
        <DialogHeader><DialogTitle>{event ? "Editar evento" : "Planificar evento"}</DialogTitle><DialogDescription>La planificación no publica contenido ni conecta con plataformas externas.</DialogDescription></DialogHeader>
        <form id="event-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="event-title">Título</Label><Input id="event-title" required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Revisión, grabación, entrega…" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Proyecto</Label><Select value={projectId} onValueChange={(value) => { setProjectId(value); setScriptId("none"); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sin proyecto</SelectItem>{projects.map((project) => <SelectItem key={project.id} value={project.id}>{project.title}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Guion</Label><Select value={scriptId} onValueChange={setScriptId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sin guion</SelectItem>{availableScripts.map((script) => <SelectItem key={script.id} value={script.id}>{script.title}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="event-date">Fecha y hora</Label><Input id="event-date" type="datetime-local" required value={scheduledFor} onChange={(event) => setScheduledFor(event.target.value)} /></div>
            <div className="space-y-2"><Label>Estado</Label><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="planned">Planificado</SelectItem><SelectItem value="in_production">En producción</SelectItem><SelectItem value="ready">Listo</SelectItem><SelectItem value="completed">Completado</SelectItem></SelectContent></Select></div>
          </div>
          <div className="space-y-2"><Label htmlFor="event-notes">Notas</Label><Textarea id="event-notes" rows={3} maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Contexto, participantes o entregables…" /></div>
        </form>
        <DialogFooter className="sm:justify-between">{event ? <Button type="button" variant="destructive" onClick={onDelete}>Eliminar</Button> : <span />}<div className="flex gap-2"><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" form="event-form" disabled={mutation.isPending || !title.trim() || !scheduledFor}>{mutation.isPending && <Loader2 className="animate-spin" />}{event ? "Guardar cambios" : "Planificar"}</Button></div></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
