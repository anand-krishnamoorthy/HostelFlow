import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Bed, Plus, Search, Filter, Users, Home, Building, Grid, List, Phone, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { Bed as BedType, Room } from '@shared/schema';

const formSchema = z.object({
  roomId: z.string().min(1, "Room is required"),
  bedNumber: z.string().min(1, "Bed number is required"),
});

type FormData = z.infer<typeof formSchema>;

interface BedWithDetails extends BedType {
  roomNumber?: string;
  roomType?: string;
  monthlyRent?: string;
  securityDeposit?: string;
  propertyId?: string;
  propertyName?: string;
  propertyAddress?: string;
  propertyCity?: string;
  isOccupied: boolean;
  guestName?: string | null;
  guestPhone?: string | null;
  checkInDate?: string | null;
}

export default function BedMasterPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const [selectedRoom, setSelectedRoom] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewType, setViewType] = useState<'table' | 'cards'>('table');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      roomId: "",
      bedNumber: "",
    },
  });

  // Fetch all beds with room and property details
  const { data: beds = [], isLoading: bedsLoading } = useQuery<BedWithDetails[]>({
    queryKey: ['/api/beds/detailed'],
  });

  // Guest names are now working correctly - debug logs removed

  // Fetch rooms with guests for card view
  const { data: roomsWithGuests = [], isLoading: roomsLoading } = useQuery<any[]>({
    queryKey: ['/api/rooms/with-guests'],
  });

  // Fetch properties for filtering
  const { data: properties = [] } = useQuery<any[]>({
    queryKey: ['/api/properties'],
  });

  // Fetch rooms for bed creation
  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
  });

  // Create bed mutation
  const createBedMutation = useMutation({
    mutationFn: async (data: FormData) => {
      await apiRequest("POST", "/api/beds", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/beds'] });
      queryClient.invalidateQueries({ queryKey: ['/api/beds/detailed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      toast({
        title: "Success",
        description: "Bed created successfully",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create bed",
        variant: "destructive",
      });
    },
  });

  // Note: Bed initialization is now automatic when creating rooms

  const onSubmit = (data: FormData) => {
    createBedMutation.mutate(data);
  };

  // Filter beds based on search and filters
  const filteredBeds = beds.filter((bed) => {
    const matchesSearch = bed.bedNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         bed.roomNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         bed.propertyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         bed.guestName?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesProperty = selectedProperty === 'all' || bed.propertyId === selectedProperty;
    const matchesRoom = selectedRoom === 'all' || bed.roomId === selectedRoom;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'occupied' && bed.isOccupied) ||
                         (statusFilter === 'available' && !bed.isOccupied);

    return matchesSearch && matchesProperty && matchesRoom && matchesStatus;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredBeds.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedBeds = filteredBeds.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedProperty, selectedRoom, statusFilter]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (items: string) => {
    setItemsPerPage(parseInt(items));
    setCurrentPage(1);
  };

  // Get rooms for the selected property
  const filteredRooms = selectedProperty === 'all' 
    ? rooms 
    : rooms.filter(room => room.propertyId === selectedProperty);

  // Statistics
  const totalBeds = beds.length;
  const occupiedBeds = beds.filter(bed => bed.isOccupied).length;
  const availableBeds = totalBeds - occupiedBeds;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const getBedStatusBadge = (bed: BedWithDetails) => {
    if (bed.isOccupied) {
      return <Badge variant="destructive">Occupied</Badge>;
    }
    return <Badge variant="default">Available</Badge>;
  };

  if (bedsLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-32">
          <div className="text-lg">Loading bed information...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Bed Master</h1>
          <p className="text-muted-foreground">Comprehensive bed management across all properties. Beds are automatically created when you add rooms.</p>
        </div>
        <div className="flex gap-3">
          {/* View Type Toggle */}
          <div className="flex items-center border rounded-lg p-1">
            <Button
              variant={viewType === 'table' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewType('table')}
              className="px-3"
              data-testid="button-table-view"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant={viewType === 'cards' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewType('cards')}
              className="px-3"
              data-testid="button-card-view"
            >
              <Grid className="h-4 w-4" />
            </Button>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-bed">
                <Plus className="w-4 h-4 mr-2" />
                Add Bed
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add New Bed</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="roomId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Room</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-room">
                              <SelectValue placeholder="Select a room" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {rooms.map((room) => {
                              const property = properties.find((p: any) => p.id === room.propertyId);
                              return (
                                <SelectItem key={room.id} value={room.id}>
                                  {property?.name} - Room {room.roomNumber}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="bedNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bed Number</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., B1, B2" {...field} data-testid="input-bed-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createBedMutation.isPending}
                      data-testid="button-submit"
                    >
                      {createBedMutation.isPending ? 'Creating...' : 'Create Bed'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Beds</CardTitle>
            <Bed className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-beds">{totalBeds}</div>
            <p className="text-xs text-muted-foreground">
              Across all properties
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Occupied Beds</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-occupied-beds">{occupiedBeds}</div>
            <p className="text-xs text-muted-foreground">
              Currently in use
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Beds</CardTitle>
            <Home className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-available-beds">{availableBeds}</div>
            <p className="text-xs text-muted-foreground">
              Ready for booking
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Occupancy Rate</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-occupancy-rate">{occupancyRate}%</div>
            <p className="text-xs text-muted-foreground">
              Overall occupancy
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search beds, rooms, properties, or guests..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
              data-testid="input-search-beds"
            />
          </div>
          <Select value={selectedProperty} onValueChange={setSelectedProperty}>
            <SelectTrigger className="w-[200px]" data-testid="select-property-filter">
              <SelectValue placeholder="All Properties" />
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
          <Select value={selectedRoom} onValueChange={setSelectedRoom}>
            <SelectTrigger className="w-[200px]" data-testid="select-room-filter">
              <SelectValue placeholder="All Rooms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rooms</SelectItem>
              {filteredRooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>
                  Room {room.roomNumber}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="occupied">Occupied</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Content based on view type */}
      {viewType === 'table' ? (
        // Beds Table
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>All Beds ({filteredBeds.length})</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Show:</span>
              <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                <SelectTrigger className="w-20" data-testid="select-items-per-page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">per page</span>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bed Number</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Room Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Guest</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedBeds.map((bed) => (
                <TableRow key={bed.id} data-testid={`row-bed-${bed.id}`}>
                  <TableCell className="font-medium">{bed.bedNumber}</TableCell>
                  <TableCell>{bed.propertyName || 'Unknown'}</TableCell>
                  <TableCell>Room {bed.roomNumber || 'Unknown'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {bed.roomType || 'Unknown'}
                    </Badge>
                  </TableCell>
                  <TableCell>{getBedStatusBadge(bed)}</TableCell>
                  <TableCell>
                    {bed.isOccupied && bed.guestName ? (
                      <span className="text-sm font-medium">{bed.guestName}</span>
                    ) : bed.isOccupied ? (
                      <span className="text-sm text-orange-600">Occupied (Guest info missing)</span>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {bed.createdAt ? new Date(bed.createdAt).toLocaleDateString() : '-'}
                  </TableCell>
                </TableRow>
              ))}
              {paginatedBeds.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="text-muted-foreground">
                      {searchTerm || selectedProperty !== 'all' || selectedRoom !== 'all' || statusFilter !== 'all'
                        ? 'No beds found matching your filters.'
                        : 'No beds found. Initialize beds for rooms or create beds manually.'}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Pagination Controls */}
          {filteredBeds.length > 0 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredBeds.length)} of {filteredBeds.length} beds
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => {
                      // Show first page, last page, current page, and 2 pages around current
                      return page === 1 || 
                             page === totalPages || 
                             Math.abs(page - currentPage) <= 2;
                    })
                    .map((page, index, arr) => {
                      // Add ellipsis if there's a gap
                      const showEllipsis = index > 0 && page - arr[index - 1] > 1;
                      return (
                        <div key={page} className="flex items-center">
                          {showEllipsis && (
                            <span className="px-2 py-1 text-sm text-muted-foreground">...</span>
                          )}
                          <Button
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => handlePageChange(page)}
                            data-testid={`button-page-${page}`}
                            className="min-w-[32px]"
                          >
                            {page}
                          </Button>
                        </div>
                      );
                    })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  data-testid="button-next-page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      ) : (
        // Room Cards View
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Room Overview</h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Show:</span>
              <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                <SelectTrigger className="w-20" data-testid="select-cards-items-per-page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">6</SelectItem>
                  <SelectItem value="12">12</SelectItem>
                  <SelectItem value="24">24</SelectItem>
                  <SelectItem value="48">48</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">per page</span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roomsWithGuests
              .filter((room: any) => {
                if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
                
                // Filter by search term
                if (searchTerm) {
                  const searchLower = searchTerm.toLowerCase();
                  const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
                  const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
                  const matchesGuest = room.guests?.some((guest: any) => 
                    guest.name?.toLowerCase().includes(searchLower) ||
                    guest.phone?.includes(searchTerm)
                  );
                  if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
                }
                
                return true;
              })
              .slice(startIndex, endIndex)
            .map((room: any) => (
              <Card key={room.id} className="hover:shadow-md transition-shadow" data-testid={`card-room-${room.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">Room {room.roomNumber}</CardTitle>
                      <p className="text-sm text-muted-foreground">{room.propertyName}</p>
                    </div>
                    <Badge variant={room.occupancyRate === 100 ? 'destructive' : room.occupancyRate > 0 ? 'default' : 'secondary'}>
                      {room.occupancyRate}% occupied
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Room Type:</span>
                    <Badge variant="outline" className="capitalize">{room.roomType}</Badge>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Capacity:</span>
                    <span>{room.occupiedBeds}/{room.totalBeds} beds</span>
                  </div>
                  
                  {room.guests && room.guests.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">Current Guests:</h4>
                      {room.guests.map((guest: any, index: number) => (
                        <div key={index} className="bg-muted/50 rounded-lg p-3 space-y-1">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-sm">{guest.name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            <span>{guest.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            <span>Check-in: {new Date(guest.checkInDate).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Bed className="h-3 w-3" />
                            <span>Bed {guest.bedNumber}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {room.availableBeds > 0 && (
                    <div className="text-center p-2 bg-green-50 dark:bg-green-950 rounded-lg">
                      <span className="text-sm text-green-700 dark:text-green-300">
                        {room.availableBeds} bed{room.availableBeds > 1 ? 's' : ''} available
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          
          </div>
          
          {/* Empty state for card view */}
          {roomsWithGuests.filter((room: any) => {
            if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
            if (searchTerm) {
              const searchLower = searchTerm.toLowerCase();
              const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
              const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
              const matchesGuest = room.guests?.some((guest: any) => 
                guest.name?.toLowerCase().includes(searchLower) ||
                guest.phone?.includes(searchTerm)
              );
              if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
            }
            return true;
          }).length === 0 && (
            <div className="text-center py-8">
              <div className="text-muted-foreground">
                {searchTerm || selectedProperty !== 'all'
                  ? 'No rooms found matching your filters.'
                  : 'No rooms found.'}
              </div>
            </div>
          )}

          {/* Pagination Controls for Card View */}
          {roomsWithGuests.filter((room: any) => {
            if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
            if (searchTerm) {
              const searchLower = searchTerm.toLowerCase();
              const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
              const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
              const matchesGuest = room.guests?.some((guest: any) => 
                guest.name?.toLowerCase().includes(searchLower) ||
                guest.phone?.includes(searchTerm)
              );
              if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
            }
            return true;
          }).length > 0 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1} to {Math.min(endIndex, roomsWithGuests.filter((room: any) => {
                  if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
                  if (searchTerm) {
                    const searchLower = searchTerm.toLowerCase();
                    const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
                    const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
                    const matchesGuest = room.guests?.some((guest: any) => 
                      guest.name?.toLowerCase().includes(searchLower) ||
                      guest.phone?.includes(searchTerm)
                    );
                    if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
                  }
                  return true;
                }).length)} of {roomsWithGuests.filter((room: any) => {
                  if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
                  if (searchTerm) {
                    const searchLower = searchTerm.toLowerCase();
                    const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
                    const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
                    const matchesGuest = room.guests?.some((guest: any) => 
                      guest.name?.toLowerCase().includes(searchLower) ||
                      guest.phone?.includes(searchTerm)
                    );
                    if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
                  }
                  return true;
                }).length} rooms
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  data-testid="button-cards-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.ceil(roomsWithGuests.filter((room: any) => {
                    if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
                    if (searchTerm) {
                      const searchLower = searchTerm.toLowerCase();
                      const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
                      const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
                      const matchesGuest = room.guests?.some((guest: any) => 
                        guest.name?.toLowerCase().includes(searchLower) ||
                        guest.phone?.includes(searchTerm)
                      );
                      if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
                    }
                    return true;
                  }).length / itemsPerPage) }, (_, i) => i + 1)
                    .filter(page => {
                      const totalPagesForCards = Math.ceil(roomsWithGuests.filter((room: any) => {
                        if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
                        if (searchTerm) {
                          const searchLower = searchTerm.toLowerCase();
                          const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
                          const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
                          const matchesGuest = room.guests?.some((guest: any) => 
                            guest.name?.toLowerCase().includes(searchLower) ||
                            guest.phone?.includes(searchTerm)
                          );
                          if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
                        }
                        return true;
                      }).length / itemsPerPage);
                      return page === 1 || 
                             page === totalPagesForCards || 
                             Math.abs(page - currentPage) <= 2;
                    })
                    .map((page, index, arr) => {
                      const showEllipsis = index > 0 && page - arr[index - 1] > 1;
                      return (
                        <div key={page} className="flex items-center">
                          {showEllipsis && (
                            <span className="px-2 py-1 text-sm text-muted-foreground">...</span>
                          )}
                          <Button
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => handlePageChange(page)}
                            data-testid={`button-cards-page-${page}`}
                            className="min-w-[32px]"
                          >
                            {page}
                          </Button>
                        </div>
                      );
                    })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === Math.ceil(roomsWithGuests.filter((room: any) => {
                    if (selectedProperty !== 'all' && room.propertyId !== selectedProperty) return false;
                    if (searchTerm) {
                      const searchLower = searchTerm.toLowerCase();
                      const matchesRoom = room.roomNumber?.toLowerCase().includes(searchLower);
                      const matchesProperty = room.propertyName?.toLowerCase().includes(searchLower);
                      const matchesGuest = room.guests?.some((guest: any) => 
                        guest.name?.toLowerCase().includes(searchLower) ||
                        guest.phone?.includes(searchTerm)
                      );
                      if (!matchesRoom && !matchesProperty && !matchesGuest) return false;
                    }
                    return true;
                  }).length / itemsPerPage)}
                  data-testid="button-cards-next-page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}