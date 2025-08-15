import { Button } from "@/components/ui/button";
import { Bell } from "lucide-react";

interface HeaderProps {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}

export function Header({ title, subtitle, action }: HeaderProps) {
  return (
    <header className="bg-white shadow-sm border-b border-slate-200 px-4 md:px-6 py-4" data-testid="header">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg md:text-2xl font-bold text-slate-900 truncate" data-testid="text-page-title">{title}</h1>
          <p className="text-sm md:text-base text-slate-600 mt-1 hidden sm:block" data-testid="text-page-subtitle">{subtitle}</p>
        </div>
        <div className="flex items-center space-x-2 md:space-x-4 flex-shrink-0">
          <div className="hidden sm:block">
            {action}
          </div>
          <div className="sm:hidden">
            {/* Mobile compact action */}
            {action}
          </div>
          <div className="relative hidden md:block">
            <Button 
              variant="ghost" 
              size="sm"
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 relative"
              data-testid="button-notifications"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-error text-white text-xs rounded-full flex items-center justify-center">
                3
              </span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
