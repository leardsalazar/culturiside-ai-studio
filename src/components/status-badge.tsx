import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { eventStatusLabels, projectStatusLabels, versionStatusLabels } from "@/lib/workspace-types";

const styles: Record<string, string> = {
  approved: "border-success/25 bg-success/10 text-success",
  completed: "border-success/25 bg-success/10 text-success",
  ready: "border-success/25 bg-success/10 text-success",
  configured: "border-info/25 bg-info/10 text-info",
  in_review: "border-warning/25 bg-warning/10 text-warning",
  review: "border-warning/25 bg-warning/10 text-warning",
  pending: "border-warning/25 bg-warning/10 text-warning",
  changes_requested: "border-destructive/25 bg-destructive/10 text-destructive",
  high: "border-destructive/25 bg-destructive/10 text-destructive",
  production: "border-info/25 bg-info/10 text-info",
  in_production: "border-info/25 bg-info/10 text-info",
  in_progress: "border-info/25 bg-info/10 text-info",
  paused: "border-border bg-muted text-muted-foreground",
  archived: "border-border bg-muted text-muted-foreground",
  low: "border-border bg-muted text-muted-foreground",
  draft: "border-border bg-secondary text-secondary-foreground",
  planning: "border-border bg-secondary text-secondary-foreground",
  planned: "border-border bg-secondary text-secondary-foreground",
  medium: "border-border bg-secondary text-secondary-foreground",
};

export function StatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  const text = label ?? versionStatusLabels[status] ?? projectStatusLabels[status] ?? eventStatusLabels[status] ?? status;
  return (
    <Badge variant="outline" className={cn("gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium", styles[status], className)}>
      <span className="size-1.5 rounded-full bg-current opacity-80" />
      {text}
    </Badge>
  );
}
