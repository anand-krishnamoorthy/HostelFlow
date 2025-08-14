import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Plus, Search, Phone, Calendar, Eye, Check } from "lucide-react";
import { LeadModal } from "@/components/modals/lead-modal";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

export default function Leads() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading } = useAuth();
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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

  const { data: leads = [], isLoading: leadsLoading } = useQuery<any[]>({
    queryKey: ['/api/leads'],
    enabled: isAuthenticated,
  });

  // Mutation for converting lead to guest
  const convertToGuestMutation = useMutation({
    mutationFn: async (leadData: any) => {
      // First update lead status to converted
      await apiRequest('PATCH', `/api/leads/${leadData.id}`, { 
        status: 'converted' 
      });
      
      // Then create a booking with lead information
      return await apiRequest('POST', '/api/bookings', {
        guestName: leadData.name,
        guestPhone: leadData.phone,
        guestEmail: leadData.email || '',
        propertyId: leadData.propertyId === 'none' ? '' : leadData.propertyId, 
        roomId: '', // Will be selected by user in booking form
        checkInDate: new Date().toISOString().split('T')[0], // Today
        monthlyRent: 0, // Will be set based on room selection
        securityDeposit: 0, // Will be set based on room selection
        status: 'pending', // Start as pending until room is assigned
        notes: `Converted from lead. Original source: ${leadData.source}. ${leadData.notes || ''}`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      toast({
        title: "Lead Converted",
        description: "Lead has been successfully converted to a guest booking. You can now assign a room.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Conversion Failed",
        description: "Failed to convert lead to guest. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleConvertToGuest = (lead: any) => {
    if (window.confirm(`Are you sure you want to convert ${lead.name} to a guest? This will create a new booking and mark the lead as converted.`)) {
      convertToGuestMutation.mutate(lead);
    }
  };

  // Filter leads based on search and status
  const filteredLeads = leads.filter((lead: any) => {
    const matchesSearch = lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lead.phone.includes(searchTerm) ||
                         lead.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Pipeline stats
  const pipelineStats = {
    contact: leads.filter((lead: any) => lead.status === 'contact').length,
    scheduled: leads.filter((lead: any) => lead.status === 'scheduled').length,
    visited: leads.filter((lead: any) => lead.status === 'visited').length,
    converted: leads.filter((lead: any) => lead.status === 'converted').length,
    lost: leads.filter((lead: any) => lead.status === 'lost').length,
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'contact':
        return 'default';
      case 'scheduled':
        return 'secondary';
      case 'visited':
        return 'outline';
      case 'converted':
        return 'default';
      case 'lost':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'contact':
        return <Phone className="h-4 w-4" />;
      case 'scheduled':
        return <Calendar className="h-4 w-4" />;
      case 'visited':
        return <Eye className="h-4 w-4" />;
      case 'converted':
        return <Check className="h-4 w-4" />;
      default:
        return <Users className="h-4 w-4" />;
    }
  };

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

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto">
        <Header 
          title="Leads Management"
          subtitle="Track and manage your leads through the conversion pipeline"
          action={
            <Button onClick={() => setShowLeadModal(true)} data-testid="button-add-lead">
              <Plus className="mr-2 h-4 w-4" />
              Add Lead
            </Button>
          }
        />

        <div className="p-6">
          {/* Pipeline Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Phone className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Contact</p>
                    <p className="text-2xl font-bold text-primary" data-testid="text-contact-count">
                      {pipelineStats.contact}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Calendar className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Scheduled</p>
                    <p className="text-2xl font-bold text-yellow-600" data-testid="text-scheduled-count">
                      {pipelineStats.scheduled}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Eye className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Visited</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="text-visited-count">
                      {pipelineStats.visited}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Check className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Converted</p>
                    <p className="text-2xl font-bold text-purple-600" data-testid="text-converted-count">
                      {pipelineStats.converted}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <Users className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Lost</p>
                    <p className="text-2xl font-bold text-red-600" data-testid="text-lost-count">
                      {pipelineStats.lost}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <Input
                      placeholder="Search leads by name, phone, or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-leads"
                    />
                  </div>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-48" data-testid="select-status-filter">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="contact">Contact</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="visited">Visited</SelectItem>
                    <SelectItem value="converted">Converted</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Leads Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Leads ({filteredLeads.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {leadsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-slate-200 rounded w-full mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : filteredLeads.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {searchTerm || statusFilter !== "all" ? "No leads found" : "No leads available"}
                  </h3>
                  <p className="text-slate-600 mb-6">
                    {searchTerm || statusFilter !== "all" 
                      ? "Try adjusting your filters to see more results"
                      : "Start by adding your first lead to begin tracking prospects"
                    }
                  </p>
                  {!searchTerm && statusFilter === "all" && (
                    <Button onClick={() => setShowLeadModal(true)} data-testid="button-add-first-lead">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Your First Lead
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Visit Date</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLeads.map((lead: any) => (
                        <TableRow key={lead.id} data-testid={`row-lead-${lead.id}`}>
                          <TableCell className="font-medium" data-testid={`text-lead-name-${lead.id}`}>
                            {lead.name}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="text-sm" data-testid={`text-lead-phone-${lead.id}`}>{lead.phone}</p>
                              {lead.email && (
                                <p className="text-xs text-slate-500" data-testid={`text-lead-email-${lead.id}`}>
                                  {lead.email}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell data-testid={`text-lead-source-${lead.id}`}>
                            <Badge variant="outline">{lead.source}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={getStatusBadgeVariant(lead.status)}
                              className="flex items-center gap-1 w-fit"
                              data-testid={`badge-lead-status-${lead.id}`}
                            >
                              {getStatusIcon(lead.status)}
                              {lead.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-slate-500" data-testid={`text-lead-visit-date-${lead.id}`}>
                            {lead.visitDate ? new Date(lead.visitDate).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : '-'}
                          </TableCell>
                          <TableCell className="text-sm text-slate-500" data-testid={`text-lead-created-${lead.id}`}>
                            {new Date(lead.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" data-testid={`button-view-lead-${lead.id}`}>
                                View
                              </Button>
                              {lead.status === 'visited' && (
                                <Button 
                                  variant="default" 
                                  size="sm" 
                                  onClick={() => handleConvertToGuest(lead)}
                                  data-testid={`button-convert-lead-${lead.id}`}
                                >
                                  Convert to Guest
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <LeadModal open={showLeadModal} onOpenChange={setShowLeadModal} />
    </div>
  );
}
