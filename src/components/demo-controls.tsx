import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clearDemo, loadDemo } from "@/lib/workspace.functions";

export function DemoControls({ hasDemo }: { hasDemo: boolean }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<"load" | "clear" | null>(null);
  const loadFn = useServerFn(loadDemo);
  const clearFn = useServerFn(clearDemo);
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["workspace"] });
    setPending(null);
  };
  const load = useMutation({
    mutationFn: async () => { setPending("load"); await loadFn(); },
    onSuccess: async () => { toast.success("Datos demo cargados y etiquetados"); await refresh(); },
    onError: (error) => { setPending(null); toast.error(error instanceof Error ? error.message : "No se pudieron cargar los datos demo"); },
  });
  const clear = useMutation({
    mutationFn: async () => { setPending("clear"); await clearFn(); },
    onSuccess: async () => { toast.success("Datos demo eliminados"); await refresh(); },
    onError: (error) => { setPending(null); toast.error(error instanceof Error ? error.message : "No se pudo eliminar la demo"); },
  });

  return hasDemo ? (
    <Button type="button" variant="outline" size="sm" disabled={pending !== null} onClick={() => clear.mutate()}>
      {pending === "clear" ? <Loader2 className="animate-spin" /> : <Trash2 />}
      Eliminar demo
    </Button>
  ) : (
    <Button type="button" variant="outline" size="sm" disabled={pending !== null} onClick={() => load.mutate()}>
      {pending === "load" ? <Loader2 className="animate-spin" /> : <FlaskConical />}
      Cargar datos demo
    </Button>
  );
}
