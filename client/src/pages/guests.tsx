import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserCheck, Plus, Search, Phone, Mail, MapPin, Calendar } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Guests() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [propertyFilter, setPropertyFilter] = useState("all");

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

  const { data: bookings = [], isLoading: bookingsLoading } = useQuery<any[]>({
    queryKey: ['/api/bookings'],
    enabled: isAuthenticated,
  });

  const { data: properties = [] } = useQuery<any[]>({
    queryKey: ['/api/properties'],
    enabled: isAuthenticated,
  });

  const { data: rooms = [] } = useQuery<any[]>({
    queryKey: ['/api/rooms'],
    enabled: isAuthenticated,
  });

  const { data: beds = [] } = useQuery<any[]>({
    queryKey: ['/api/beds/detailed'],
    enabled: isAuthenticated,
  });

  // Create lookup maps for efficient data retrieval
  const propertyMap = useMemo(() => {
    return properties.reduce((acc: any, property: any) => {
      acc[property.id] = property;
      return acc;
    }, {});
  }, [properties]);

  const roomMap = useMemo(() => {
    return rooms.reduce((acc: any, room: any) => {
      acc[room.id] = room;
      return acc;
    }, {});
  }, [rooms]);

  const bedMap = useMemo(() => {
    return beds.reduce((acc: any, bed: any) => {
      acc[bed.id] = bed;
      return acc;
    }, {});
  }, [beds]);

  // Filter guests based on search, status, and property
  const filteredGuests = bookings.filter((booking: any) => {
    const matchesSearch = booking.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         booking.guestPhone.includes(searchTerm) ||
                         booking.guestEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
    const matchesProperty = propertyFilter === "all" || booking.propertyId === propertyFilter;
    return matchesSearch && matchesStatus && matchesProperty;
  });

  // Guest stats
  const guestStats = {
    active: bookings.filter((booking: any) => booking.status === 'active').length,
    checkoutNotice: bookings.filter((booking: any) => booking.status === 'checkout_notice').length,
    checkedOut: bookings.filter((booking: any) => booking.status === 'checked_out').length,
    total: bookings.length,
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'default';
      case 'checkout_notice':
        return 'secondary';
      case 'checked_out':
        return 'outline';
      default:
        return 'secondary';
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
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Guest Management</h1>
        <p className="text-slate-600">Manage current and past guests across all properties</p>
      </div>
      
      {/* Guest Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Active Guests</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-active-guests">
                      {guestStats.active}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <UserCheck className="text-green-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Notice Period</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-notice-guests">
                      {guestStats.checkoutNotice}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Calendar className="text-yellow-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Past Guests</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-past-guests">
                      {guestStats.checkedOut}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <UserCheck className="text-slate-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Total Guests</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-total-guests">
                      {guestStats.total}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <UserCheck className="text-primary text-xl" />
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
                      placeholder="Search guests by name, phone, or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-guests"
                    />
                  </div>
                </div>
                <Select value={propertyFilter} onValueChange={setPropertyFilter}>
                  <SelectTrigger className="w-full md:w-48" data-testid="select-property-filter">
                    <SelectValue placeholder="Filter by property" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Properties</SelectItem>
                    {properties.map((property: any) => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.propertyName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-48" data-testid="select-status-filter">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="checkout_notice">Notice Period</SelectItem>
                    <SelectItem value="checked_out">Checked Out</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
      </Card>

      {/* Guests Table */}
      <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>All Guests ({filteredGuests.length})</CardTitle>
                <Button 
                  className="flex items-center gap-2"
                  onClick={() => window.location.href = '/bookings'}
                  data-testid="button-add-guest"
                >
                  <Plus className="h-4 w-4" />
                  Add Guest
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {bookingsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-slate-200 rounded w-full mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : filteredGuests.length === 0 ? (
                <div className="text-center py-12">
                  <UserCheck className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {searchTerm || statusFilter !== "all" || propertyFilter !== "all" ? "No guests found" : "No guests available"}
                  </h3>
                  <p className="text-slate-600 mb-6">
                    {searchTerm || statusFilter !== "all" || propertyFilter !== "all"
                      ? "Try adjusting your filters to see more results"
                      : "Guests will appear here after they check in"
                    }
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Guest Name</TableHead>
                        <TableHead>Contact Information</TableHead>
                        <TableHead>Property & Room Details</TableHead>
                        <TableHead>Check-in Date</TableHead>
                        <TableHead>Monthly Rent</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredGuests.map((guest: any) => {
                        const property = propertyMap[guest.propertyId];
                        const room = roomMap[guest.roomId];
                        const bed = bedMap[guest.bedId];
                        
                        return (
                          <TableRow key={guest.id} data-testid={`row-guest-${guest.id}`}>
                            <TableCell className="font-medium" data-testid={`text-guest-name-${guest.id}`}>
                              <div>
                                <p>{guest.guestName}</p>
                                <p className="text-xs text-slate-500">
                                  ID: {guest.idProofType} - {guest.idProofNumber}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="flex items-center gap-1">
                                  <Phone className="h-3 w-3 text-slate-400" />
                                  <span className="text-sm" data-testid={`text-guest-phone-${guest.id}`}>
                                    {guest.guestPhone || 'No phone'}
                                  </span>
                                </div>
                                {guest.guestEmail && (
                                  <div className="flex items-center gap-1">
                                    <Mail className="h-3 w-3 text-slate-400" />
                                    <span className="text-xs text-slate-500" data-testid={`text-guest-email-${guest.id}`}>
                                      {guest.guestEmail}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell data-testid={`text-room-details-${guest.id}`}>
                              <div className="space-y-1">
                                <div className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3 text-slate-400" />
                                  <span className="text-sm font-medium">{property?.name || 'Unknown Property'}</span>
                                </div>
                                <div className="text-xs text-slate-600">
                                  Room {room?.roomNumber || 'N/A'} - Bed {bed?.bedNumber || 'N/A'}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm" data-testid={`text-checkin-date-${guest.id}`}>
                              {new Date(guest.checkInDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="font-medium" data-testid={`text-monthly-rent-${guest.id}`}>
                              ₹{parseFloat(guest.monthlyRent).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Badge 
                                variant={getStatusBadgeVariant(guest.status)}
                                data-testid={`badge-guest-status-${guest.id}`}
                              >
                                {guest.status.replace('_', ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button variant="outline" size="sm" data-testid={`button-view-guest-${guest.id}`}>
                                View Profile
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
      </Card>
    </div>
  );
}
