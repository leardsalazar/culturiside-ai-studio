import { Link, useRouterState } from "@tanstack/react-router";
import { Bot, CalendarDays, CheckCheck, FileText, FolderKanban, History, LayoutDashboard } from "lucide-react";
import { Brand } from "@/components/brand";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail } from "@/components/ui/sidebar";

const items = [
  { title: "Panel general", url: "/dashboard", icon: LayoutDashboard },
  { title: "Proyectos", url: "/projects", icon: FolderKanban },
  { title: "Guiones", url: "/scripts", icon: FileText },
  { title: "Calendario", url: "/calendar", icon: CalendarDays },
  { title: "Agentes", url: "/agents", icon: Bot },
  { title: "Aprobaciones", url: "/approvals", icon: CheckCheck },
  { title: "Auditoría", url: "/audit", icon: History },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="h-[72px] justify-center px-4 group-data-[collapsible=icon]:px-2">
        <Link to="/dashboard" aria-label="Culturiside AI Studio"><Brand /></Link>
      </SidebarHeader>
      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupLabel className="px-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Espacio de trabajo</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={pathname === item.url} tooltip={item.title} className="h-10 rounded-lg px-3">
                    <Link to={item.url}><item.icon /><span>{item.title}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
        <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-3 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold text-sidebar-foreground"><span className="size-1.5 rounded-full bg-success" />Fase 1 · MVP</div>
          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">Control editorial humano. Sin publicaciones automáticas.</p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
