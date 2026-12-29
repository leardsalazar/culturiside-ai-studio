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
import { createProject, updateProject } from "@/lib/workspace.functions";
import type { Project } from "@/lib/workspace-types";
import { errorMessage } from "@/lib/workspace-utils";

export function ProjectForm({ project, open, onOpenChange }: { project?: Project | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [format, setFormat] = useState("video");
  const [status, setStatus] = useState("planning");
  const [targetAudience, setTargetAudience] = useState("");
  const queryClient = useQueryClient();
  const create = useServerFn(createProject);
  const update = useServerFn(updateProject);

  useEffect(() => {
    if (!open) return;
    setTitle(project?.title ?? "");
    setDescription(project?.description ?? "");
    setFormat(project?.format ?? "video");
    setStatus(project?.status ?? "planning");
    setTargetAudience(project?.target_audience ?? "");
  }, [open, project]);

  const mutation = useMutation({
    mutationFn: () => {
      const data = { title, description, format: format as "video" | "documental" | "podcast" | "short" | "serie", status: status as "planning" | "production" | "review" | "completed" | "archived", targetAudience };
      return project ? update({ data: { ...data, id: project.id } }) : create({ data });
    },
    onSuccess: async () => {
      toast.success(project ? "Proyecto actualizado" : "Proyecto creado");
      onOpenChange(false);
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-xl">
        <DialogHeader><DialogTitle>{project ? "Editar proyecto" : "Nuevo proyecto"}</DialogTitle><DialogDescription>Define el contexto editorial. Podrás modificarlo más adelante.</DialogDescription></DialogHeader>
        <form id="project-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="project-title">Título</Label><Input id="project-title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Nombre del proyecto audiovisual" /></div>
          <div className="space-y-2"><Label htmlFor="project-description">Descripción</Label><Textarea id="project-description" rows={3} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Enfoque, alcance y objetivo editorial…" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Formato</Label><Select value={format} onValueChange={setFormat}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="video">Vídeo</SelectItem><SelectItem value="documental">Documental</SelectItem><SelectItem value="podcast">Podcast</SelectItem><SelectItem value="short">Short</SelectItem><SelectItem value="serie">Serie</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Estado</Label><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="planning">Planificación</SelectItem><SelectItem value="production">En producción</SelectItem><SelectItem value="review">En revisión</SelectItem><SelectItem value="completed">Completado</SelectItem><SelectItem value="archived">Archivado</SelectItem></SelectContent></Select></div>
          </div>
          <div className="space-y-2"><Label htmlFor="project-audience">Público objetivo</Label><Input id="project-audience" maxLength={300} value={targetAudience} onChange={(event) => setTargetAudience(event.target.value)} placeholder="A quién va dirigido" /></div>
        </form>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" form="project-form" disabled={mutation.isPending || !title.trim()}>{mutation.isPending && <Loader2 className="animate-spin" />}{project ? "Guardar cambios" : "Crear proyecto"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
