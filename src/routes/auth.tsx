import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acceder · Culturiside AI Studio" },
      { name: "description", content: "Accede a tu espacio privado de Culturiside AI Studio." },
      { property: "og:title", content: "Acceder · Culturiside AI Studio" },
      { property: "og:description", content: "Gestiona tus proyectos y revisiones en un espacio privado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  if (!loading && user) {
    void navigate({ to: "/dashboard", replace: true });
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending("email");
    const result = mode === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setPending(null);
    if (result.error) { toast.error(result.error.message); return; }
    if (mode === "signup" && !result.data.session) {
      setConfirmationSent(true);
      return;
    }
    toast.success("Bienvenido a Culturiside");
    await navigate({ to: "/dashboard" });
  };

  const social = async (provider: "google" | "lovable") => {
    setPending(provider);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) { setPending(null); toast.error(result.error.message); return; }
    if (result.redirected) return;
    setPending(null);
    await navigate({ to: "/dashboard" });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div className="texture-grid pointer-events-none absolute inset-0 opacity-25" />
      <div className="glow-ambient pointer-events-none absolute left-1/2 top-0 size-[600px] -translate-x-1/2" />
      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="size-4" />Volver al inicio</Link>
        <div className="rounded-2xl border bg-card/90 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          <Brand />
          {confirmationSent ? (
            <div className="pt-8 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success/10 text-success"><Mail className="size-5" /></div>
              <h1 className="mt-5 font-display text-2xl font-semibold">Revisa tu correo</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Hemos enviado un enlace de confirmación a <span className="text-foreground">{email}</span>. Confirma la cuenta para entrar.</p>
              <Button variant="outline" className="mt-6 w-full" onClick={() => { setConfirmationSent(false); setMode("signin"); }}>Volver a iniciar sesión</Button>
            </div>
          ) : (
            <>
              <div className="mt-8"><h1 className="font-display text-2xl font-semibold">{mode === "signin" ? "Bienvenido de nuevo" : "Crea tu estudio"}</h1><p className="mt-2 text-sm text-muted-foreground">{mode === "signin" ? "Accede a tus proyectos y revisiones." : "Tu espacio empieza vacío y bajo tu control."}</p></div>
              <form onSubmit={(event) => void submit(event)} className="mt-7 space-y-4">
                <div className="space-y-2"><Label htmlFor="email">Correo electrónico</Label><Input id="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@estudio.com" className="h-11 bg-background/60" /></div>
                <div className="space-y-2"><Label htmlFor="password">Contraseña</Label><Input id="password" type="password" required minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo 8 caracteres" className="h-11 bg-background/60" /></div>
                <Button type="submit" className="h-11 w-full" disabled={pending !== null}>{pending === "email" && <Loader2 className="animate-spin" />}{mode === "signin" ? "Iniciar sesión" : "Crear cuenta"}</Button>
              </form>
              <div className="my-6 flex items-center gap-3"><div className="h-px flex-1 bg-border" /><span className="text-[11px] uppercase tracking-wider text-muted-foreground">o continúa con</span><div className="h-px flex-1 bg-border" /></div>
              <div className="grid gap-3">
                <Button type="button" variant="outline" className="h-11 w-full border-[#8E918F] bg-[#131314] font-medium text-[#E3E3E3] hover:bg-[#1c1c1e] hover:text-white" disabled={pending !== null} onClick={() => void social("google")}><GoogleLogo />Continuar con Google</Button>
                <Button type="button" variant="outline" className="h-11 w-full bg-background/60" disabled={pending !== null} onClick={() => void social("lovable")}><LovableMark className="size-[18px]" />Continuar con Lovable</Button>
              </div>
              <p className="mt-7 text-center text-sm text-muted-foreground">{mode === "signin" ? "¿Aún no tienes cuenta?" : "¿Ya tienes una cuenta?"}{" "}<button type="button" className="font-medium text-primary hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Crear cuenta" : "Iniciar sesión"}</button></p>
            </>
          )}
        </div>
        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">Cada cuenta tiene su propio espacio. No se comparten proyectos entre usuarios.</p>
      </div>
    </div>
  );
}
