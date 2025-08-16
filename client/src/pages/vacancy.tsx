import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building, Bed, MapPin, IndianRupee, Users, Hash } from "lucide-react";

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

export default function VacancyPage() {
  const [selectedProperty, setSelectedProperty] = useState<string>("all");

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

  const getRoomTypeColor = (type: string) => {
    const colors = {
      'single': 'bg-blue-100 text-blue-800',
      'double': 'bg-green-100 text-green-800',
      'triple': 'bg-yellow-100 text-yellow-800',
      'quad': 'bg-purple-100 text-purple-800',
      'quintuple': 'bg-pink-100 text-pink-800'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Vacancy Management</h1>
            <p className="text-muted-foreground">Track available rooms and beds across all properties</p>
          </div>
          
          <Select value={selectedProperty} onValueChange={setSelectedProperty}>
            <SelectTrigger className="w-[250px]" data-testid="select-property-filter">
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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vacant Rooms</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-vacant-rooms">{vacantRooms.length}</div>
              <p className="text-xs text-muted-foreground">
                Rooms with available beds
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vacant Beds</CardTitle>
              <Bed className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-vacant-beds">{vacantBeds.length}</div>
              <p className="text-xs text-muted-foreground">
                Individual beds available
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Capacity</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-capacity">
                {vacantRooms.reduce((sum, room) => sum + Number(room.availableBeds), 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                Available bed capacity
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Rooms and Beds */}
        <Tabs defaultValue="rooms" className="w-full">
          <TabsList>
            <TabsTrigger value="rooms">Vacant Rooms</TabsTrigger>
            <TabsTrigger value="beds">Vacant Beds</TabsTrigger>
          </TabsList>

          <TabsContent value="rooms" className="space-y-4">
            {roomsLoading ? (
              <div className="text-center py-8">Loading vacant rooms...</div>
            ) : vacantRooms.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Building className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No vacant rooms</h3>
                  <p className="text-muted-foreground">All rooms are currently at full capacity.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vacantRooms.map((room) => (
                  <Card key={room.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">Room {room.roomNumber}</CardTitle>
                          <CardDescription className="flex items-center gap-2">
                            <MapPin className="h-3 w-3" />
                            {room.propertyName}
                          </CardDescription>
                        </div>
                        <Badge className={getRoomTypeColor(room.roomType)} variant="secondary">
                          {room.roomType}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Occupancy</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-green-600">
                            {room.availableBeds} available
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            of {room.totalBeds}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Monthly Rent</span>
                        <div className="flex items-center gap-1">
                          <IndianRupee className="h-3 w-3" />
                          <span className="font-semibold">₹{room.monthlyRent}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Security Deposit</span>
                        <div className="flex items-center gap-1">
                          <IndianRupee className="h-3 w-3" />
                          <span className="font-semibold">₹{room.securityDeposit}</span>
                        </div>
                      </div>

                      {room.amenities && room.amenities.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-sm text-muted-foreground">Amenities</span>
                          <div className="flex flex-wrap gap-1">
                            {room.amenities.map((amenity, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {amenity}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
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
                <CardContent className="text-center py-8">
                  <Bed className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No vacant beds</h3>
                  <p className="text-muted-foreground">All beds are currently occupied.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {vacantBeds.map((bed) => (
                  <Card key={bed.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-base">Bed {bed.bedNumber}</CardTitle>
                          <CardDescription className="text-xs">
                            Room {bed.roomNumber}
                          </CardDescription>
                        </div>
                        <Badge variant="outline" className="text-green-600">
                          Available
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {bed.propertyName}
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-muted-foreground">Monthly Rent</span>
                        <div className="flex items-center gap-1">
                          <IndianRupee className="h-3 w-3" />
                          <span className="text-sm font-semibold">₹{bed.monthlyRent}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-xs text-muted-foreground">Room Type</span>
                        <Badge className={getRoomTypeColor(bed.roomType)} variant="secondary">
                          {bed.roomType}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}