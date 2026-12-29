import { createFileRoute, Navigate, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut, PanelLeft, Sparkles } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const titles: Record<string, string> = {
  "/dashboard": "Panel general",
  "/projects": "Proyectos",
  "/scripts": "Guiones",
  "/calendar": "Calendario editorial",
  "/agents": "Agentes",
  "/approvals": "Aprobaciones",
  "/audit": "Auditoría",
};

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
  },
  component: ProtectedLayout,
});

function ProtectedLayout() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><div className="flex items-center gap-3 text-sm text-muted-foreground"><Sparkles className="size-4 animate-pulse text-primary" />Preparando tu estudio…</div></div>;
  }
  if (!user) return <Navigate to="/auth" replace />;

  const logout = async () => {
    await signOut();
    await navigate({ to: "/auth" });
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="size-9 rounded-lg"><PanelLeft /></SidebarTrigger>
            <div className="h-5 w-px bg-border" />
            <p className="truncate text-sm font-medium text-foreground">{titles[pathname] ?? "Culturiside"}</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-52 truncate text-xs font-medium text-foreground">{user.email}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">Cuenta personal</p>
            </div>
            <div className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">{user.email?.slice(0, 1).toUpperCase() ?? "C"}</div>
            <Button variant="ghost" size="icon" onClick={() => void logout()} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut /></Button>
          </div>
        </header>
        <div className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></div>
      </SidebarInset>
    </SidebarProvider>
  );
}
