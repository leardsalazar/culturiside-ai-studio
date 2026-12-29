import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WorkspaceError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-96 flex-col items-center justify-center rounded-xl border bg-card p-8 text-center">
      <AlertCircle className="size-7 text-destructive" />
      <h2 className="mt-4 font-display text-lg font-semibold">No se pudieron cargar los datos</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">Reintenta la carga. Si el problema continúa, vuelve a iniciar sesión.</p>
      <Button className="mt-5" onClick={() => { void router.invalidate(); reset(); }}>Reintentar</Button>
    </div>
  );
}

export function WorkspaceNotFound() {
  return <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">El contenido solicitado no existe.</div>;
}
