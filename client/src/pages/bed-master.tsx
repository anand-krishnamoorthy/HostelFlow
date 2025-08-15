import { useState } from 'react';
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
import { Bed, Plus, Search, Filter, Users, Home, Building } from 'lucide-react';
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
  guestName?: string;
}

export default function BedMasterPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const [selectedRoom, setSelectedRoom] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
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

      {/* Beds Grid View */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Bed Overview ({filteredBeds.length} beds)</h2>
        </div>

        {/* Group beds by property */}
        {properties.map((property) => {
          const propertyBeds = filteredBeds.filter(bed => bed.propertyId === property.id);
          if (propertyBeds.length === 0) return null;

          return (
            <Card key={property.id} className="overflow-hidden">
              <CardHeader className="bg-gray-50 dark:bg-gray-800 border-b">
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  {property.name}
                  <Badge variant="secondary" className="ml-auto">
                    {propertyBeds.length} beds
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {propertyBeds.map((bed) => (
                    <Card 
                      key={bed.id} 
                      className={`relative transition-all duration-200 hover:shadow-md ${
                        bed.isOccupied 
                          ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30' 
                          : 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30'
                      }`}
                      data-testid={`card-bed-${bed.id}`}
                    >
                      <CardContent className="p-4">
                        {/* Status indicator */}
                        <div className="flex items-center justify-between mb-3">
                          <Badge 
                            variant={bed.isOccupied ? "default" : "secondary"}
                            className={bed.isOccupied ? "bg-blue-600" : "bg-green-600"}
                          >
                            {bed.isOccupied ? "Occupied" : "Available"}
                          </Badge>
                          <Bed className={`h-4 w-4 ${bed.isOccupied ? 'text-blue-600' : 'text-green-600'}`} />
                        </div>

                        {/* Guest Name - Main Focus */}
                        <div className="mb-3">
                          <h3 className="font-bold text-lg leading-tight">
                            {bed.isOccupied ? (
                              <span className="text-blue-700 dark:text-blue-400">
                                {bed.guestName || 'Guest Name Not Available'}
                              </span>
                            ) : (
                              <span className="text-green-700 dark:text-green-400">
                                Available for Booking
                              </span>
                            )}
                          </h3>
                        </div>

                        {/* Bed Details */}
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Bed:</span>
                            <span className="font-medium">{bed.bedNumber}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Room:</span>
                            <span className="font-medium">{bed.roomNumber}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Type:</span>
                            <Badge variant="outline" className="text-xs capitalize">
                              {bed.roomType}
                            </Badge>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Rent:</span>
                            <span className="font-medium">
                              {bed.monthlyRent ? `₹${parseInt(bed.monthlyRent).toLocaleString()}` : '-'}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filteredBeds.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Bed className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No beds found</h3>
              <p className="text-muted-foreground">
                {searchTerm || selectedProperty !== 'all' || selectedRoom !== 'all' || statusFilter !== 'all'
                  ? 'No beds match your current filters.'
                  : 'No beds available. Create rooms to automatically generate beds.'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}