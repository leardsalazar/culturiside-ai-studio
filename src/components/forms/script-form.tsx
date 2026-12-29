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
import { createScript } from "@/lib/workspace.functions";
import type { Project } from "@/lib/workspace-types";
import { errorMessage } from "@/lib/workspace-utils";

export function ScriptForm({ projects, open, onOpenChange, onCreated }: { projects: Project[]; open: boolean; onOpenChange: (open: boolean) => void; onCreated: (id: string) => void }) {
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sources, setSources] = useState("");
  const queryClient = useQueryClient();
  const create = useServerFn(createScript);
  useEffect(() => { if (open) { setProjectId(projects[0]?.id ?? ""); setTitle(""); setContent(""); setSources(""); } }, [open, projects]);
  const mutation = useMutation({
    mutationFn: () => create({ data: { projectId, title, content, sources: sources.split("\n").map((source) => source.trim()).filter(Boolean) } }),
    onSuccess: async (result) => {
      toast.success("Guion creado en borrador");
      onOpenChange(false);
      onCreated(result.id);
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader><DialogTitle>Nuevo guion</DialogTitle><DialogDescription>Se creará la versión 1 en borrador. Las fuentes quedan vinculadas a esta versión.</DialogDescription></DialogHeader>
        <form id="script-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label>Proyecto</Label><Select value={projectId} onValueChange={setProjectId}><SelectTrigger><SelectValue placeholder="Selecciona un proyecto" /></SelectTrigger><SelectContent>{projects.map((project) => <SelectItem key={project.id} value={project.id}>{project.title}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="script-title">Título del guion</Label><Input id="script-title" required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Episodio, pieza o entrega" /></div>
          <div className="space-y-2"><Label htmlFor="script-content">Contenido inicial</Label><Textarea id="script-content" rows={8} maxLength={100000} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Escribe el primer borrador…" /></div>
          <div className="space-y-2"><Label htmlFor="script-sources">Fuentes (una por línea)</Label><Textarea id="script-sources" rows={3} value={sources} onChange={(event) => setSources(event.target.value)} placeholder="URL, documento o referencia de entrevista" /></div>
        </form>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" form="script-form" disabled={mutation.isPending || !projectId || !title.trim()}>{mutation.isPending && <Loader2 className="animate-spin" />}Crear borrador</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
