import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Building, 
  TrendingUp, 
  IndianRupee, 
  Users, 
  Phone, 
  Calendar, 
  Eye, 
  Check,
  UserPlus,
  LogIn,
  AlertTriangle,
  Bed
} from "lucide-react";
import { CheckInModal } from "@/components/modals/check-in-modal";
import { LeadModal } from "@/components/modals/lead-modal";
import { PaymentModal } from "@/components/modals/payment-modal";
import { ComplaintModal } from "@/components/modals/complaint-modal";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useState } from "react";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats = {}, isLoading: statsLoading } = useQuery<any>({
    queryKey: ['/api/dashboard/stats'],
    enabled: isAuthenticated,
  });

  const { data: leads = [] } = useQuery<any[]>({
    queryKey: ['/api/leads'],
    enabled: isAuthenticated,
  });

  const { data: properties = [] } = useQuery<any[]>({
    queryKey: ['/api/properties'],
    enabled: isAuthenticated,
  });

  const { data: propertyStats = [] } = useQuery<any[]>({
    queryKey: ['/api/properties/stats'],
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Filter recent leads (last 5)
  const recentLeads = leads.slice(0, 5);

  // Pipeline counts
  const pipelineCounts = {
    contact: leads.filter((lead: any) => lead.status === 'contact').length,
    scheduled: leads.filter((lead: any) => lead.status === 'scheduled').length,
    visited: leads.filter((lead: any) => lead.status === 'visited').length,
    converted: leads.filter((lead: any) => lead.status === 'converted').length,
  };

  return (
    <div className="p-4 md:p-6">
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-sm md:text-base text-slate-600 hidden sm:block">Welcome back! Here's what's happening with your properties.</p>
          </div>
          <Button onClick={() => setShowLeadModal(true)} data-testid="button-add-lead" className="w-full sm:w-auto">
            <UserPlus className="mr-2 h-4 w-4" />
            Add Lead
          </Button>
        </div>
      </div>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Total Properties</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-total-properties">
                      {statsLoading ? '...' : stats?.totalProperties || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Building className="text-primary text-xl" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-green-600 font-medium">+2</span>
                  <span className="text-slate-600 ml-1">since last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Occupancy Rate</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-occupancy-rate">
                      {statsLoading ? '...' : `${stats?.occupancyRate || 0}%`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="text-green-600 text-xl" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-green-600 font-medium">+5%</span>
                  <span className="text-slate-600 ml-1">from last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Monthly Revenue</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-monthly-revenue">
                      {statsLoading ? '...' : `₹${stats?.monthlyRevenue?.toLocaleString() || 0}`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <IndianRupee className="text-yellow-600 text-xl" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-green-600 font-medium">+12%</span>
                  <span className="text-slate-600 ml-1">vs last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Total Rent</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-total-rent">
                      {statsLoading ? '...' : `₹${stats?.totalRent?.toLocaleString() || 0}`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <IndianRupee className="text-orange-600 text-xl" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-slate-500 font-medium">All properties</span>
                  <span className="text-slate-600 ml-1">combined rent</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Vacant Beds</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-vacant-beds">
                      {statsLoading ? '...' : stats?.vacantBeds || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <Bed className="text-red-600 text-xl" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-red-600 font-medium">₹{stats?.vacantRent?.toLocaleString() || 0}</span>
                  <span className="text-slate-600 ml-1">potential rent</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Active Leads</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-active-leads">
                      {statsLoading ? '...' : stats?.activeLeads || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Users className="text-purple-600 text-xl" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-yellow-600 font-medium">+8</span>
                  <span className="text-slate-600 ml-1">new this week</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Dashboard Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Leads Pipeline */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="border-b">
                  <div className="flex items-center justify-between">
                    <CardTitle>Leads Pipeline</CardTitle>
                    <Button variant="ghost" size="sm" data-testid="button-view-all-leads">
                      View All
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {/* Pipeline Stages */}
                  <div className="grid grid-cols-4 gap-4 mb-6">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Phone className="text-primary" />
                      </div>
                      <h4 className="font-medium text-slate-900">Contact</h4>
                      <p className="text-2xl font-bold text-primary mt-1" data-testid="text-pipeline-contact">
                        {pipelineCounts.contact}
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Calendar className="text-yellow-600" />
                      </div>
                      <h4 className="font-medium text-slate-900">Scheduled</h4>
                      <p className="text-2xl font-bold text-yellow-600 mt-1" data-testid="text-pipeline-scheduled">
                        {pipelineCounts.scheduled}
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Eye className="text-green-600" />
                      </div>
                      <h4 className="font-medium text-slate-900">Visited</h4>
                      <p className="text-2xl font-bold text-green-600 mt-1" data-testid="text-pipeline-visited">
                        {pipelineCounts.visited}
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Check className="text-purple-600" />
                      </div>
                      <h4 className="font-medium text-slate-900">Converted</h4>
                      <p className="text-2xl font-bold text-purple-600 mt-1" data-testid="text-pipeline-converted">
                        {pipelineCounts.converted}
                      </p>
                    </div>
                  </div>

                  {/* Recent Leads */}
                  <div className="space-y-4">
                    {recentLeads.length === 0 ? (
                      <div className="text-center py-8 text-slate-500">
                        <Users className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                        <p>No leads available</p>
                        <p className="text-sm">Start by adding your first lead</p>
                      </div>
                    ) : (
                      recentLeads.map((lead: any) => (
                        <div key={lead.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg" data-testid={`card-lead-${lead.id}`}>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-slate-300 rounded-full flex items-center justify-center">
                              <Users className="text-slate-600 h-5 w-5" />
                            </div>
                            <div>
                              <h5 className="font-medium text-slate-900" data-testid={`text-lead-name-${lead.id}`}>
                                {lead.name}
                              </h5>
                              <p className="text-sm text-slate-600" data-testid={`text-lead-phone-${lead.id}`}>
                                {lead.phone}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge 
                              variant={lead.status === 'contact' ? 'default' : 
                                     lead.status === 'scheduled' ? 'secondary' : 
                                     lead.status === 'visited' ? 'outline' : 'destructive'}
                              data-testid={`badge-lead-status-${lead.id}`}
                            >
                              {lead.status}
                            </Badge>
                            <span className="text-sm text-slate-500" data-testid={`text-lead-source-${lead.id}`}>
                              {lead.source}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader className="border-b">
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-3">
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start"
                    onClick={() => setShowLeadModal(true)}
                    data-testid="button-quick-add-lead"
                  >
                    <UserPlus className="mr-3 h-4 w-4 text-primary" />
                    Add New Lead
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start"
                    onClick={() => setShowCheckInModal(true)}
                    data-testid="button-quick-checkin"
                  >
                    <LogIn className="mr-3 h-4 w-4 text-green-600" />
                    Guest Check-in
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start"
                    onClick={() => setShowPaymentModal(true)}
                    data-testid="button-quick-collect-rent"
                  >
                    <IndianRupee className="mr-3 h-4 w-4 text-yellow-600" />
                    Collect Rent
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start"
                    onClick={() => setShowComplaintModal(true)}
                    data-testid="button-quick-complaint"
                  >
                    <AlertTriangle className="mr-3 h-4 w-4 text-red-600" />
                    Log Complaint
                  </Button>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader className="border-b">
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="text-center py-8 text-slate-500">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Check className="h-6 w-6 text-slate-400" />
                    </div>
                    <p>No recent activity</p>
                    <p className="text-sm">Activity will appear here as you use the system</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Room Status Overview */}
          <div className="mt-8">
            <Card>
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <CardTitle>Room Status Overview</CardTitle>
                  <select className="px-3 py-2 border border-slate-300 rounded-lg text-sm" data-testid="select-property-filter">
                    <option>All Properties</option>
                    {properties.map((property: any) => (
                      <option key={property.id} value={property.id}>
                        {property.name}
                      </option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {properties.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Building className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                    <h3 className="text-lg font-medium mb-2">No Properties Available</h3>
                    <p className="text-sm">Add your first property to see room status overview</p>
                    <Button className="mt-4" data-testid="button-add-property">
                      Add Property
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {properties.map((property: any) => {
                      // Find the stats for this property
                      const propStats = propertyStats.find((stat: any) => stat.id === property.id);
                      const totalBeds = propStats?.totalBeds || 0;
                      const occupiedBeds = propStats?.occupiedBeds || 0;
                      const availableBeds = totalBeds - occupiedBeds;
                      const occupancyRate = propStats?.occupancyRate || 0;

                      return (
                        <div key={property.id} className="border border-slate-200 rounded-lg p-4" data-testid={`card-property-${property.id}`}>
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium text-slate-900" data-testid={`text-property-name-${property.id}`}>
                              {property.name}
                            </h4>
                            <span className="text-xs text-slate-500" data-testid={`text-property-city-${property.id}`}>
                              {property.city}
                            </span>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-600">Total Beds:</span>
                              <span className="font-medium" data-testid={`text-total-beds-${property.id}`}>
                                {totalBeds}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-600">Occupied:</span>
                              <span className="font-medium text-green-600" data-testid={`text-occupied-beds-${property.id}`}>
                                {occupiedBeds}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-600">Available:</span>
                              <span className="font-medium text-yellow-600" data-testid={`text-available-beds-${property.id}`}>
                                {availableBeds}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3">
                            <Progress value={occupancyRate} className="h-2" />
                            <p className="text-xs text-slate-500 mt-1" data-testid={`text-occupancy-${property.id}`}>
                              {occupancyRate}% occupied
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
        </div>

      {/* Modals */}
      <CheckInModal open={showCheckInModal} onOpenChange={setShowCheckInModal} />
      <LeadModal open={showLeadModal} onOpenChange={setShowLeadModal} />
      <PaymentModal open={showPaymentModal} onOpenChange={setShowPaymentModal} />
      <ComplaintModal open={showComplaintModal} onOpenChange={setShowComplaintModal} />
    </div>
  );
}
