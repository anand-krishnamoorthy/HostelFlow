import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Properties from "@/pages/properties";
import Rooms from "@/pages/rooms";
import Leads from "@/pages/leads";
import Bookings from "@/pages/bookings";
import Guests from "@/pages/guests";
import Payments from "@/pages/payments";
import Complaints from "@/pages/complaints";
import Invoices from "@/pages/invoices";
import Electricity from "@/pages/electricity";
import MeterReadings from "@/pages/meter-readings";
import BedMaster from "@/pages/bed-master";
import BedTransfers from "@/pages/bed-transfers";
import Messaging from "@/pages/messaging";
import Vacancy from "@/pages/vacancy";
import { AppLayout } from "@/components/layout/app-layout";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <AppLayout>
          <Route path="/" component={Dashboard} />
          <Route path="/properties" component={Properties} />
          <Route path="/rooms" component={Rooms} />
          <Route path="/bed-master" component={BedMaster} />
          <Route path="/bed-transfers" component={BedTransfers} />
          <Route path="/vacancy" component={Vacancy} />
          <Route path="/leads" component={Leads} />
          <Route path="/bookings" component={Bookings} />
          <Route path="/guests" component={Guests} />
          <Route path="/payments" component={Payments} />
          <Route path="/invoices" component={Invoices} />
          <Route path="/electricity" component={Electricity} />
          <Route path="/meter-readings" component={MeterReadings} />
          <Route path="/messaging" component={Messaging} />
          <Route path="/complaints" component={Complaints} />
        </AppLayout>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
