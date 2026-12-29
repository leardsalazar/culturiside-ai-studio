import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarClock, CheckCircle2, FileClock, FolderKanban, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DemoControls } from "@/components/demo-controls";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { formatDate, latestVersionsByScript } from "@/lib/workspace-utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Panel general · Culturiside AI Studio" },
    { name: "description", content: "Indicadores reales de tus proyectos, revisiones y planificación editorial." },
    { property: "og:title", content: "Panel general · Culturiside AI Studio" },
    { property: "og:description", content: "El estado real de tu flujo editorial." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const latest = latestVersionsByScript(data.versions);
  const latestList = [...latest.values()];
  const pendingReview = latestList.filter((version) => version.status === "in_review");
  const approved = latestList.filter((version) => version.status === "approved");
  const now = Date.now();
  const nextWeek = data.events.filter((event) => {
    const time = new Date(event.scheduled_for).getTime();
    return time >= now && time <= now + 7 * 86400000;
  });
  const hasDemo = data.projects.some((project) => project.is_demo) || data.agents.some((agent) => agent.is_demo);
  const activeProjects = data.projects.filter((project) => project.status !== "archived");
  const upcoming = data.events.filter((event) => new Date(event.scheduled_for).getTime() >= now).slice(0, 4);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Visión general" title="Tu estudio, con contexto" description="Una lectura directa de lo que está en marcha, pendiente de revisión y planificado." actions={<><DemoControls hasDemo={hasDemo} /><Button asChild size="sm"><Link to="/projects"><Plus />Nuevo proyecto</Link></Button></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={FolderKanban} label="Proyectos activos" value={activeProjects.length} detail={`${data.projects.length} en total`} />
        <Kpi icon={FileClock} label="Esperando revisión" value={pendingReview.length} detail="Solo últimas versiones" />
        <Kpi icon={CheckCircle2} label="Guiones aprobados" value={approved.length} detail="Versión actual aprobada" />
        <Kpi icon={CalendarClock} label="Próximos 7 días" value={nextWeek.length} detail="Eventos editoriales" />
      </div>

      {data.projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title="Tu espacio está listo para empezar" description="Crea tu primer proyecto desde cero o carga una demo para recorrer el flujo completo. Nada se genera automáticamente.">
          <Button asChild><Link to="/projects"><Plus />Crear primer proyecto</Link></Button><DemoControls hasDemo={false} />
        </EmptyState>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
          <Card className="bg-card/70">
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="font-display text-base">Proyectos recientes</CardTitle><Button variant="ghost" size="sm" asChild><Link to="/projects">Ver todos<ArrowRight /></Link></Button></CardHeader>
            <CardContent className="space-y-2">
              {data.projects.slice(0, 5).map((project) => (
                <Link to="/projects" key={project.id} className="flex items-center justify-between gap-4 rounded-lg border bg-background/30 p-4 transition-colors hover:bg-accent/50">
                  <div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate text-sm font-medium">{project.title}</p>{project.is_demo && <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[9px] font-semibold text-primary">DEMO</span>}</div><p className="mt-1 text-xs capitalize text-muted-foreground">{project.format} · {formatDate(project.updated_at)}</p></div>
                  <StatusBadge status={project.status} />
                </Link>
              ))}
            </CardContent>
          </Card>
          <Card className="bg-card/70">
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="font-display text-base">Próxima actividad</CardTitle><Button variant="ghost" size="sm" asChild><Link to="/calendar"><ArrowRight /></Link></Button></CardHeader>
            <CardContent>
              {upcoming.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No hay eventos próximos.</p> : <div className="space-y-5">{upcoming.map((event) => <div key={event.id} className="flex gap-3"><div className="mt-1 size-2 shrink-0 rounded-full bg-primary" /><div className="min-w-0"><p className="truncate text-sm font-medium">{event.title}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(event.scheduled_for, true)}</p></div></div>)}</div>}
            </CardContent>
          </Card>
        </div>
      )}

      {pendingReview.length > 0 && (
        <Card className="border-warning/20 bg-warning/5">
          <CardHeader className="flex flex-row items-center justify-between"><div><CardTitle className="font-display text-base">Revisión humana pendiente</CardTitle><p className="mt-1 text-xs text-muted-foreground">Estas versiones no cambiarán de estado sin una decisión explícita.</p></div><Button size="sm" variant="outline" asChild><Link to="/approvals">Revisar ahora<ArrowRight /></Link></Button></CardHeader>
        </Card>
      )}
    </div>
  );
}

function Kpi({ icon: Icon, label, value, detail }: { icon: typeof FolderKanban; label: string; value: number; detail: string }) {
  return <Card className="bg-card/70"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-3 font-display text-3xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-[11px] text-muted-foreground">{detail}</p></div><div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></div></div></CardContent></Card>;
}
