import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, CheckCheck, FileStack, ShieldCheck, Sparkles } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Culturiside AI Studio · Control editorial audiovisual" },
      { name: "description", content: "Proyectos, guiones versionados, calendario editorial y aprobaciones humanas en un único estudio." },
      { property: "og:title", content: "Culturiside AI Studio" },
      { property: "og:description", content: "Tu flujo editorial audiovisual, con control humano en cada versión." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const features = [
  { icon: FileStack, title: "Guiones con memoria", text: "Cada cambio crea una versión trazable, con fuentes y contexto editorial." },
  { icon: CheckCheck, title: "Aprobación humana", text: "Solicita revisión, propone cambios y aprueba exactamente la versión revisada." },
  { icon: CalendarDays, title: "Calendario conectado", text: "Planifica entregas y sesiones vinculadas a proyectos reales." },
];

function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="texture-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
      <div className="glow-ambient pointer-events-none absolute -top-64 left-1/2 size-[800px] -translate-x-1/2" />
      <header className="relative z-10 mx-auto flex h-24 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Brand />
        <div className="flex items-center gap-2">
          <Button variant="ghost" asChild><Link to="/auth">Iniciar sesión</Link></Button>
          <Button asChild className="hidden sm:inline-flex"><Link to="/auth">Crear cuenta<ArrowRight /></Link></Button>
        </div>
      </header>
      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
        <section className="mx-auto max-w-4xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-sm"><Sparkles className="size-3.5 text-primary" />Fase 1 · Flujo editorial funcional</div>
          <h1 className="font-display text-5xl font-semibold leading-[1.04] tracking-[-0.045em] text-foreground sm:text-7xl">
            Historias bien contadas.<br /><span className="text-primary">Decisiones bien guardadas.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">Organiza proyectos audiovisuales, guiones y fuentes. Revisa cada versión con criterio humano antes de darla por aprobada.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild className="h-12 rounded-lg px-6"><Link to="/auth">Abrir el estudio<ArrowRight /></Link></Button>
            <Button size="lg" variant="outline" asChild className="h-12 rounded-lg px-6"><Link to="/auth">Explorar con datos demo</Link></Button>
          </div>
          <p className="mt-5 text-xs text-muted-foreground">Empieza vacío o carga una demostración claramente etiquetada.</p>
        </section>
        <section className="mx-auto mt-24 grid max-w-5xl gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="rounded-2xl border bg-card/75 p-6 shadow-2xl shadow-background/20 backdrop-blur-sm">
              <div className="mb-5 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><feature.icon className="size-5" /></div>
              <h2 className="font-display text-lg font-semibold">{feature.title}</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{feature.text}</p>
            </article>
          ))}
        </section>
        <section className="mx-auto mt-16 flex max-w-5xl flex-col items-start justify-between gap-5 rounded-2xl border bg-secondary/45 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex gap-4"><ShieldCheck className="mt-0.5 size-6 shrink-0 text-success" /><div><h2 className="font-display text-base font-semibold">Los agentes no fingen trabajar.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">En esta fase se configuran roles y tareas. No se presenta contenido generado como real hasta conectar proveedores.</p></div></div>
        </section>
      </main>
    </div>
  );
}
