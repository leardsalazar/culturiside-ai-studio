import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewVersion } from "@/lib/workspace.functions";
import { errorMessage } from "@/lib/workspace-utils";

export function ReviewDialog({ versionId, action, open, onOpenChange }: { versionId: string | null; action: "approve" | "request_changes"; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();
  const review = useServerFn(reviewVersion);
  useEffect(() => { if (open) setComment(""); }, [open]);
  const mutation = useMutation({
    mutationFn: () => review({ data: { versionId: versionId ?? "", action, ...(comment.trim() ? { comment: comment.trim() } : {}) } }),
    onSuccess: async () => {
      toast.success(action === "approve" ? "Versión aprobada" : "Cambios solicitados");
      onOpenChange(false);
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card">
        <DialogHeader>
          <DialogTitle>{action === "approve" ? "Aprobar esta versión" : "Solicitar cambios"}</DialogTitle>
          <DialogDescription>{action === "approve" ? "La aprobación quedará vinculada a esta versión, a tu usuario y a la fecha actual." : "Explica qué debe cambiar. La versión volverá al estado de cambios solicitados."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="review-comment">{action === "approve" ? "Comentario (opcional)" : "Cambios necesarios"}</Label>
          <Textarea id="review-comment" value={comment} onChange={(event) => setComment(event.target.value)} rows={5} maxLength={2000} placeholder={action === "approve" ? "Añade una nota de aprobación…" : "Describe los ajustes editoriales necesarios…"} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant={action === "request_changes" ? "destructive" : "default"} disabled={mutation.isPending || (action === "request_changes" && !comment.trim())} onClick={() => mutation.mutate()}>
            {mutation.isPending && <Loader2 className="animate-spin" />}{action === "approve" ? "Confirmar aprobación" : "Solicitar cambios"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
