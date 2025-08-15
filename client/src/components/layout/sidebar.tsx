import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import {
  Building,
  LayoutDashboard,
  Bed,
  Users,
  CalendarCheck,
  UserCheck,
  IndianRupee,
  AlertTriangle,
  BarChart3,
  LogOut,
  FileText,
  Zap,
  MessageSquare,
  BedDouble,
  ArrowRightLeft,
  Receipt
} from "lucide-react";

const navigationItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    href: "/",
    badge: null,
  },
  {
    title: "Properties",
    icon: Building,
    href: "/properties",
    badge: "properties",
  },
  {
    title: "Rooms",
    icon: Bed,
    href: "/rooms",
    badge: "rooms",
  },
  {
    title: "Bed Master",
    icon: Bed,
    href: "/bed-master",
    badge: "totalBeds",
  },
  {
    title: "Vacancy",
    icon: BedDouble,
    href: "/vacancy",
    badge: null,
  },
  {
    title: "Leads",
    icon: Users,
    href: "/leads",
    badge: "activeLeads",
  },
  {
    title: "Bookings",
    icon: CalendarCheck,
    href: "/bookings",
    badge: null,
  },
  {
    title: "Bed Transfers",
    icon: ArrowRightLeft,
    href: "/bed-transfers",
    badge: null,
  },
  {
    title: "Guests",
    icon: UserCheck,
    href: "/guests",
    badge: null,
  },
  {
    title: "Receipts",
    icon: Receipt,
    href: "/payments",
    badge: null,
  },
  {
    title: "Invoices",
    icon: FileText,
    href: "/invoices",
    badge: null,
  },
  {
    title: "Meter Readings",
    icon: BarChart3,
    href: "/meter-readings",
    badge: null,
  },
  {
    title: "Messaging",
    icon: MessageSquare,
    href: "/messaging",
    badge: null,
  },
  {
    title: "Complaints",
    icon: AlertTriangle,
    href: "/complaints",
    badge: "pendingComplaints",
  },
  {
    title: "Reports",
    icon: BarChart3,
    href: "/reports",
    badge: null,
  },
];

interface SidebarProps {
  mobile?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ mobile = false, onNavigate }: SidebarProps = {}) {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();

  const { data: stats = {} } = useQuery<any>({
    queryKey: ['/api/dashboard/stats'],
    enabled: !!user,
  });

  const { data: properties = [] } = useQuery<any[]>({
    queryKey: ['/api/properties'],
    enabled: !!user,
  });

  const getBadgeCount = (badgeType: string | null) => {
    if (!badgeType || !stats) return null;
    
    switch (badgeType) {
      case 'properties':
        return properties.length;
      case 'rooms':
        return stats.totalRooms || 0;
      case 'totalBeds':
        return stats.totalBeds;
      case 'activeLeads':
        return stats.activeLeads;
      case 'pendingComplaints':
        return stats.pendingComplaints;
      default:
        return null;
    }
  };

  const getBadgeVariant = (badgeType: string | null) => {
    switch (badgeType) {
      case 'activeLeads':
        return "secondary";
      case 'pendingComplaints':
        return "destructive";
      default:
        return "secondary";
    }
  };

  return (
    <aside className={cn(
      "bg-white shadow-lg border-r border-slate-200 flex flex-col",
      mobile ? "w-full" : "w-64"
    )} data-testid="sidebar">
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Building className="text-white text-lg" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">HostelHub</h2>
            <p className="text-sm text-slate-500">Property Manager</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navigationItems.map((item) => {
            const isActive = location === item.href;
            const badgeCount = getBadgeCount(item.badge);
            
            return (
              <li key={item.href}>
                <Button
                  variant={isActive ? "default" : "ghost"}
                  className={cn(
                    "w-full justify-start",
                    isActive ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"
                  )}
                  onClick={() => {
                    setLocation(item.href);
                    onNavigate?.();
                  }}
                  data-testid={`nav-${item.title.toLowerCase()}`}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  <span className="font-medium">{item.title}</span>
                  {badgeCount !== null && badgeCount > 0 && (
                    <Badge 
                      variant={getBadgeVariant(item.badge)}
                      className="ml-auto text-xs"
                      data-testid={`badge-${item.title.toLowerCase()}`}
                    >
                      {badgeCount}
                    </Badge>
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center space-x-3">
          <img 
            src={(user as any)?.profileImageUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100"} 
            alt="Manager profile" 
            className="w-10 h-10 rounded-full object-cover"
            data-testid="img-user-avatar"
          />
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-900" data-testid="text-user-name">
              {(user as any)?.firstName || (user as any)?.email || "Property Manager"}
            </p>
            <p className="text-xs text-slate-500" data-testid="text-user-role">
              Property Manager
            </p>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-slate-400 hover:text-slate-600"
            onClick={() => window.location.href = '/api/logout'}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
