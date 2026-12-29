import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Check, FileText, History, Loader2, Plus, Save, Search, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { ReviewDialog } from "@/components/review-dialog";
import { ScriptForm } from "@/components/forms/script-form";
import { WorkspaceError, WorkspaceNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { workspaceQueryOptions } from "@/lib/workspace-query";
import { deleteScript, reviewVersion, saveScriptVersion } from "@/lib/workspace.functions";
import { errorMessage, formatDate, latestVersionsByScript } from "@/lib/workspace-utils";

export const Route = createFileRoute("/_authenticated/scripts")({
  validateSearch: z.object({ q: z.string().optional(), script: z.string().optional(), version: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  errorComponent: WorkspaceError,
  notFoundComponent: WorkspaceNotFound,
  head: () => ({ meta: [
    { title: "Guiones · Culturiside AI Studio" },
    { name: "description", content: "Edita guiones, conserva fuentes y versiones y envía cada versión a revisión humana." },
    { property: "og:title", content: "Guiones · Culturiside AI Studio" },
    { property: "og:description", content: "Editor de guiones con versiones y control de aprobación." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ScriptsPage,
});

function ScriptsPage() {
  const { data } = useSuspenseQuery(workspaceQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "request_changes" | null>(null);
  const [content, setContent] = useState("");
  const [sourcesText, setSourcesText] = useState("");
  const saveFn = useServerFn(saveScriptVersion);
  const reviewFn = useServerFn(reviewVersion);
  const deleteFn = useServerFn(deleteScript);
  const latestByScript = latestVersionsByScript(data.versions);
  const q = search.q?.toLowerCase() ?? "";
  const scripts = data.scripts.filter((script) => !q || script.title.toLowerCase().includes(q));
  const selected = scripts.find((script) => script.id === search.script) ?? scripts[0] ?? null;
  const versions = selected ? data.versions.filter((version) => version.script_id === selected.id).sort((a, b) => b.version_number - a.version_number) : [];
  const latest = selected ? latestByScript.get(selected.id) ?? null : null;
  const active = versions.find((version) => version.id === search.version) ?? latest;

  useEffect(() => {
    setContent(active?.content ?? "");
    setSourcesText(active && Array.isArray(active.sources) ? active.sources.map(String).join("\n") : "");
  }, [active?.id, active?.content, active?.sources]);

  const save = useMutation({
    mutationFn: () => saveFn({ data: { scriptId: selected?.id ?? "", content, sources: sourcesText.split("\n").map((source) => source.trim()).filter(Boolean) } }),
    onSuccess: async (result) => {
      toast.success(`Versión ${result.version_number} guardada en borrador`);
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      await navigate({ to: ".", search: { q: search.q, script: selected?.id, version: result.id } });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const submitReview = useMutation({
    mutationFn: () => reviewFn({ data: { versionId: active?.id ?? "", action: "submit" } }),
    onSuccess: async () => { toast.success("Versión enviada a revisión"); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const deletion = useMutation({
    mutationFn: () => deleteFn({ data: { id: selected?.id ?? "" } }),
    onSuccess: async () => { toast.success("Guion eliminado"); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); await navigate({ to: ".", search: { q: search.q } }); },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const selectScript = (scriptId: string) => void navigate({ to: ".", search: { q: search.q, script: scriptId } });
  const dirty = active ? content !== active.content || sourcesText !== (Array.isArray(active.sources) ? active.sources.map(String).join("\n") : "") : false;
  const project = selected ? data.projects.find((item) => item.id === selected.project_id) : null;
  const latestApproval = active ? data.approvals.find((approval) => approval.script_version_id === active.id && approval.action === "approved") : null;

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Editorial" title="Editor de guiones" description="Escribe, documenta fuentes y conserva cada versión. Guardar cambios nunca reutiliza una aprobación anterior." actions={<Button size="sm" disabled={data.projects.length === 0} onClick={() => setCreateOpen(true)}><Plus />Nuevo guion</Button>} />
      {data.projects.length === 0 ? (
        <EmptyState icon={FileText} title="Primero necesitas un proyecto" description="Los guiones se organizan dentro de proyectos audiovisuales."><Button asChild><Link to="/projects">Crear proyecto</Link></Button></EmptyState>
      ) : data.scripts.length === 0 ? (
        <EmptyState icon={FileText} title="Aún no hay guiones" description="Crea el primer borrador y sus fuentes. La revisión se solicita cuando esté listo."><Button onClick={() => setCreateOpen(true)}><Plus />Crear guion</Button></EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="h-fit overflow-hidden bg-card/70">
            <div className="border-b p-3"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar guiones" value={search.q ?? ""} onChange={(event) => void navigate({ to: ".", search: { q: event.target.value || undefined } })} placeholder="Buscar guion…" className="bg-background pl-9" /></div></div>
            <div className="editor-scroll max-h-[650px] overflow-y-auto p-2">
              {scripts.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">Sin resultados.</p> : scripts.map((script) => {
                const version = latestByScript.get(script.id);
                return <button type="button" key={script.id} onClick={() => selectScript(script.id)} className={`w-full rounded-lg p-3 text-left transition-colors ${selected?.id === script.id ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"}`}><p className="line-clamp-2 text-sm font-medium">{script.title}</p><div className="mt-2 flex items-center justify-between gap-2">{version && <StatusBadge status={version.status} />}<span className="text-[10px] text-muted-foreground">v{version?.version_number ?? 0}</span></div></button>;
              })}
            </div>
          </Card>

          {selected && active && (
            <div className="min-w-0 space-y-5">
              <div className="rounded-xl border bg-card/70 p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                  <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={active.status} />{selected.is_demo && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">DEMO</span>}<span className="text-xs text-muted-foreground">Versión {active.version_number}</span></div><h2 className="mt-3 font-display text-xl font-semibold">{selected.title}</h2><p className="mt-1 text-xs text-muted-foreground">{project?.title ?? "Proyecto"} · Actualizado {formatDate(active.created_at, true)}</p></div>
                  <Button variant="ghost" size="icon-sm" aria-label="Eliminar guion" onClick={() => { if (window.confirm("¿Eliminar este guion y todas sus versiones?")) deletion.mutate(); }}><Trash2 className="text-destructive" /></Button>
                </div>
                {active.id !== latest?.id && <div className="mt-4 rounded-lg border border-warning/20 bg-warning/5 p-3 text-xs leading-5 text-warning">Estás consultando una versión histórica. Al guardar, se creará una nueva versión basada en ella.</div>}
                {latestApproval && <div className="mt-4 rounded-lg border border-success/20 bg-success/5 p-3 text-xs leading-5 text-success">Aprobada el {formatDate(active.reviewed_at, true)}. La aprobación pertenece únicamente a la versión {active.version_number}.</div>}
              </div>

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_270px]">
                <div className="min-w-0 space-y-4">
                  <div className="space-y-2"><Label htmlFor="editor-content">Contenido del guion</Label><Textarea id="editor-content" value={content} onChange={(event) => setContent(event.target.value)} maxLength={100000} className="editor-scroll min-h-[480px] resize-y bg-card/70 font-mono text-[13px] leading-6" /></div>
                  <div className="space-y-2"><Label htmlFor="editor-sources">Fuentes y referencias (una por línea)</Label><Textarea id="editor-sources" value={sourcesText} onChange={(event) => setSourcesText(event.target.value)} rows={4} className="bg-card/70" placeholder="Añade URL, documento o referencia…" /></div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => save.mutate()} disabled={save.isPending || !dirty}>{save.isPending ? <Loader2 className="animate-spin" /> : <Save />}Guardar como nueva versión</Button>
                    {active.id === latest?.id && (active.status === "draft" || active.status === "changes_requested") && <Button variant="outline" disabled={submitReview.isPending || dirty} onClick={() => submitReview.mutate()}>{submitReview.isPending ? <Loader2 className="animate-spin" /> : <Send />}Solicitar revisión</Button>}
                    {active.id === latest?.id && active.status === "in_review" && <><Button variant="outline" onClick={() => setReviewAction("approve")}><Check />Aprobar</Button><Button variant="destructive" onClick={() => setReviewAction("request_changes")}>Solicitar cambios</Button></>}
                  </div>
                  {dirty && <p className="text-xs text-warning">Guarda los cambios antes de solicitar revisión.</p>}
                </div>
                <Card className="h-fit bg-card/70 p-4">
                  <div className="mb-4 flex items-center gap-2"><History className="size-4 text-primary" /><h3 className="text-sm font-semibold">Historial de versiones</h3></div>
                  <div className="space-y-2">{versions.map((version) => <button type="button" key={version.id} onClick={() => void navigate({ to: ".", search: { q: search.q, script: selected.id, version: version.id } })} className={`w-full rounded-lg border p-3 text-left ${active.id === version.id ? "border-primary/40 bg-primary/5" : "bg-background/30 hover:bg-accent/40"}`}><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">Versión {version.version_number}</span><StatusBadge status={version.status} /></div><p className="mt-2 text-[10px] text-muted-foreground">{formatDate(version.created_at, true)}</p></button>)}</div>
                  {active.review_comment && <div className="mt-4 rounded-lg bg-secondary p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Comentario de revisión</p><p className="mt-2 text-xs leading-5">{active.review_comment}</p></div>}
                </Card>
              </div>
            </div>
          )}
        </div>
      )}
      <ScriptForm projects={data.projects} open={createOpen} onOpenChange={setCreateOpen} onCreated={(id) => void navigate({ to: ".", search: { q: search.q, script: id } })} />
      <ReviewDialog versionId={active?.id ?? null} action={reviewAction ?? "approve"} open={reviewAction !== null} onOpenChange={(open) => { if (!open) setReviewAction(null); }} />
    </div>
  );
}
