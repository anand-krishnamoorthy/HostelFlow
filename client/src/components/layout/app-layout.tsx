import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <div className="flex h-screen bg-slate-50">
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <main className="flex-1 overflow-auto">
            <div className="flex items-center p-4 border-b border-slate-200 bg-white">
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="mr-4">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <h1 className="text-lg font-semibold">HostelHub</h1>
            </div>
            {children}
          </main>
          <SheetContent side="left" className="w-64 p-0">
            <Sidebar mobile onNavigate={() => setSidebarOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}