import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Bed, Users, DollarSign, Home, Zap, Edit, ToggleLeft, ToggleRight, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { Room, InsertRoom, Property } from '@shared/schema';

const formSchema = z.object({
  roomNumber: z.string().min(1, "Room number is required"),
  roomType: z.string().min(1, "Room type is required"),
  floor: z.string().min(1, "Floor is required"),
  totalBeds: z.number().min(1, "Must have at least 1 bed").max(5, "Maximum 5 beds allowed"),
  monthlyRent: z.number().min(0, "Rent must be positive"),
  dayRent: z.number().min(0, "Day rent must be positive").optional(),
  securityDeposit: z.number().min(0, "Security deposit must be positive"),
  propertyId: z.string().min(1, "Property is required"),
  amenities: z.array(z.string()).default([]),
  electricityBillingType: z.enum(['meter_reading', 'room_rate', 'included_in_rent', 'bimonthly_fixed']).default('meter_reading'),
  electricityRatePerUnit: z.number().min(0, "Rate must be positive").default(0),
  bimonthlyCharges: z.number().min(0, "Charges must be positive").default(0),
  // Keep legacy fields for backward compatibility
  electricityIncluded: z.boolean().default(false),
  ebIncludedInRent: z.boolean().default(false),
});

const bulkFormSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  floor: z.string().min(1, "Floor is required"),
  roomConfigurations: z.array(z.object({
    roomType: z.string().min(1, "Room type is required"),
    count: z.number().min(1, "Count must be at least 1").max(20, "Cannot create more than 20 rooms of same type at once"),
    monthlyRent: z.number().min(0, "Monthly rent must be non-negative"),
    dayRent: z.number().min(0, "Day rent must be non-negative").optional(),
    securityDeposit: z.number().min(0, "Security deposit must be non-negative"),
    electricityBillingType: z.enum(['meter_reading', 'room_rate', 'included_in_rent', 'bimonthly_fixed']).default('meter_reading'),
    electricityRatePerUnit: z.number().min(0, "Electricity rate must be non-negative").default(0),
    bimonthlyCharges: z.number().min(0, "Charges must be non-negative").default(0),
    electricityIncluded: z.boolean().default(false),
    ebIncludedInRent: z.boolean().default(false),
  })).min(1, "At least one room configuration is required"),
  amenities: z.array(z.string()).default([]),
});

const FLOOR_OPTIONS = [
  "Ground",
  "1st Floor",
  "2nd Floor", 
  "3rd Floor",
  "4th Floor",
  "5th Floor",
  "6th Floor"
];

const AVAILABLE_AMENITIES = [
  "Airconditioner",
  "Free Parking", 
  "Washing Machine",
  "CCTV"
];

type FormData = z.infer<typeof formSchema>;
type BulkFormData = z.infer<typeof bulkFormSchema>;

export default function RoomsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
  });

  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ['/api/properties'],
  });

  // Fetch room details for editing
  const { data: editingRoom } = useQuery({
    queryKey: ['/api/rooms', editingRoomId],
    enabled: !!editingRoomId,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      roomNumber: '',
      roomType: '',
      floor: 'Ground',
      totalBeds: 1,
      monthlyRent: 0,
      securityDeposit: 0,
      propertyId: '',
      amenities: [],
      electricityBillingType: 'meter_reading' as const,
      electricityRatePerUnit: 0,
      bimonthlyCharges: 0,
      electricityIncluded: false,
      ebIncludedInRent: false,
    },
  });

  // Edit form
  const editForm = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      roomNumber: '',
      roomType: '',
      floor: 'Ground',
      totalBeds: 1,
      monthlyRent: 0,
      securityDeposit: 0,
      propertyId: '',
      amenities: [],
      electricityBillingType: 'meter_reading' as const,
      electricityRatePerUnit: 0,
      bimonthlyCharges: 0,
      electricityIncluded: false,
      ebIncludedInRent: false,
    },
  });

  // Bulk form
  const bulkForm = useForm<BulkFormData>({
    resolver: zodResolver(bulkFormSchema),
    defaultValues: {
      propertyId: '',
      floor: 'Ground',
      roomConfigurations: [
        {
          roomType: '',
          count: 1,
          monthlyRent: 0,
          securityDeposit: 0,
          electricityBillingType: 'meter_reading' as const,
          electricityRatePerUnit: 0,
          bimonthlyCharges: 0,
          electricityIncluded: false,
          ebIncludedInRent: false,
        }
      ],
      amenities: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const roomData: InsertRoom = {
        ...data,
        monthlyRent: data.monthlyRent.toString(),
        securityDeposit: data.securityDeposit.toString(),
        electricityRatePerUnit: data.electricityRatePerUnit.toString(),
        bimonthlyCharges: data.bimonthlyCharges.toString(),
        occupiedBeds: 0,
        isActive: true,
      };
      await apiRequest('POST', '/api/rooms', roomData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Room created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create room",
        variant: "destructive",
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (roomId: string) => {
      await apiRequest('PATCH', `/api/rooms/${roomId}/toggle-status`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      toast({
        title: "Success",
        description: "Room status updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update room status",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const roomData: Partial<InsertRoom> = {
        ...data,
        monthlyRent: data.monthlyRent.toString(),
        securityDeposit: data.securityDeposit.toString(),
        electricityRatePerUnit: data.electricityRatePerUnit.toString(),
        bimonthlyCharges: data.bimonthlyCharges.toString(),
      };
      await apiRequest('PATCH', `/api/rooms/${editingRoomId}`, roomData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      setEditDialogOpen(false);
      setEditingRoomId(null);
      editForm.reset();
      toast({
        title: "Success",
        description: "Room updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update room",
        variant: "destructive",
      });
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: async (data: BulkFormData) => {
      const totalRooms = data.roomConfigurations.reduce((sum, config) => sum + config.count, 0);
      console.log('Submitting bulk creation:', { propertyId: data.propertyId, totalConfigurations: data.roomConfigurations.length, totalRooms });
      const response = await apiRequest('POST', '/api/rooms/bulk', data);
      return response;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      setIsBulkDialogOpen(false);
      bulkForm.reset({
        propertyId: '',
        roomConfigurations: [
          {
            roomType: '',
            count: 1,
            monthlyRent: 0,
            securityDeposit: 0,
            electricityBillingType: 'meter_reading' as const,
            electricityRatePerUnit: 0,
            bimonthlyCharges: 0,
            electricityIncluded: false,
            ebIncludedInRent: false,
          }
        ],
        amenities: [],
      });
      toast({
        title: "Success",
        description: `${data.message}`,
      });
    },
    onError: (error: any) => {
      console.error('Error creating bulk rooms:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create rooms",
        variant: "destructive",
      });
    },
  });

  // Update edit form when editing room changes
  useEffect(() => {
    if (editingRoom && typeof editingRoom === 'object') {
      editForm.reset({
        roomNumber: (editingRoom as any).roomNumber,
        roomType: (editingRoom as any).roomType,
        floor: (editingRoom as any).floor || 'Ground',
        totalBeds: (editingRoom as any).totalBeds,
        monthlyRent: parseFloat((editingRoom as any).monthlyRent) || 0,
        securityDeposit: parseFloat((editingRoom as any).securityDeposit) || 0,
        propertyId: (editingRoom as any).propertyId,
        amenities: (editingRoom as any).amenities || [],
        electricityBillingType: (editingRoom as any).electricityBillingType || 'meter_reading',
        electricityRatePerUnit: parseFloat((editingRoom as any).electricityRatePerUnit) || 0,
        bimonthlyCharges: parseFloat((editingRoom as any).bimonthlyCharges) || 0,
        electricityIncluded: (editingRoom as any).electricityIncluded || false,
        ebIncludedInRent: (editingRoom as any).ebIncludedInRent || false,
      });
    }
  }, [editingRoom, editForm]);

  const handleEditRoom = (roomId: string) => {
    setEditingRoomId(roomId);
    setEditDialogOpen(true);
  };

  const handleEditSubmit = (data: FormData) => {
    updateMutation.mutate(data);
  };

  const handleBulkSubmit = (data: BulkFormData) => {
    bulkCreateMutation.mutate(data);
  };

  const initializeAllBedsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/beds/initialize-all', {});
      return response;
    },
    onSuccess: (data: any) => {
      const totalBedsCreated = data.results?.reduce((sum: number, result: any) => sum + result.bedsCreated, 0) || 0;
      toast({
        title: "Success",
        description: `Bed initialization completed. Created ${totalBedsCreated} new beds.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to initialize beds",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    createMutation.mutate(data);
  };

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = room.roomNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProperty = selectedProperty === 'all' || room.propertyId === selectedProperty;
    return matchesSearch && matchesProperty;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredRooms.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedRooms = filteredRooms.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedProperty]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (items: string) => {
    setItemsPerPage(parseInt(items));
    setCurrentPage(1);
  };

  const getRoomTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      single: 'Single',
      double: 'Double', 
      triple: 'Triple',
      quad: 'Quad',
      quintuple: 'Quintuple'
    };
    return labels[type] || type;
  };

  const getOccupancyColor = (occupied: number, total: number) => {
    const rate = occupied / total;
    if (rate === 0) return 'bg-green-500';
    if (rate < 0.5) return 'bg-yellow-500';
    if (rate < 1) return 'bg-orange-500';
    return 'bg-red-500';
  };

  if (roomsLoading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Loading...</CardTitle>
                <div className="h-4 w-4 bg-gray-200 rounded" />
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded mb-2" />
                <div className="h-4 bg-gray-200 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const totalRooms = rooms.length;
  const activeRooms = rooms.filter(room => room.isActive).length;
  const totalBeds = rooms.reduce((sum, room) => sum + room.totalBeds, 0);
  const occupiedBeds = rooms.reduce((sum, room) => sum + room.occupiedBeds, 0);
  const availableBeds = totalBeds - occupiedBeds;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  return (
    <div className="p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Rooms</CardTitle>
            <Home className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-rooms">{totalRooms}</div>
            <p className="text-xs text-muted-foreground">
              {activeRooms} active rooms
            </p>
          </CardContent>
        </Card>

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
            <CardTitle className="text-sm font-medium">Available Beds</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-available-beds">{availableBeds}</div>
            <p className="text-xs text-muted-foreground">
              {occupiedBeds} occupied
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Occupancy Rate</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-occupancy-rate">{occupancyRate}%</div>
            <p className="text-xs text-muted-foreground">
              Current occupancy
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Header with Search and Add Button */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 flex gap-4">
          <Input
            placeholder="Search rooms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
            data-testid="input-search-rooms"
          />
          <Select value={selectedProperty} onValueChange={setSelectedProperty}>
            <SelectTrigger className="w-[200px]" data-testid="select-property-filter">
              <SelectValue placeholder="Filter by property" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Properties</SelectItem>
              {properties.map((property) => (
                <SelectItem key={property.id} value={property.id}>
                  {property.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-3">
          <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-room">
            <Plus className="h-4 w-4 mr-2" />
            Add Room
          </Button>
          <Button onClick={() => setIsBulkDialogOpen(true)} variant="outline" data-testid="button-bulk-create-rooms">
            <Plus className="h-4 w-4 mr-2" />
            Bulk Create Rooms
          </Button>
          <Button
            onClick={() => initializeAllBedsMutation.mutate()}
            disabled={initializeAllBedsMutation.isPending}
            variant="outline"
            data-testid="button-initialize-beds"
          >
            <Bed className="w-4 h-4 mr-2" />
            {initializeAllBedsMutation.isPending ? 'Initializing...' : 'Initialize Beds'}
          </Button>
        </div>
      </div>

      {/* Add Room Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Room</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Basic Information Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2">Basic Information</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="propertyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Property</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-property">
                              <SelectValue placeholder="Select a property" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {properties.map((property) => (
                              <SelectItem key={property.id} value={property.id}>
                                {property.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="roomNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Room Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., 101, A-12" data-testid="input-room-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="roomType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Room Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-room-type">
                              <SelectValue placeholder="Select room type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="single">Single (1 Bed)</SelectItem>
                            <SelectItem value="double">Double (2 Beds)</SelectItem>
                            <SelectItem value="triple">Triple (3 Beds)</SelectItem>
                            <SelectItem value="quad">Quad (4 Beds)</SelectItem>
                            <SelectItem value="quintuple">Quintuple (5 Beds)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="floor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Floor</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-floor">
                              <SelectValue placeholder="Select floor" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {FLOOR_OPTIONS.map((floor) => (
                              <SelectItem key={floor} value={floor}>
                                {floor}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="totalBeds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Beds</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="1"
                            max="5"
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                            data-testid="input-total-beds"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Pricing Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2">Pricing Information</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="monthlyRent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Monthly Rent (₹)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            step="100"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-monthly-rent"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dayRent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Day Rent (₹)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            step="10"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-day-rent"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="securityDeposit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Security Deposit (₹)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            step="100"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-security-deposit"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Amenities Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2">Room Amenities</h4>
                
                <FormField
                  control={form.control}
                  name="amenities"
                  render={({ field }) => (
                    <FormItem>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {AVAILABLE_AMENITIES.map((amenity) => (
                          <div key={amenity} className="flex items-center space-x-2">
                            <Checkbox
                              id={amenity}
                              checked={field.value?.includes(amenity)}
                              onCheckedChange={(checked) => {
                                const currentAmenities = field.value || [];
                                if (checked) {
                                  field.onChange([...currentAmenities, amenity]);
                                } else {
                                  field.onChange(currentAmenities.filter((a) => a !== amenity));
                                }
                              }}
                              data-testid={`checkbox-amenity-${amenity.toLowerCase().replace(' ', '-')}`}
                            />
                            <label
                              htmlFor={amenity}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {amenity}
                            </label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Electricity Configuration */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-orange-600" />
                  Electricity Configuration
                </h4>
                
                <div className="border rounded-lg p-4 space-y-4">
                  <FormField
                    control={form.control}
                    name="electricityBillingType"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Choose electricity billing method</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col space-y-2"
                            data-testid="radio-electricity-billing"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="meter_reading" id="meter_reading" />
                              <label htmlFor="meter_reading" className="text-sm font-medium cursor-pointer">
                                Use meter reading rate
                              </label>
                            </div>
                            <p className="text-xs text-gray-600 ml-6">Standard billing based on actual consumption from meter readings</p>
                            
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="room_rate" id="room_rate" />
                              <label htmlFor="room_rate" className="text-sm font-medium cursor-pointer">
                                Use room-specific rate
                              </label>
                            </div>
                            <p className="text-xs text-gray-600 ml-6">Override meter reading rate with custom room rate</p>
                            
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="included_in_rent" id="included_in_rent" />
                              <label htmlFor="included_in_rent" className="text-sm font-medium cursor-pointer">
                                EB included in rent
                              </label>
                            </div>
                            <p className="text-xs text-gray-600 ml-6">No separate electricity billing - included in monthly rent</p>
                            
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="bimonthly_fixed" id="bimonthly_fixed" />
                              <label htmlFor="bimonthly_fixed" className="text-sm font-medium cursor-pointer">
                                Fixed bimonthly charges
                              </label>
                            </div>
                            <p className="text-xs text-gray-600 ml-6">Calculate EB based on fixed bimonthly amount</p>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Room Rate Input */}
                  {form.watch('electricityBillingType') === 'room_rate' && (
                    <FormField
                      control={form.control}
                      name="electricityRatePerUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Electricity Rate per Unit (₹/kWh)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="0"
                              step="0.5"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-electricity-rate"
                              placeholder="e.g., 8.5"
                            />
                          </FormControl>
                          <p className="text-xs text-gray-600">
                            Custom rate to override meter reading rate for this room's billing
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Bimonthly Charges Input */}
                  {form.watch('electricityBillingType') === 'bimonthly_fixed' && (
                    <FormField
                      control={form.control}
                      name="bimonthlyCharges"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fixed Bimonthly EB Charges (₹)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="0"
                              step="0.01"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-bimonthly-charges"
                              placeholder="e.g., 1200"
                            />
                          </FormControl>
                          <p className="text-xs text-gray-600">
                            Fixed amount charged every two months for electricity
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="button-cancel-room"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending}
                    data-testid="button-submit-room"
                  >
                    {createMutation.isPending ? 'Creating...' : 'Create Room'}
                  </Button>
                </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Bulk Create Rooms Dialog */}
      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bulk Create Rooms</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Create multiple rooms at once with auto-generated room numbers and beds
            </p>
          </DialogHeader>
          <Form {...bulkForm}>
            <form onSubmit={bulkForm.handleSubmit(handleBulkSubmit)} className="space-y-6">
              
              {/* Basic Setup Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2">Basic Setup</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={bulkForm.control}
                    name="propertyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Property</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-bulk-property">
                              <SelectValue placeholder="Select a property" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {properties.map((property) => (
                              <SelectItem key={property.id} value={property.id}>
                                {property.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-600">
                          Room numbers will be auto-generated (e.g., ABCR1, ABCR2, etc.)
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bulkForm.control}
                    name="floor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Floor</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-bulk-floor">
                          <SelectValue placeholder="Select floor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {FLOOR_OPTIONS.map((floor) => (
                          <SelectItem key={floor} value={floor}>
                            {floor}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-600">
                      All rooms will be created on this floor
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
                </div>
              </div>

              {/* Shared Amenities Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2">Shared Amenities</h4>
                
                <FormField
                  control={bulkForm.control}
                  name="amenities"
                  render={({ field }) => (
                    <FormItem>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {AVAILABLE_AMENITIES.map((amenity) => (
                          <div key={amenity} className="flex items-center space-x-2">
                            <Checkbox
                              id={`bulk-${amenity}`}
                              checked={field.value?.includes(amenity)}
                              onCheckedChange={(checked) => {
                                const currentAmenities = field.value || [];
                                if (checked) {
                                  field.onChange([...currentAmenities, amenity]);
                                } else {
                                  field.onChange(currentAmenities.filter((a) => a !== amenity));
                                }
                              }}
                              data-testid={`checkbox-bulk-amenity-${amenity.toLowerCase().replace(' ', '-')}`}
                            />
                            <label
                              htmlFor={`bulk-${amenity}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {amenity}
                            </label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Room Configurations */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-2 flex items-center justify-between">
                  Room Configurations
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const current = bulkForm.getValues('roomConfigurations');
                      bulkForm.setValue('roomConfigurations', [
                        ...current,
                        {
                          roomType: '',
                          count: 1,
                          monthlyRent: 0,
                          dayRent: 0,
                          securityDeposit: 0,
                          electricityBillingType: 'meter_reading' as const,
                          electricityRatePerUnit: 0,
                          bimonthlyCharges: 0,
                          electricityIncluded: false,
                          ebIncludedInRent: false,
                        }
                      ]);
                    }}
                    data-testid="button-add-room-config"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Room Type
                  </Button>
                </h4>

                {bulkForm.watch('roomConfigurations')?.map((_, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Configuration {index + 1}</h4>
                      {bulkForm.watch('roomConfigurations').length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const current = bulkForm.getValues('roomConfigurations');
                            current.splice(index, 1);
                            bulkForm.setValue('roomConfigurations', current);
                          }}
                          data-testid={`button-remove-config-${index}`}
                        >
                          Remove
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={bulkForm.control}
                        name={`roomConfigurations.${index}.roomType`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Room Type</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid={`select-room-type-${index}`}>
                                  <SelectValue placeholder="Select room type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="single">Single (1 bed)</SelectItem>
                                <SelectItem value="double">Double (2 beds)</SelectItem>
                                <SelectItem value="triple">Triple (3 beds)</SelectItem>
                                <SelectItem value="quad">Quad (4 beds)</SelectItem>
                                <SelectItem value="quintuple">Quintuple (5 beds)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={bulkForm.control}
                        name={`roomConfigurations.${index}.count`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Number of Rooms</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                max="20"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                data-testid={`input-room-count-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={bulkForm.control}
                        name={`roomConfigurations.${index}.monthlyRent`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Monthly Rent (₹)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                data-testid={`input-monthly-rent-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={bulkForm.control}
                        name={`roomConfigurations.${index}.dayRent`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Day Rent (₹)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                data-testid={`input-day-rent-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={bulkForm.control}
                        name={`roomConfigurations.${index}.securityDeposit`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Security Deposit (₹)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                data-testid={`input-security-deposit-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="border rounded-lg p-3 space-y-3">
                      <div className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-orange-600" />
                        <h5 className="font-medium text-sm">Electricity Configuration</h5>
                      </div>
                      
                      <FormField
                        control={bulkForm.control}
                        name={`roomConfigurations.${index}.electricityBillingType`}
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel>Choose electricity billing method</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                value={field.value}
                                className="flex flex-col space-y-2"
                                data-testid={`radio-bulk-electricity-billing-${index}`}
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="meter_reading" id={`bulk_meter_reading_${index}`} />
                                  <label htmlFor={`bulk_meter_reading_${index}`} className="text-sm font-medium cursor-pointer">
                                    Use meter reading rate
                                  </label>
                                </div>
                                <p className="text-xs text-gray-600 ml-6">Standard billing based on actual consumption from meter readings</p>
                                
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="room_rate" id={`bulk_room_rate_${index}`} />
                                  <label htmlFor={`bulk_room_rate_${index}`} className="text-sm font-medium cursor-pointer">
                                    Use room-specific rate
                                  </label>
                                </div>
                                <p className="text-xs text-gray-600 ml-6">Override meter reading rate with custom room rate</p>
                                
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="included_in_rent" id={`bulk_included_in_rent_${index}`} />
                                  <label htmlFor={`bulk_included_in_rent_${index}`} className="text-sm font-medium cursor-pointer">
                                    EB included in rent
                                  </label>
                                </div>
                                <p className="text-xs text-gray-600 ml-6">No separate electricity billing - included in monthly rent</p>
                                
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="bimonthly_fixed" id={`bulk_bimonthly_fixed_${index}`} />
                                  <label htmlFor={`bulk_bimonthly_fixed_${index}`} className="text-sm font-medium cursor-pointer">
                                    Fixed bimonthly charges
                                  </label>
                                </div>
                                <p className="text-xs text-gray-600 ml-6">Calculate EB based on fixed bimonthly amount</p>
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Room Rate Input */}
                      {bulkForm.watch(`roomConfigurations.${index}.electricityBillingType`) === 'room_rate' && (
                        <FormField
                          control={bulkForm.control}
                          name={`roomConfigurations.${index}.electricityRatePerUnit`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Electricity Rate per Unit (₹/kWh)</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  data-testid={`input-bulk-electricity-rate-${index}`}
                                  placeholder="e.g., 8.5"
                                />
                              </FormControl>
                              <p className="text-xs text-gray-600">
                                Custom rate to override meter reading rate for this room's billing
                              </p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {/* Bimonthly Charges Input */}
                      {bulkForm.watch(`roomConfigurations.${index}.electricityBillingType`) === 'bimonthly_fixed' && (
                        <FormField
                          control={bulkForm.control}
                          name={`roomConfigurations.${index}.bimonthlyCharges`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Fixed Bimonthly EB Charges (₹)</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  data-testid={`input-bulk-bimonthly-charges-${index}`}
                                  placeholder="e.g., 1200"
                                />
                              </FormControl>
                              <p className="text-xs text-gray-600">
                                Fixed amount charged every two months for electricity
                              </p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsBulkDialogOpen(false)}
                  data-testid="button-cancel-bulk-rooms"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={bulkCreateMutation.isPending}
                  data-testid="button-submit-bulk-rooms"
                >
                  {bulkCreateMutation.isPending ? 'Creating...' : 'Create Rooms'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Rooms Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Rooms ({filteredRooms.length})</CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Show:</span>
            <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
              <SelectTrigger className="w-20" data-testid="select-rooms-items-per-page">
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
                <TableHead>Room Number</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Floor</TableHead>
                <TableHead>Occupancy</TableHead>
                <TableHead>Amenities</TableHead>
                <TableHead>Monthly Rent</TableHead>
                <TableHead>Electricity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedRooms.map((room) => {
                const property = properties.find(p => p.id === room.propertyId);
                return (
                  <TableRow key={room.id} data-testid={`row-room-${room.id}`}>
                    <TableCell className="font-medium">{room.roomNumber}</TableCell>
                    <TableCell>{property?.name || 'Unknown Property'}</TableCell>
                    <TableCell>{getRoomTypeLabel(room.roomType)}</TableCell>
                    <TableCell>{room.floor || 'Ground'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${getOccupancyColor(room.occupiedBeds, room.totalBeds)}`} />
                        <span data-testid={`text-occupancy-${room.id}`}>
                          {room.occupiedBeds}/{room.totalBeds}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {room.amenities && room.amenities.length > 0 ? (
                          room.amenities.map((amenity: string) => (
                            <Badge key={amenity} variant="outline" className="text-xs">
                              {amenity}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-slate-400 text-sm">No amenities</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>₹{room.monthlyRent}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {room.electricityIncluded ? (
                          <Badge variant="secondary" className="text-xs">
                            Custom ₹{room.electricityRatePerUnit}/kWh
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">Meter rate</span>
                        )}
                        {(room as any).ebIncludedInRent && (
                          <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                            EB Included
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {room.isActive ? (
                        <Badge variant="default" className="bg-green-500">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditRoom(room.id)}
                          data-testid={`button-edit-room-${room.id}`}
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleStatusMutation.mutate(room.id)}
                          disabled={toggleStatusMutation.isPending}
                          data-testid={`button-toggle-room-${room.id}`}
                        >
                          {room.isActive ? (
                            <ToggleLeft className="h-3 w-3 mr-1" />
                          ) : (
                            <ToggleRight className="h-3 w-3 mr-1" />
                          )}
                          {room.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {paginatedRooms.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8">
                    <div className="text-muted-foreground">
                      {searchTerm || selectedProperty !== 'all'
                        ? 'No rooms found matching your filters.'
                        : 'No rooms found. Create your first room to get started.'}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Pagination Controls */}
          {filteredRooms.length > 0 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredRooms.length)} of {filteredRooms.length} rooms
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  data-testid="button-rooms-prev-page"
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
                            data-testid={`button-rooms-page-${page}`}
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
                  data-testid="button-rooms-next-page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Room Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Room</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={editForm.control}
                  name="roomNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Room Number</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., R1, R2" {...field} data-testid="input-edit-room-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="roomType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Room Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-room-type">
                            <SelectValue placeholder="Select room type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="single">Single</SelectItem>
                          <SelectItem value="double">Double</SelectItem>
                          <SelectItem value="triple">Triple</SelectItem>
                          <SelectItem value="quad">Quad</SelectItem>
                          <SelectItem value="quintuple">Quintuple</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="floor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Floor</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-floor">
                            <SelectValue placeholder="Select floor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {FLOOR_OPTIONS.map((floor) => (
                            <SelectItem key={floor} value={floor}>
                              {floor}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={editForm.control}
                  name="totalBeds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Beds</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          max="5"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                          data-testid="input-edit-total-beds"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="monthlyRent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Rent (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-edit-monthly-rent"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="dayRent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Day Rent (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-edit-day-rent"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="securityDeposit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Deposit (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-edit-security-deposit"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={editForm.control}
                name="propertyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Property</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-property">
                          <SelectValue placeholder="Select a property" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {properties.map((property) => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="amenities"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amenities</FormLabel>
                    <div className="grid grid-cols-2 gap-2">
                      {AVAILABLE_AMENITIES.map((amenity) => {
                        const isChecked = field.value?.includes(amenity) || false;
                        return (
                          <div key={amenity} className="flex items-center space-x-2">
                            <Checkbox
                              id={`edit-${amenity}`}
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                const currentAmenities = field.value || [];
                                if (checked) {
                                  field.onChange([...currentAmenities, amenity]);
                                } else {
                                  field.onChange(currentAmenities.filter((a) => a !== amenity));
                                }
                              }}
                              data-testid={`checkbox-edit-amenity-${amenity.toLowerCase().replace(' ', '-')}`}
                            />
                            <label
                              htmlFor={`edit-${amenity}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {amenity}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Electricity Configuration */}
              <div className="border rounded-lg p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-orange-600" />
                  <h3 className="font-medium text-sm">Electricity Configuration</h3>
                </div>
                
                <FormField
                  control={editForm.control}
                  name="electricityBillingType"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel>Choose electricity billing method</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="flex flex-col space-y-2"
                          data-testid="radio-edit-electricity-billing"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="meter_reading" id="edit_meter_reading" />
                            <label htmlFor="edit_meter_reading" className="text-sm font-medium cursor-pointer">
                              Use meter reading rate
                            </label>
                          </div>
                          <p className="text-xs text-gray-600 ml-6">Standard billing based on actual consumption from meter readings</p>
                          
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="room_rate" id="edit_room_rate" />
                            <label htmlFor="edit_room_rate" className="text-sm font-medium cursor-pointer">
                              Use room-specific rate
                            </label>
                          </div>
                          <p className="text-xs text-gray-600 ml-6">Override meter reading rate with custom room rate</p>
                          
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="included_in_rent" id="edit_included_in_rent" />
                            <label htmlFor="edit_included_in_rent" className="text-sm font-medium cursor-pointer">
                              EB included in rent
                            </label>
                          </div>
                          <p className="text-xs text-gray-600 ml-6">No separate electricity billing - included in monthly rent</p>
                          
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="bimonthly_fixed" id="edit_bimonthly_fixed" />
                            <label htmlFor="edit_bimonthly_fixed" className="text-sm font-medium cursor-pointer">
                              Fixed bimonthly charges
                            </label>
                          </div>
                          <p className="text-xs text-gray-600 ml-6">Calculate EB based on fixed bimonthly amount</p>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Room Rate Input */}
                {editForm.watch('electricityBillingType') === 'room_rate' && (
                  <FormField
                    control={editForm.control}
                    name="electricityRatePerUnit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Electricity Rate per Unit (₹/kWh)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            step="0.5"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-edit-electricity-rate"
                            placeholder="e.g., 8.5"
                          />
                        </FormControl>
                        <p className="text-xs text-gray-600">
                          Custom rate to override meter reading rate for this room's billing
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {/* Bimonthly Charges Input */}
                {editForm.watch('electricityBillingType') === 'bimonthly_fixed' && (
                  <FormField
                    control={editForm.control}
                    name="bimonthlyCharges"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fixed Bimonthly EB Charges (₹)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            step="0.01"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            data-testid="input-edit-bimonthly-charges"
                            placeholder="e.g., 1200"
                          />
                        </FormControl>
                        <p className="text-xs text-gray-600">
                          Fixed amount charged every two months for electricity
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditDialogOpen(false);
                    setEditingRoomId(null);
                  }}
                  data-testid="button-cancel-edit-room"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  data-testid="button-submit-edit-room"
                >
                  {updateMutation.isPending ? 'Updating...' : 'Update Room'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}