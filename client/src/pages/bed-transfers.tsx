import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CalendarDays, ArrowRightLeft, Bed, MapPin, Users, IndianRupee, History } from "lucide-react";
import { format } from "date-fns";

export default function BedTransfersPage() {
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [transferFormData, setTransferFormData] = useState({
    toBedId: '',
    transferDate: new Date().toISOString().split('T')[0],
    reason: ''
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch active bookings for bed transfer selection
  const { data: activeBookings = [], isLoading: isLoadingBookings } = useQuery<any[]>({
    queryKey: ['/api/bookings/active'],
  });

  // Fetch all bed transfers
  const { data: bedTransfers = [], isLoading: isLoadingTransfers } = useQuery<any[]>({
    queryKey: ['/api/bed-transfers'],
  });

  // Fetch available beds for selected booking
  const { data: availableBeds = [] } = useQuery<any[]>({
    queryKey: ['/api/bed-transfers/available-beds', selectedBooking?.bedId, selectedBooking?.propertyId],
    enabled: !!selectedBooking?.bedId && !!selectedBooking?.propertyId,
  });

  // Process bed transfer mutation
  const transferMutation = useMutation({
    mutationFn: (transferData: any) => apiRequest('/api/bed-transfers', 'POST', transferData),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Guest bed transfer completed successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/bed-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bookings/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/beds'] });
      setTransferDialogOpen(false);
      setSelectedBooking(null);
      setTransferFormData({
        toBedId: '',
        transferDate: new Date().toISOString().split('T')[0],
        reason: ''
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to process bed transfer",
        variant: "destructive",
      });
    },
  });

  const handleInitiateTransfer = (booking: any) => {
    setSelectedBooking(booking);
    setTransferDialogOpen(true);
  };

  const handleSubmitTransfer = () => {
    if (!selectedBooking || !transferFormData.toBedId) {
      toast({
        title: "Error",
        description: "Please select a destination bed",
        variant: "destructive",
      });
      return;
    }

    transferMutation.mutate({
      bookingId: selectedBooking.id,
      fromBedId: selectedBooking.bedId,
      toBedId: transferFormData.toBedId,
      transferDate: transferFormData.transferDate,
      reason: transferFormData.reason,
    });
  };

  const getRentAdjustmentBadgeVariant = (adjustment: string) => {
    const amount = parseFloat(adjustment);
    if (amount > 0) return "destructive"; // Rent increase
    if (amount < 0) return "secondary"; // Rent decrease
    return "default"; // No change
  };

  if (isLoadingBookings || isLoadingTransfers) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3">
          <ArrowRightLeft className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Bed Transfers</h1>
            <p className="text-muted-foreground">Loading guest bed transfer system...</p>
          </div>
        </div>
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ArrowRightLeft className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Bed Transfers</h1>
            <p className="text-muted-foreground">Manage guest bed movements and rent adjustments</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Bookings - Available for Transfer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Active Guests
            </CardTitle>
            <CardDescription>Select a guest to transfer to a different bed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeBookings.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>No active bookings found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeBookings.map((booking: any) => (
                  <div key={booking.id} className="p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h4 className="font-medium">{booking.guestName}</h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            Room {booking.roomNumber}, Bed {booking.bedNumber}
                          </span>
                          <span className="flex items-center gap-1">
                            <IndianRupee className="h-3 w-3" />
                            ₹{booking.monthlyRent}/month
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{booking.propertyName}</p>
                      </div>
                      <Button 
                        size="sm" 
                        onClick={() => handleInitiateTransfer(booking)}
                        data-testid={`button-transfer-${booking.id}`}
                      >
                        <ArrowRightLeft className="h-4 w-4 mr-1" />
                        Transfer
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Bed Transfers History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Transfer History
            </CardTitle>
            <CardDescription>Recent guest bed movements and adjustments</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {bedTransfers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>No bed transfers recorded yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bedTransfers.slice(0, 10).map((transfer: any) => (
                  <div key={transfer.id} className="p-4 border rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{transfer.guestName}</h4>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant={getRentAdjustmentBadgeVariant(transfer.rentAdjustment)}
                          className="text-xs"
                        >
                          {parseFloat(transfer.rentAdjustment) >= 0 ? '+' : ''}₹{transfer.rentAdjustment}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          <CalendarDays className="h-3 w-3 mr-1" />
                          {format(new Date(transfer.transferDate), 'MMM dd, yyyy')}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>Room {transfer.fromRoomNumber}, Bed {transfer.fromBedNumber}</span>
                      <ArrowRightLeft className="h-3 w-3" />
                      <span>Room {transfer.toRoomNumber}, Bed {transfer.toBedNumber}</span>
                    </div>
                    
                    {transfer.reason && (
                      <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                        {transfer.reason}
                      </p>
                    )}
                    
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div className="flex justify-between">
                        <span>Old Rent (Pro-rated):</span>
                        <span>₹{parseFloat(transfer.proRatedOldRent).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>New Rent (Pro-rated):</span>
                        <span>₹{parseFloat(transfer.proRatedNewRent).toFixed(2)}</span>
                      </div>
                      <Separator className="my-1" />
                      <div className="flex justify-between font-medium">
                        <span>Net Adjustment:</span>
                        <span className={parseFloat(transfer.rentAdjustment) >= 0 ? 'text-red-600' : 'text-green-600'}>
                          {parseFloat(transfer.rentAdjustment) >= 0 ? '+' : ''}₹{transfer.rentAdjustment}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bed Transfer Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5" />
              Transfer Guest to New Bed
            </DialogTitle>
            <DialogDescription>
              Move {selectedBooking?.guestName} from their current bed to a different one
            </DialogDescription>
          </DialogHeader>
          
          {selectedBooking && (
            <div className="space-y-4">
              <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                <h4 className="font-medium">Current Assignment</h4>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>Property: {selectedBooking.propertyName}</p>
                  <p>Room: {selectedBooking.roomNumber}, Bed: {selectedBooking.bedNumber}</p>
                  <p>Current Rent: ₹{selectedBooking.monthlyRent}/month</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="destination-bed">Select Destination Bed</Label>
                <Select 
                  value={transferFormData.toBedId} 
                  onValueChange={(value) => setTransferFormData(prev => ({ ...prev, toBedId: value }))}
                >
                  <SelectTrigger data-testid="select-destination-bed">
                    <SelectValue placeholder="Choose available bed..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableBeds.map((bed: any) => (
                      <SelectItem key={bed.bedId} value={bed.bedId}>
                        Room {bed.roomNumber}, Bed {bed.bedNumber} - ₹{bed.monthlyRent}/month
                        {bed.floor && ` (${bed.floor})`}
                        {bed.roomType && ` - ${bed.roomType}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transfer-date">Transfer Date</Label>
                <Input
                  id="transfer-date"
                  type="date"
                  value={transferFormData.transferDate}
                  onChange={(e) => setTransferFormData(prev => ({ ...prev, transferDate: e.target.value }))}
                  data-testid="input-transfer-date"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="transfer-reason">Reason for Transfer (Optional)</Label>
                <Textarea
                  id="transfer-reason"
                  placeholder="Enter reason for bed transfer..."
                  value={transferFormData.reason}
                  onChange={(e) => setTransferFormData(prev => ({ ...prev, reason: e.target.value }))}
                  rows={3}
                  data-testid="textarea-transfer-reason"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTransferDialogOpen(false)}
              data-testid="button-cancel-transfer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitTransfer}
              disabled={transferMutation.isPending || !transferFormData.toBedId}
              data-testid="button-confirm-transfer"
            >
              {transferMutation.isPending ? "Processing..." : "Confirm Transfer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}