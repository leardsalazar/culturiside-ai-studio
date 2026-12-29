import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { History, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { entityLabels } from "@/lib/workspace-types";
import { formatDate } from "@/lib/workspace-utils";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/audit")({
  validateSearch: z.object({ q: z.string().optional(), action: z.string().optional(), entity: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Auditoría · Culturiside AI Studio" },
    { name: "description", content: "Consulta y filtra el historial de cambios de tu espacio de trabajo." },
    { property: "og:title", content: "Auditoría · Culturiside AI Studio" },
    { property: "og:description", content: "Trazabilidad de cambios editoriales." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuditPage,
});

const actionLabels: Record<string, string> = { insert: "Creación", update: "Actualización", delete: "Eliminación" };

function AuditPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const { user } = useAuth();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const resolveName = (type: string, id: string) => {
    if (type === "projects") return data.projects.find((item) => item.id === id)?.title;
    if (type === "scripts") return data.scripts.find((item) => item.id === id)?.title;
    if (type === "calendar_events") return data.events.find((item) => item.id === id)?.title;
    if (type === "agents") return data.agents.find((item) => item.id === id)?.name;
    if (type === "agent_tasks") return data.tasks.find((item) => item.id === id)?.title;
    return undefined;
  };
  const q = search.q?.toLowerCase() ?? "";
  const logs = data.audit.filter((log) => {
    const text = `${entityLabels[log.entity_type] ?? log.entity_type} ${resolveName(log.entity_type, log.entity_id) ?? ""} ${log.entity_id}`.toLowerCase();
    return (!q || text.includes(q)) && (!search.action || search.action === "all" || log.action === search.action) && (!search.entity || search.entity === "all" || log.entity_type === search.entity);
  });
  const updateSearch = (values: { q?: string | undefined; action?: string | undefined; entity?: string | undefined }) => {
    const next: { q?: string; action?: string; entity?: string } = {};
    if (values.q) next.q = values.q;
    if (values.action) next.action = values.action;
    if (values.entity) next.entity = values.entity;
    void navigate({ to: ".", search: next, replace: true });
  };

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Trazabilidad" title="Historial de auditoría" description="Consulta las operaciones registradas en proyectos, guiones, revisiones, calendario y agentes. Se muestran los 300 eventos más recientes." />
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_220px]">
        <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar en auditoría" value={search.q ?? ""} onChange={(event) => updateSearch({ q: event.target.value || undefined, action: search.action, entity: search.entity })} placeholder="Buscar por nombre, entidad o identificador…" className="bg-card pl-9" /></div>
        <Select value={search.action ?? "all"} onValueChange={(value) => updateSearch({ q: search.q, action: value === "all" ? undefined : value, entity: search.entity })}><SelectTrigger className="bg-card"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas las acciones</SelectItem><SelectItem value="insert">Creación</SelectItem><SelectItem value="update">Actualización</SelectItem><SelectItem value="delete">Eliminación</SelectItem></SelectContent></Select>
        <Select value={search.entity ?? "all"} onValueChange={(value) => updateSearch({ q: search.q, action: search.action, entity: value === "all" ? undefined : value })}><SelectTrigger className="bg-card"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas las entidades</SelectItem>{Object.entries(entityLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
      </div>
      {logs.length === 0 ? <EmptyState icon={History} title={data.audit.length === 0 ? "Aún no hay actividad" : "No hay resultados"} description={data.audit.length === 0 ? "Las acciones que realices en el estudio quedarán registradas aquí." : "Prueba con otros filtros o términos de búsqueda."} /> : <div className="overflow-hidden rounded-xl border bg-card/70"><Table><TableHeader><TableRow className="bg-secondary/35 hover:bg-secondary/35"><TableHead className="px-5">Fecha</TableHead><TableHead>Acción</TableHead><TableHead>Entidad</TableHead><TableHead>Referencia</TableHead><TableHead>Usuario</TableHead></TableRow></TableHeader><TableBody>{logs.map((log) => <TableRow key={log.id}><TableCell className="whitespace-nowrap px-5 text-xs text-muted-foreground">{formatDate(log.created_at, true)}</TableCell><TableCell><Badge variant="outline" className={log.action === "delete" ? "border-destructive/25 text-destructive" : log.action === "insert" ? "border-success/25 text-success" : "border-info/25 text-info"}>{actionLabels[log.action] ?? log.action}</Badge></TableCell><TableCell className="text-sm">{entityLabels[log.entity_type] ?? log.entity_type}</TableCell><TableCell className="max-w-72"><p className="truncate text-xs">{resolveName(log.entity_type, log.entity_id) ?? "Registro eliminado o histórico"}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">{log.entity_id.slice(0, 8)}</p></TableCell><TableCell className="text-xs text-muted-foreground">{log.user_id === user?.id ? "Tú" : log.user_id.slice(0, 8)}</TableCell></TableRow>)}</TableBody></Table></div>}
    </div>
  );
}
