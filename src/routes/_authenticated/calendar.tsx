import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { EventForm } from "@/components/forms/event-form";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { deleteEvent } from "@/lib/workspace.functions";
import { errorMessage, formatDate } from "@/lib/workspace-utils";
import type { CalendarEvent } from "@/lib/workspace-types";

export const Route = createFileRoute("/_authenticated/calendar")({
  validateSearch: z.object({ view: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Calendario editorial · Culturiside AI Studio" },
    { name: "description", content: "Planifica y edita eventos editoriales en vistas de mes y lista." },
    { property: "og:title", content: "Calendario editorial · Culturiside AI Studio" },
    { property: "og:description", content: "Planificación editorial conectada a proyectos y guiones." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CalendarPage,
});

function CalendarPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(new Date());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const deleteFn = useServerFn(deleteEvent);
  const deletion = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: async () => { toast.success("Evento eliminado"); setFormOpen(false); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const view = search.view === "list" ? "list" : "month";
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) });
  const openEvent = (event: CalendarEvent) => { setEditing(event); setFormOpen(true); };

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Planificación" title="Calendario editorial" description="Organiza revisiones, grabaciones y entregas. Los eventos son internos: no publican en plataformas." actions={<Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus />Planificar evento</Button>} />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <Tabs value={view} onValueChange={(value) => void navigate({ to: ".", search: { view: value } })}><TabsList><TabsTrigger value="month"><CalendarDays className="mr-2 size-4" />Mes</TabsTrigger><TabsTrigger value="list"><List className="mr-2 size-4" />Lista</TabsTrigger></TabsList></Tabs>
        {view === "month" && <div className="flex items-center gap-2"><Button variant="outline" size="icon-sm" aria-label="Mes anterior" onClick={() => setMonth(subMonths(month, 1))}><ChevronLeft /></Button><p className="w-40 text-center font-display text-sm font-semibold capitalize">{format(month, "MMMM yyyy", { locale: es })}</p><Button variant="outline" size="icon-sm" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button><Button variant="ghost" size="sm" onClick={() => setMonth(new Date())}>Hoy</Button></div>}
      </div>

      {data.events.length === 0 ? (
        <EmptyState icon={CalendarDays} title="El calendario está vacío" description="Planifica tu primera revisión, sesión o entrega. Puedes vincularla a un proyecto y un guion."><Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus />Planificar evento</Button></EmptyState>
      ) : view === "month" ? (
        <Card className="overflow-hidden bg-card/70">
          <div className="grid grid-cols-7 border-b bg-secondary/30">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <div key={day} className="px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{day}</div>)}</div>
          <div className="grid grid-cols-7">{days.map((day) => {
            const events = data.events.filter((event) => isSameDay(new Date(event.scheduled_for), day));
            return <div key={day.toISOString()} className={`min-h-28 border-b border-r p-1.5 sm:min-h-36 sm:p-2 ${!isSameMonth(day, month) ? "bg-background/40 text-muted-foreground/50" : ""}`}><div className={`mb-2 flex size-6 items-center justify-center rounded-full text-[11px] ${isToday(day) ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground"}`}>{format(day, "d")}</div><div className="space-y-1">{events.map((event) => <button type="button" key={event.id} onClick={() => openEvent(event)} className="w-full truncate rounded border border-primary/20 bg-primary/10 px-1.5 py-1 text-left text-[10px] font-medium text-primary hover:bg-primary/20 sm:text-[11px]" title={event.title}>{format(new Date(event.scheduled_for), "HH:mm")} · {event.title}</button>)}</div></div>;
          })}</div>
        </Card>
      ) : (
        <Card className="divide-y bg-card/70">{data.events.map((event) => {
          const project = data.projects.find((item) => item.id === event.project_id);
          return <button type="button" key={event.id} onClick={() => openEvent(event)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-5 text-left hover:bg-accent/30"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-medium">{event.title}</p>{event.is_demo && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">DEMO</span>}</div><p className="mt-1 text-xs text-muted-foreground">{project?.title ?? "Sin proyecto"} · {formatDate(event.scheduled_for, true)}</p>{event.notes && <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">{event.notes}</p>}</div><StatusBadge status={event.status} /></button>;
        })}</Card>
      )}
      <EventForm event={editing} projects={data.projects} scripts={data.scripts} open={formOpen} onOpenChange={setFormOpen} onDelete={() => { if (editing && window.confirm("¿Eliminar este evento?")) deletion.mutate(editing.id); }} />
    </div>
  );
}
