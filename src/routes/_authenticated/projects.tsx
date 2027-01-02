import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Edit3, FolderKanban, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { DemoControls } from "@/components/demo-controls";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { ProjectForm } from "@/components/forms/project-form";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { deleteProject } from "@/lib/workspace.functions";
import { errorMessage, formatDate } from "@/lib/workspace-utils";
import { projectStatusLabels, type Project } from "@/lib/workspace-types";

export const Route = createFileRoute("/_authenticated/projects")({
  validateSearch: z.object({ q: z.string().optional(), status: z.string().optional() }),
  loader: ({ context }) => {
  if (typeof window === "undefined") return;
  return context.queryClient.ensureQueryData(workspaceQueryOptions);
},
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Proyectos · Culturiside AI Studio" },
    { name: "description", content: "Crea, edita, busca y organiza tus proyectos audiovisuales." },
    { property: "og:title", content: "Proyectos · Culturiside AI Studio" },
    { property: "og:description", content: "Gestión persistente de proyectos audiovisuales." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const deleteFn = useServerFn(deleteProject);
  const deletion = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: async () => { toast.success("Proyecto eliminado"); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const q = search.q?.toLowerCase() ?? "";
  const projects = data.projects.filter((project) => {
    const matchesText = !q || `${project.title} ${project.description} ${project.format}`.toLowerCase().includes(q);
    return matchesText && (!search.status || search.status === "all" || project.status === search.status);
  });
  const hasDemo = data.projects.some((project) => project.is_demo) || data.agents.some((agent) => agent.is_demo);
  const openEdit = (project: Project) => { setEditing(project); setFormOpen(true); };

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Producción" title="Proyectos audiovisuales" description="Crea y organiza el trabajo editorial. Cada proyecto mantiene sus guiones, versiones y eventos." actions={<><DemoControls hasDemo={hasDemo} /><Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus />Nuevo proyecto</Button></>} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar proyectos" value={search.q ?? ""} onChange={(event) => void navigate({ to: ".", search: { q: event.target.value || undefined, status: search.status }, replace: true })} placeholder="Buscar por título, descripción o formato…" className="h-10 bg-card pl-9" /></div>
        <Select value={search.status ?? "all"} onValueChange={(value) => void navigate({ to: ".", search: { q: search.q, status: value === "all" ? undefined : value } })}><SelectTrigger className="h-10 w-full bg-card sm:w-52"><SelectValue placeholder="Todos los estados" /></SelectTrigger><SelectContent><SelectItem value="all">Todos los estados</SelectItem>{Object.entries(projectStatusLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
      </div>
      {projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title={data.projects.length === 0 ? "Crea tu primer proyecto" : "No hay resultados"} description={data.projects.length === 0 ? "Empieza vacío o carga la demo. Los proyectos demo se pueden eliminar sin tocar tu trabajo real." : "Prueba con otros términos o cambia el filtro de estado."}>{data.projects.length === 0 && <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus />Crear proyecto</Button>}</EmptyState>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card/70">
          <Table>
            <TableHeader><TableRow className="bg-secondary/35 hover:bg-secondary/35"><TableHead className="px-5">Proyecto</TableHead><TableHead>Formato</TableHead><TableHead>Estado</TableHead><TableHead>Guiones</TableHead><TableHead>Actualizado</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow></TableHeader>
            <TableBody>{projects.map((project) => <TableRow key={project.id}>
              <TableCell className="max-w-80 px-5"><div className="flex items-center gap-2"><p className="truncate font-medium">{project.title}</p>{project.is_demo && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">DEMO</span>}</div><p className="mt-1 truncate text-xs text-muted-foreground">{project.description || "Sin descripción"}</p></TableCell>
              <TableCell className="capitalize text-muted-foreground">{project.format}</TableCell>
              <TableCell><StatusBadge status={project.status} /></TableCell>
              <TableCell className="text-muted-foreground">{data.scripts.filter((script) => script.project_id === project.id).length}</TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(project.updated_at)}</TableCell>
              <TableCell><div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" aria-label={`Editar ${project.title}`} onClick={() => openEdit(project)}><Edit3 /></Button><Button variant="ghost" size="icon-sm" aria-label={`Eliminar ${project.title}`} disabled={deletion.isPending} onClick={() => { if (window.confirm(`¿Eliminar “${project.title}”? También se eliminarán sus guiones y eventos.`)) deletion.mutate(project.id); }}><Trash2 className="text-destructive" /></Button></div></TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </div>
      )}
      <ProjectForm project={editing} open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
