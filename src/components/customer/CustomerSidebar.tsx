import { LayoutDashboard, CalendarCheck, MapPin, Inbox, CalendarPlus, LogOut, Home, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";

export type CustomerSection = "overview" | "events" | "tours" | "requests" | "new";

interface Props {
  section: CustomerSection;
  onChange: (s: CustomerSection) => void;
  eventCount: number;
  tourCount: number;
  requestCount: number;
  fullName?: string | null;
}

const items: { key: CustomerSection; label: string; icon: any; hint: string }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard, hint: "01" },
  { key: "events", label: "Events", icon: CalendarCheck, hint: "02" },
  { key: "tours", label: "Tours", icon: MapPin, hint: "03" },
  { key: "requests", label: "Requests", icon: Inbox, hint: "04" },
  { key: "new", label: "New booking", icon: CalendarPlus, hint: "05" },
];

export const CustomerSidebar = ({ section, onChange, eventCount, tourCount, requestCount, fullName }: Props) => {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { signOut, user } = useAuth();

  return (
    <Sidebar collapsible="icon" className="border-r border-hairline">
      <SidebarHeader className="border-b border-hairline bg-canvas">
        <div className="px-3 py-4 flex items-center gap-3">
          <div className="h-9 w-9 bg-ink text-canvas flex items-center justify-center shrink-0">
            <Sparkles size={16} strokeWidth={1.5} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="eyebrow text-clay text-[9px] leading-none mb-1">— Guest</p>
              <p className="font-display text-base text-ink leading-none tracking-tight truncate">
                {fullName ?? "Welcome"}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-canvas">
        <SidebarGroup>
          <SidebarGroupLabel className="eyebrow text-[10px] text-ink/40 px-3 pt-4">
            {collapsed ? "·" : "Your space"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {items.map((item) => {
                const active = section === item.key;
                const badge =
                  item.key === "events" && eventCount > 0 ? eventCount :
                  item.key === "tours" && tourCount > 0 ? tourCount :
                  item.key === "requests" && requestCount > 0 ? requestCount : null;
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      onClick={() => onChange(item.key)}
                      isActive={active}
                      tooltip={item.label}
                      className={`group relative h-10 rounded-none transition-all ${
                        active
                          ? "bg-bone text-ink font-medium"
                          : "text-ink/60 hover:text-ink hover:bg-bone/60"
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-[2px] bg-ink" aria-hidden />
                      )}
                      <item.icon className="h-4 w-4" strokeWidth={1.5} />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-sm">{item.label}</span>
                          {badge !== null ? (
                            <span className="text-[10px] font-medium bg-ink text-canvas px-1.5 py-0.5 min-w-[20px] text-center">
                              {badge}
                            </span>
                          ) : (
                            <span className="text-[10px] eyebrow text-ink/30">{item.hint}</span>
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-hairline bg-canvas">
        {!collapsed && user && (
          <div className="px-3 py-3 border-b border-hairline">
            <p className="eyebrow text-[9px] text-ink/40 mb-1">Signed in</p>
            <p className="text-xs text-ink truncate">{user.email}</p>
          </div>
        )}
        <SidebarMenu className="gap-0.5">
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Public site" className="h-9 rounded-none text-ink/60 hover:text-ink hover:bg-bone/60">
              <Link to="/">
                <Home className="h-4 w-4" strokeWidth={1.5} />
                {!collapsed && <span className="text-sm">Public site</span>}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} tooltip="Sign out" className="h-9 rounded-none text-ink/60 hover:text-ink hover:bg-bone/60">
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
              {!collapsed && <span className="text-sm">Sign out</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
