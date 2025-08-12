import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Zap, Plus, Edit3, IndianRupee, Snowflake } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ElectricityCharge {
  id: string;
  roomId: string;
  bookingId?: string;
  hasAC: boolean;
  acChargePerMonth: string;
  baseElectricityCharge: string;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
  room?: any;
  booking?: any;
}

interface ElectricityChargeForm {
  roomId: string;
  bookingId?: string;
  hasAC: boolean;
  acChargePerMonth: string;
  baseElectricityCharge: string;
}

export default function ElectricityPage() {
  const { toast } = useToast();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCharge, setEditingCharge] = useState<ElectricityCharge | null>(null);
  const [formData, setFormData] = useState<ElectricityChargeForm>({
    roomId: "",
    bookingId: "",
    hasAC: false,
    acChargePerMonth: "0",
    baseElectricityCharge: "0",
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['/api/rooms'],
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['/api/bookings'],
  });

  const { data: charges = [], isLoading } = useQuery<ElectricityCharge[]>({
    queryKey: ['/api/electricity-charges'],
  });

  const createChargeMutation = useMutation({
    mutationFn: async (data: ElectricityChargeForm) => {
      await apiRequest('POST', '/api/electricity-charges', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/electricity-charges'] });
      toast({
        title: "Charge Created",
        description: "Electricity charge has been created successfully.",
      });
      setIsAddModalOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Creation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateChargeMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<ElectricityChargeForm> }) => {
      await apiRequest('PUT', `/api/electricity-charges/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/electricity-charges'] });
      toast({
        title: "Charge Updated",
        description: "Electricity charge has been updated successfully.",
      });
      setEditingCharge(null);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      roomId: "",
      bookingId: "",
      hasAC: false,
      acChargePerMonth: "0",
      baseElectricityCharge: "0",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.roomId) {
      toast({
        title: "Missing Information",
        description: "Please select a room.",
        variant: "destructive",
      });
      return;
    }

    if (editingCharge) {
      updateChargeMutation.mutate({
        id: editingCharge.id,
        updates: formData
      });
    } else {
      createChargeMutation.mutate(formData);
    }
  };

  const startEditing = (charge: ElectricityCharge) => {
    setEditingCharge(charge);
    setFormData({
      roomId: charge.roomId,
      bookingId: charge.bookingId || "",
      hasAC: charge.hasAC,
      acChargePerMonth: charge.acChargePerMonth,
      baseElectricityCharge: charge.baseElectricityCharge,
    });
    setIsAddModalOpen(true);
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(parseFloat(amount));
  };

  const getRoomDetails = (roomId: string) => {
    const room = rooms.find((r: any) => r.id === roomId);
    return room ? `${room.roomNumber} (${room.roomType})` : roomId;
  };

  const getBookingDetails = (bookingId?: string) => {
    if (!bookingId) return "No specific booking";
    const booking = bookings.find((b: any) => b.id === bookingId);
    return booking ? booking.guestName : bookingId;
  };

  const getTotalMonthlyCharge = (charge: ElectricityCharge) => {
    const base = parseFloat(charge.baseElectricityCharge || '0');
    const ac = charge.hasAC ? parseFloat(charge.acChargePerMonth || '0') : 0;
    return base + ac;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="text-page-title">
            Electricity Charges
          </h1>
          <p className="text-slate-600 mt-2">
            Manage electricity charges for rooms and AC usage
          </p>
        </div>
        
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-charge">
              <Plus className="h-4 w-4 mr-2" />
              Add Electricity Charge
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCharge ? "Edit" : "Add"} Electricity Charge
              </DialogTitle>
              <DialogDescription>
                Configure electricity charges for a room including AC charges
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="room">Room</Label>
                <Select value={formData.roomId} onValueChange={(value) => setFormData({...formData, roomId: value})}>
                  <SelectTrigger data-testid="select-room">
                    <SelectValue placeholder="Select room" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map((room: any) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.roomNumber} - {room.roomType} (Property: {room.property?.name || 'N/A'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="booking">Guest/Booking (Optional)</Label>
                <Select value={formData.bookingId} onValueChange={(value) => setFormData({...formData, bookingId: value === "no-guest" ? "" : value})}>
                  <SelectTrigger data-testid="select-booking">
                    <SelectValue placeholder="Select guest or leave empty for general room charge" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no-guest">No specific guest</SelectItem>
                    {bookings.filter((booking: any) => booking.roomId === formData.roomId && booking.status === 'active')
                      .map((booking: any) => (
                        <SelectItem key={booking.id} value={booking.id}>
                          {booking.guestName} - {booking.guestPhone}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="baseCharge">Base Electricity Charge (₹/month)</Label>
                <Input
                  id="baseCharge"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.baseElectricityCharge}
                  onChange={(e) => setFormData({...formData, baseElectricityCharge: e.target.value})}
                  data-testid="input-base-charge"
                />
              </div>

              <div className="flex items-center space-x-3">
                <Switch
                  id="hasAC"
                  checked={formData.hasAC}
                  onCheckedChange={(checked) => setFormData({...formData, hasAC: checked})}
                  data-testid="switch-has-ac"
                />
                <Label htmlFor="hasAC" className="flex items-center gap-2">
                  <Snowflake className="h-4 w-4" />
                  Has Air Conditioner
                </Label>
              </div>

              {formData.hasAC && (
                <div>
                  <Label htmlFor="acCharge">AC Charge (₹/month)</Label>
                  <Input
                    id="acCharge"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.acChargePerMonth}
                    onChange={(e) => setFormData({...formData, acChargePerMonth: e.target.value})}
                    data-testid="input-ac-charge"
                  />
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t">
                <div className="text-sm text-slate-600">
                  Total Monthly Charge: <span className="font-semibold text-green-600">
                    {formatCurrency((parseFloat(formData.baseElectricityCharge || '0') + 
                      (formData.hasAC ? parseFloat(formData.acChargePerMonth || '0') : 0)).toString())}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingCharge(null);
                    resetForm();
                  }}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createChargeMutation.isPending || updateChargeMutation.isPending}
                  data-testid="button-save"
                >
                  {editingCharge ? "Update" : "Create"} Charge
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Charges List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Current Electricity Charges
          </CardTitle>
          <CardDescription>
            Active electricity charges configured for rooms and guests
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : charges.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Zap className="h-12 w-12 mx-auto mb-4 text-slate-400" />
              <p>No electricity charges configured</p>
              <p className="text-sm">Add charges to start managing electricity billing</p>
            </div>
          ) : (
            <div className="space-y-4">
              {charges.map((charge) => (
                <div key={charge.id} className="border rounded-lg p-4 hover:bg-slate-50">
                  <div className="flex justify-between items-start">
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg" data-testid={`text-room-${charge.id}`}>
                          Room: {getRoomDetails(charge.roomId)}
                        </h3>
                        <Badge variant="outline">
                          {charge.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {charge.hasAC && (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                            <Snowflake className="h-3 w-3 mr-1" />
                            AC
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-slate-600">
                        <p><span className="font-medium">Guest:</span> {getBookingDetails(charge.bookingId)}</p>
                        <p><span className="font-medium">Effective From:</span> {new Date(charge.effectiveFrom).toLocaleDateString('en-IN')}</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Base Charge:</span>
                          <span className="flex items-center gap-1 text-green-600">
                            <IndianRupee className="h-3 w-3" />
                            {formatCurrency(charge.baseElectricityCharge)}
                          </span>
                        </div>
                        
                        {charge.hasAC && (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">AC Charge:</span>
                            <span className="flex items-center gap-1 text-blue-600">
                              <IndianRupee className="h-3 w-3" />
                              {formatCurrency(charge.acChargePerMonth)}
                            </span>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Total/Month:</span>
                          <span className="flex items-center gap-1 font-semibold text-green-700">
                            <IndianRupee className="h-3 w-3" />
                            {formatCurrency(getTotalMonthlyCharge(charge).toString())}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => startEditing(charge)}
                      data-testid={`button-edit-${charge.id}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}