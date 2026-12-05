"use client";

// The persistent left navigation. Three places and nothing else: your Kages
// (the dashboard, /kages), the public Gallery and Settings (which holds Designs). Docs is
// a quiet footer link; the OpenAPI document is reachable from Docs, not from here,
// because it is plumbing for agents, not a place a person goes.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, BookOpen, Images, Settings } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup,
  SidebarGroupContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { UserMenu } from "@/components/dashboard/user-menu";
import { WorkspaceLabel } from "@/components/dashboard/workspace-label";

const NAV = [
  { title: "Kages", href: "/kages", icon: Layers },
  { title: "Gallery", href: "/gallery", icon: Images },
  { title: "Settings", href: "/settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div aria-hidden className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary font-display text-[15px] font-bold tracking-[-0.03em] text-sidebar-primary-foreground">Kg</div>
          <div className="leading-tight">
            <div className="font-display text-[15px] font-[650]">Kages</div>
            <WorkspaceLabel />
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton render={<Link href={item.href} />} isActive={isActive(item.href)} tooltip={item.title} className="data-active:[&>svg]:text-sidebar-primary">
                    <item.icon /><span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <a href="/docs" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <BookOpen aria-hidden className="size-3.5" /> Docs
        </a>
        <UserMenu />
      </SidebarFooter>
    </Sidebar>
  );
}
