import { Clapperboard } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[0_0_24px_color-mix(in_oklab,var(--primary)_22%,transparent)]">
        <Clapperboard className="size-4.5" strokeWidth={1.8} />
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div className="truncate font-display text-[17px] font-semibold tracking-tight text-foreground">Culturiside</div>
          <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">AI Studio</div>
        </div>
      )}
    </div>
  );
}
