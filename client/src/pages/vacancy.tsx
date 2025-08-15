import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Building, Bed, Edit, Plus, MapPin, IndianRupee, Users, Hash, ToggleLeft, ToggleRight, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertRoomSchema, insertBedSchema } from "@shared/schema";
import { z } from "zod";

interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
}

interface VacantRoom {
  id: string;
  propertyId: string;
  roomNumber: string;
  roomType: string;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  monthlyRent: string;
  securityDeposit: string;
  amenities: string[];
  isActive: boolean;
  propertyName: string;
  propertyAddress: string;
}

interface VacantBed {
  id: string;
  roomId: string;
  bedNumber: string;
  isOccupied: boolean;
  isActive: boolean;
  roomNumber: string;
  roomType: string;
  monthlyRent: string;
  securityDeposit: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
}

const roomEditSchema = insertRoomSchema.partial().extend({
  amenities: z.array(z.string()).optional()
});

const bedEditSchema = insertBedSchema.partial();

type RoomEditFormData = z.infer<typeof roomEditSchema>;
type BedEditFormData = z.infer<typeof bedEditSchema>;

export default function VacancyPage() {
  const [selectedProperty, setSelectedProperty] = useState<string>("all");
  const [editRoomId, setEditRoomId] = useState<string | null>(null);
  const [editBedId, setEditBedId] = useState<string | null>(null);
  const { toast } = useToast();

  // Fetch properties
  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ['/api/properties'],
  });

  // Fetch vacant rooms
  const { data: vacantRooms = [], isLoading: roomsLoading } = useQuery<VacantRoom[]>({
    queryKey: ['/api/rooms/vacant', selectedProperty !== "all" ? selectedProperty : undefined],
    queryFn: () => {
      const url = selectedProperty === "all" 
        ? '/api/rooms/vacant'
        : `/api/rooms/vacant?propertyId=${selectedProperty}`;
      return fetch(url).then(res => res.json());
    }
  });

  // Fetch vacant beds
  const { data: vacantBeds = [], isLoading: bedsLoading } = useQuery<VacantBed[]>({
    queryKey: ['/api/beds/vacant', selectedProperty !== "all" ? selectedProperty : undefined],
    queryFn: () => {
      const url = selectedProperty === "all" 
        ? '/api/beds/vacant'
        : `/api/beds/vacant?propertyId=${selectedProperty}`;
      return fetch(url).then(res => res.json());
    }
  });

  // Fetch room details for editing
  const { data: editingRoom } = useQuery({
    queryKey: ['/api/rooms', editRoomId],
    enabled: !!editRoomId,
  });

  // Fetch bed details for editing
  const { data: editingBed } = useQuery({
    queryKey: ['/api/beds', editBedId],
    enabled: !!editBedId,
  });

  // Room edit form
  const roomForm = useForm<RoomEditFormData>({
    resolver: zodResolver(roomEditSchema),
    defaultValues: {
      roomNumber: "",
      roomType: "single",
      totalBeds: 1,
      monthlyRent: "",
      securityDeposit: "",
      amenities: [],
      electricityIncluded: false,
      electricityRatePerUnit: "",
      isActive: true
    }
  });

  // Bed edit form
  const bedForm = useForm<BedEditFormData>({
    resolver: zodResolver(bedEditSchema),
    defaultValues: {
      bedNumber: "",
      isActive: true
    }
  });

  // Update room form when editing room changes
  useState(() => {
    if (editingRoom && typeof editingRoom === 'object') {
      roomForm.reset({
        roomNumber: (editingRoom as any).roomNumber,
        roomType: (editingRoom as any).roomType,
        totalBeds: (editingRoom as any).totalBeds,
        monthlyRent: (editingRoom as any).monthlyRent.toString(),
        securityDeposit: (editingRoom as any).securityDeposit.toString(),
        amenities: (editingRoom as any).amenities || [],
        electricityIncluded: (editingRoom as any).electricityIncluded,
        electricityRatePerUnit: (editingRoom as any).electricityRatePerUnit?.toString() || "",
        isActive: (editingRoom as any).isActive
      });
    }
  });

  // Update bed form when editing bed changes
  useState(() => {
    if (editingBed && typeof editingBed === 'object') {
      bedForm.reset({
        bedNumber: (editingBed as any).bedNumber,
        isActive: (editingBed as any).isActive
      });
    }
  });

  // Room update mutation
  const updateRoomMutation = useMutation({
    mutationFn: async (data: RoomEditFormData) => {
      return apiRequest(`/api/rooms/${editRoomId}`, 'PATCH', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms/vacant'] });
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      setEditRoomId(null);
      roomForm.reset();
      toast({
        title: "Room updated successfully",
        description: "The room details have been updated."
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update room",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Bed update mutation
  const updateBedMutation = useMutation({
    mutationFn: async (data: BedEditFormData) => {
      return apiRequest(`/api/beds/${editBedId}`, 'PATCH', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/beds/vacant'] });
      queryClient.invalidateQueries({ queryKey: ['/api/beds'] });
      setEditBedId(null);
      bedForm.reset();
      toast({
        title: "Bed updated successfully",
        description: "The bed details have been updated."
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update bed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Room toggle status mutation
  const toggleRoomStatusMutation = useMutation({
    mutationFn: async (roomId: string) => {
      return apiRequest(`/api/rooms/${roomId}/toggle-status`, 'PATCH');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rooms/vacant'] });
      queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
      toast({
        title: "Room status updated",
        description: "The room status has been toggled."
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update room status",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Bed toggle status mutation
  const toggleBedStatusMutation = useMutation({
    mutationFn: async (bedId: string) => {
      return apiRequest(`/api/beds/${bedId}/toggle-status`, 'PATCH');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/beds/vacant'] });
      queryClient.invalidateQueries({ queryKey: ['/api/beds'] });
      toast({
        title: "Bed status updated",
        description: "The bed status has been toggled."
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update bed status",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const handleEditRoom = (room: VacantRoom) => {
    setEditRoomId(room.id);
  };

  const handleEditBed = (bed: VacantBed) => {
    setEditBedId(bed.id);
  };

  const onRoomSubmit = (data: RoomEditFormData) => {
    updateRoomMutation.mutate(data);
  };

  const onBedSubmit = (data: BedEditFormData) => {
    updateBedMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Vacancy Management</h1>
          <p className="text-muted-foreground">Track and manage vacant rooms and beds</p>
        </div>
        
        <Select value={selectedProperty} onValueChange={setSelectedProperty}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Select property" />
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

      <Tabs defaultValue="rooms" className="space-y-4">
        <TabsList>
          <TabsTrigger value="rooms" className="flex items-center gap-2">
            <Building className="h-4 w-4" />
            Vacant Rooms ({vacantRooms.length})
          </TabsTrigger>
          <TabsTrigger value="beds" className="flex items-center gap-2">
            <Bed className="h-4 w-4" />
            Vacant Beds ({vacantBeds.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rooms" className="space-y-4">
          {roomsLoading ? (
            <div className="text-center py-8">Loading vacant rooms...</div>
          ) : vacantRooms.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Building className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Vacant Rooms</h3>
                <p className="text-muted-foreground">All rooms are currently fully occupied.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {vacantRooms.map((room) => (
                <Card key={room.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2" data-testid={`text-room-${room.id}`}>
                          <Hash className="h-4 w-4" />
                          {room.roomNumber}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {room.propertyName}
                        </CardDescription>
                      </div>
                      <Badge variant={room.isActive ? "default" : "secondary"}>
                        {room.roomType}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium">Beds Available</p>
                        <p className="text-2xl font-bold text-green-600">
                          {room.availableBeds}/{room.totalBeds}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium">Monthly Rent</p>
                        <p className="text-lg font-semibold flex items-center">
                          <IndianRupee className="h-4 w-4" />
                          {formatCurrency(room.monthlyRent)}
                        </p>
                      </div>
                    </div>
                    
                    {room.amenities && room.amenities.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {room.amenities.slice(0, 3).map((amenity, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {amenity}
                          </Badge>
                        ))}
                        {room.amenities.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{room.amenities.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                    
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditRoom(room)}
                        data-testid={`button-edit-room-${room.id}`}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={room.isActive ? "destructive" : "default"}
                        onClick={() => toggleRoomStatusMutation.mutate(room.id)}
                        data-testid={`button-toggle-room-${room.id}`}
                      >
                        {room.isActive ? (
                          <><ToggleLeft className="h-4 w-4 mr-1" />Deactivate</>
                        ) : (
                          <><ToggleRight className="h-4 w-4 mr-1" />Activate</>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="beds" className="space-y-4">
          {bedsLoading ? (
            <div className="text-center py-8">Loading vacant beds...</div>
          ) : vacantBeds.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Bed className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Vacant Beds</h3>
                <p className="text-muted-foreground">All beds are currently occupied.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {vacantBeds.map((bed) => (
                <Card key={bed.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2" data-testid={`text-bed-${bed.id}`}>
                          <Bed className="h-4 w-4" />
                          {bed.bedNumber}
                        </CardTitle>
                        <CardDescription>
                          Room {bed.roomNumber} - {bed.roomType}
                        </CardDescription>
                      </div>
                      <Badge variant={bed.isActive ? "default" : "secondary"}>
                        Available
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm font-medium flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {bed.propertyName}
                      </p>
                      <p className="text-lg font-semibold flex items-center">
                        <IndianRupee className="h-4 w-4" />
                        {formatCurrency(bed.monthlyRent)}/month
                      </p>
                    </div>
                    
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditBed(bed)}
                        data-testid={`button-edit-bed-${bed.id}`}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={bed.isActive ? "destructive" : "default"}
                        onClick={() => toggleBedStatusMutation.mutate(bed.id)}
                        data-testid={`button-toggle-bed-${bed.id}`}
                      >
                        {bed.isActive ? (
                          <><ToggleLeft className="h-4 w-4 mr-1" />Deactivate</>
                        ) : (
                          <><ToggleRight className="h-4 w-4 mr-1" />Activate</>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Room Edit Dialog */}
      <Dialog open={!!editRoomId} onOpenChange={() => setEditRoomId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Room</DialogTitle>
            <DialogDescription>
              Update room details and configuration.
            </DialogDescription>
          </DialogHeader>
          <Form {...roomForm}>
            <form onSubmit={roomForm.handleSubmit(onRoomSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={roomForm.control}
                  name="roomNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Room Number</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-edit-room-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={roomForm.control}
                  name="roomType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Room Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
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
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={roomForm.control}
                  name="totalBeds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Beds</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value))} data-testid="input-edit-total-beds" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={roomForm.control}
                  name="monthlyRent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Rent</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} data-testid="input-edit-monthly-rent" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={roomForm.control}
                  name="securityDeposit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Deposit</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} data-testid="input-edit-security-deposit" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={roomForm.control}
                name="amenities"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amenities (comma-separated)</FormLabel>
                    <FormControl>
                      <Textarea 
                        value={field.value?.join(', ') || ''}
                        onChange={(e) => field.onChange(e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                        placeholder="Air Conditioner, WiFi, Parking, CCTV"
                        data-testid="textarea-edit-amenities"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditRoomId(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateRoomMutation.isPending} data-testid="button-save-room">
                  {updateRoomMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Bed Edit Dialog */}
      <Dialog open={!!editBedId} onOpenChange={() => setEditBedId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Bed</DialogTitle>
            <DialogDescription>
              Update bed details.
            </DialogDescription>
          </DialogHeader>
          <Form {...bedForm}>
            <form onSubmit={bedForm.handleSubmit(onBedSubmit)} className="space-y-4">
              <FormField
                control={bedForm.control}
                name="bedNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bed Number</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-bed-number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditBedId(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateBedMutation.isPending} data-testid="button-save-bed">
                  {updateBedMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}