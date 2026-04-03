"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ShieldCheck,
  BarChart3,
  MessageSquare,
  ClipboardList,
  CalendarDays,
  Contact,
  HeartPulse,
  Headphones,
  Megaphone,
  MessageCircle,
  Ticket,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useSidebarStore } from "@/store/sidebar-store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "PROVIDER", "PATIENT"],
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: BarChart3,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/conversations",
    label: "Conversations",
    icon: MessageSquare,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/tasks",
    label: "Tasks",
    icon: ClipboardList,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/appointments",
    label: "Appointments",
    icon: CalendarDays,
    roles: ["ADMIN", "PROVIDER", "PATIENT"],
  },
  {
    href: "/dashboard/contacts",
    label: "Contacts",
    icon: Contact,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/patients",
    label: "Patients",
    icon: HeartPulse,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/preventive-care",
    label: "Preventive Care",
    icon: ShieldCheck,
    roles: ["ADMIN", "PROVIDER", "PATIENT"],
  },
  {
    href: "/dashboard/agent-assist",
    label: "Agent Assist",
    icon: Headphones,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/promotions",
    label: "Promotions",
    icon: Megaphone,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/feedbacks",
    label: "Feedbacks",
    icon: MessageCircle,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/dashboard/tickets",
    label: "Tickets",
    icon: Ticket,
    roles: ["ADMIN", "PROVIDER"],
  },
  {
    href: "/admin/users",
    label: "Users",
    icon: Users,
    roles: ["ADMIN"],
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
    roles: ["ADMIN", "PROVIDER", "PATIENT"],
  },
];

const roleBadgeVariant = {
  ADMIN: "destructive",
  PROVIDER: "default",
  PATIENT: "secondary",
} as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isCollapsed, toggle } = useSidebarStore();
  const [user, setUser] = useState<User | null>(null);
  const supabase = createSupabaseBrowserClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const userRole = (user?.user_metadata?.role as string) ?? "PATIENT";
  const filteredNav = navItems.filter((item) => item.roles.includes(userRole));

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen bg-sidebar border-r border-sidebar-border transition-all duration-300 ease-in-out",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 min-h-[64px]">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <span className="text-primary-foreground font-bold text-sm">VP</span>
        </div>
        {!isCollapsed && (
          <span className="font-semibold text-sidebar-foreground text-base tracking-tight truncate">
            VeryProdoc
          </span>
        )}
      </div>

      <Separator className="bg-sidebar-border" />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {filteredNav.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href}>
              <span
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  isCollapsed && "justify-center"
                )}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {!isCollapsed && item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-sidebar-border" />

      {/* User footer */}
      <div className={cn("p-3", isCollapsed ? "flex justify-center" : "")}>
        <div
          className={cn(
            "flex items-center gap-3",
            isCollapsed && "flex-col gap-2"
          )}
        >
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarImage src={user?.user_metadata?.avatar_url ?? ""} />
            <AvatarFallback className="text-xs bg-primary text-primary-foreground">
              {user?.user_metadata?.full_name?.[0]?.toUpperCase() ??
                user?.email?.[0]?.toUpperCase() ??
                "U"}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.user_metadata?.full_name ?? user?.email ?? "User"}
              </p>
              <Badge
                variant={
                  roleBadgeVariant[userRole as keyof typeof roleBadgeVariant] ??
                  "secondary"
                }
                className="text-[10px] h-4 px-1.5 mt-0.5"
              >
                {userRole}
              </Badge>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="flex-shrink-0 h-7 w-7 text-sidebar-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={handleSignOut}
          >
            <LogOut className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Collapse toggle */}
      <Button
        variant="outline"
        size="icon"
        className="absolute -right-3 top-[72px] h-6 w-6 rounded-full border bg-background shadow-md z-10"
        onClick={toggle}
      >
        <ChevronLeft
          className={cn(
            "h-3 w-3 transition-transform duration-300",
            isCollapsed && "rotate-180"
          )}
        />
      </Button>
    </aside>
  );
}
