import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, CheckCheck, Clock3, MessageSquareWarning } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ReviewDialog } from "@/components/review-dialog";
import { StatusBadge } from "@/components/status-badge";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { formatDate } from "@/lib/workspace-utils";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/approvals")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Aprobaciones · Culturiside AI Studio" },
    { name: "description", content: "Revisa versiones concretas, solicita cambios y registra aprobaciones humanas." },
    { property: "og:title", content: "Aprobaciones · Culturiside AI Studio" },
    { property: "og:description", content: "Control humano de versiones editoriales." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ApprovalsPage,
});

function ApprovalsPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const { user } = useAuth();
  const [review, setReview] = useState<{ id: string; action: "approve" | "request_changes" } | null>(null);
  const const latestVersionNumber = new Map<string, number>();
for (const version of data.versions) {
  latestVersionNumber.set(
    version.script_id,
    Math.max(latestVersionNumber.get(version.script_id) ?? 0, version.version_number),
  );
}

const pending = data.versions.filter(
  (version) =>
    version.status === "in_review" &&
    !data.versions.some(
      (other) =>
        other.script_id === version.script_id &&
        other.version_number > version.version_number
    )
);

  const scriptFor = (id: string) => data.scripts.find((script) => script.id === id);
  const actionLabel = (action: string) => action === "approved" ? "Aprobada" : action === "changes_requested" ? "Cambios solicitados" : "Enviada a revisión";

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Control humano" title="Aprobaciones" description="La decisión se registra sobre una versión concreta. Si el contenido cambia, la nueva versión vuelve a borrador." />
      <section>
        <div className="mb-4 flex items-center gap-2"><Clock3 className="size-4 text-warning" /><h2 className="font-display text-base font-semibold">Pendientes de revisión</h2><span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{pending.length}</span></div>
        {pending.length === 0 ? <EmptyState icon={CheckCheck} title="No hay revisiones pendientes" description="Cuando un guion se envíe a revisión, aparecerá aquí con su número de versión." /> : <div className="grid gap-4 lg:grid-cols-2">{pending.map((version) => {
          const script = scriptFor(version.script_id);
          const project = data.projects.find((item) => item.id === script?.project_id);
          return <Card key={version.id} className="bg-card/70"><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="font-display text-base">{script?.title ?? "Guion"}</CardTitle><p className="mt-2 text-xs text-muted-foreground">{project?.title} · Versión {version.version_number}</p></div><StatusBadge status={version.status} /></div></CardHeader><CardContent><p className="line-clamp-3 whitespace-pre-wrap rounded-lg bg-background/50 p-3 font-mono text-xs leading-5 text-muted-foreground">{version.content || "Sin contenido"}</p><p className="mt-3 text-[11px] text-muted-foreground">Enviada {formatDate(version.submitted_at, true)}</p><div className="mt-4 flex flex-wrap gap-2"><Button size="sm" variant="outline" asChild><Link to="/scripts" search={{ script: script?.id, version: version.id }}>Abrir guion</Link></Button><Button size="sm" onClick={() => setReview({ id: version.id, action: "approve" })}><Check />Aprobar</Button><Button size="sm" variant="destructive" onClick={() => setReview({ id: version.id, action: "request_changes" })}><MessageSquareWarning />Solicitar cambios</Button></div></CardContent></Card>;
        })}</div>}
      </section>
      <section>
        <h2 className="mb-4 font-display text-base font-semibold">Historial de decisiones</h2>
        <Card className="divide-y bg-card/70">{data.approvals.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">Todavía no hay decisiones registradas.</p> : data.approvals.map((approval) => {
          const version = data.versions.find((item) => item.id === approval.script_version_id);
          const script = version ? scriptFor(version.script_id) : null;
          return <div key={approval.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 p-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-medium">{script?.title ?? "Guion eliminado"}</p><span className="text-xs text-muted-foreground">v{approval.version_number}</span></div><p className="mt-1 text-xs text-muted-foreground">{actionLabel(approval.action)} · {approval.reviewer_id === user?.id ? "Por ti" : approval.reviewer_id ? "Revisor registrado" : "Envío editorial"} · {formatDate(approval.created_at, true)}</p>{approval.comment && <p className="mt-3 rounded-lg bg-secondary/60 p-3 text-xs leading-5 text-muted-foreground">“{approval.comment}”</p>}</div><StatusBadge status={approval.action === "approved" ? "approved" : approval.action === "changes_requested" ? "changes_requested" : "in_review"} label={actionLabel(approval.action)} /></div>;
        })}</Card>
      </section>
      <ReviewDialog versionId={review?.id ?? null} action={review?.action ?? "approve"} open={review !== null} onOpenChange={(open) => { if (!open) setReview(null); }} />
    </div>
  );
}
