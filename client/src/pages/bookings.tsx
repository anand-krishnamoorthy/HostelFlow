import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";

import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarDays, Plus, Search, LogIn, LogOut, Calendar, Upload } from "lucide-react";
import { CheckInModal } from "@/components/modals/check-in-modal";
import { GuestImportModal } from "@/components/modals/guest-import-modal";
import { CheckoutModal } from "@/components/modals/checkout-modal";
import { NoticeModal } from "@/components/modals/notice-modal";
import { ViewBookingModal } from "@/components/modals/view-booking-modal";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Bookings() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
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

  // Filter bookings based on search, status, and property
  const filteredBookings = bookings.filter((booking: any) => {
    const matchesSearch = booking.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         booking.guestPhone.includes(searchTerm) ||
                         booking.guestEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
    const matchesProperty = propertyFilter === "all" || booking.propertyId === propertyFilter;
    return matchesSearch && matchesStatus && matchesProperty;
  });

  // Booking stats
  const bookingStats = {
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <LogIn className="h-4 w-4" />;
      case 'checkout_notice':
        return <Calendar className="h-4 w-4" />;
      case 'checked_out':
        return <LogOut className="h-4 w-4" />;
      default:
        return <CalendarDays className="h-4 w-4" />;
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
    <div>
      <main className="flex-1 overflow-y-auto">
        <Header 
          title="Bookings & Check-ins"
          subtitle="Manage guest bookings, check-ins, and check-outs"
          action={
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowImportModal(true)} 
                data-testid="button-import-guests"
              >
                <Upload className="mr-2 h-4 w-4" />
                Import Guests
              </Button>
              <Button onClick={() => setShowCheckInModal(true)} data-testid="button-new-checkin">
                <Plus className="mr-2 h-4 w-4" />
                New Check-in
              </Button>
            </div>
          }
        />

        <div className="p-4 md:p-6">
          {/* Booking Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Active Bookings</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-active-bookings">
                      {bookingStats.active}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <LogIn className="text-green-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Notice Period</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-notice-bookings">
                      {bookingStats.checkoutNotice}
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
                    <p className="text-slate-600 text-sm font-medium">Checked Out</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-checkout-bookings">
                      {bookingStats.checkedOut}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                    <LogOut className="text-slate-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Total Bookings</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-total-bookings">
                      {bookingStats.total}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <CalendarDays className="text-primary text-xl" />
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
                      placeholder="Search bookings by guest name, phone, or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-bookings"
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
                        {property.name}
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

          {/* Bookings Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Bookings ({filteredBookings.length})</CardTitle>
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
              ) : filteredBookings.length === 0 ? (
                <div className="text-center py-12">
                  <CalendarDays className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {searchTerm || statusFilter !== "all" || propertyFilter !== "all" ? "No bookings found" : "No bookings available"}
                  </h3>
                  <p className="text-slate-600 mb-6">
                    {searchTerm || statusFilter !== "all" || propertyFilter !== "all"
                      ? "Try adjusting your filters to see more results"
                      : "Start by checking in your first guest"
                    }
                  </p>
                  {!searchTerm && statusFilter === "all" && propertyFilter === "all" && (
                    <Button onClick={() => setShowCheckInModal(true)} data-testid="button-first-checkin">
                      <Plus className="mr-2 h-4 w-4" />
                      First Check-in
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Guest Name</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Property & Room Details</TableHead>
                        <TableHead>Check-in Date</TableHead>
                        <TableHead>Monthly Rent</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredBookings.map((booking: any) => {
                        const property = propertyMap[booking.propertyId];
                        const room = roomMap[booking.roomId];
                        const bed = bedMap[booking.bedId];
                        
                        return (
                          <TableRow key={booking.id} data-testid={`row-booking-${booking.id}`}>
                            <TableCell className="font-medium" data-testid={`text-guest-name-${booking.id}`}>
                              <div>
                                <p>{booking.guestName}</p>
                                <p className="text-xs text-slate-500">
                                  ID: {booking.idProofType} - {booking.idProofNumber}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <p className="text-sm" data-testid={`text-guest-phone-${booking.id}`}>
                                  {booking.guestPhone || 'No phone'}
                                </p>
                                {booking.guestEmail && (
                                  <p className="text-xs text-slate-500" data-testid={`text-guest-email-${booking.id}`}>
                                    {booking.guestEmail}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell data-testid={`text-room-details-${booking.id}`}>
                              <div className="space-y-1">
                                <div className="flex items-center gap-1">
                                  <span className="text-sm font-medium">{property?.name || 'Unknown Property'}</span>
                                </div>
                                <div className="text-xs text-slate-600">
                                  Room {room?.roomNumber || 'N/A'} - Bed {bed?.bedNumber || 'N/A'}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm" data-testid={`text-checkin-date-${booking.id}`}>
                              {new Date(booking.checkInDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="font-medium" data-testid={`text-monthly-rent-${booking.id}`}>
                              ₹{parseFloat(booking.monthlyRent).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Badge 
                              variant={getStatusBadgeVariant(booking.status)}
                              className="flex items-center gap-1 w-fit"
                              data-testid={`badge-booking-status-${booking.id}`}
                            >
                              {getStatusIcon(booking.status)}
                              {booking.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {booking.status === 'active' && (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    setSelectedBooking(booking);
                                    setShowNoticeModal(true);
                                  }}
                                  data-testid={`button-notice-${booking.id}`}
                                >
                                  Give Notice
                                </Button>
                              )}
                              {booking.status === 'checkout_notice' && (
                                <Button 
                                  variant="default" 
                                  size="sm"
                                  onClick={() => {
                                    setSelectedBooking(booking);
                                    setShowCheckoutModal(true);
                                  }}
                                  data-testid={`button-checkout-${booking.id}`}
                                >
                                  Checkout
                                </Button>
                              )}
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => {
                                  setSelectedBooking(booking);
                                  setShowViewModal(true);
                                }}
                                data-testid={`button-view-booking-${booking.id}`}
                              >
                                View
                              </Button>
                            </div>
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
      </main>

      <CheckInModal open={showCheckInModal} onOpenChange={setShowCheckInModal} />
      <GuestImportModal open={showImportModal} onOpenChange={setShowImportModal} />
      <NoticeModal 
        open={showNoticeModal} 
        onOpenChange={setShowNoticeModal} 
        booking={selectedBooking}
      />
      <CheckoutModal 
        open={showCheckoutModal} 
        onOpenChange={setShowCheckoutModal} 
        booking={selectedBooking}
      />
      <ViewBookingModal 
        open={showViewModal} 
        onOpenChange={setShowViewModal} 
        booking={selectedBooking}
      />
    </div>
  );
}
