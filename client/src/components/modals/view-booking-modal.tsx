import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  User, 
  Phone, 
  Mail, 
  Calendar, 
  MapPin, 
  Bed, 
  CreditCard, 
  DollarSign,
  Copy,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface ViewBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: any;
}

export function ViewBookingModal({ open, onOpenChange, booking }: ViewBookingModalProps) {
  const { toast } = useToast();

  if (!booking) return null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: `${label} copied successfully`,
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'checkout_notice': return 'secondary';
      case 'checked_out': return 'outline';
      default: return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle2 className="w-3 h-3" />;
      case 'checkout_notice': return <AlertCircle className="w-3 h-3" />;
      case 'checked_out': return <CheckCircle2 className="w-3 h-3" />;
      default: return <AlertCircle className="w-3 h-3" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <User className="h-5 w-5" />
            Booking Details - {booking.guestName}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Guest Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="h-5 w-5" />
                Guest Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{booking.guestName}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(booking.guestName, "Guest name")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Phone Number</p>
                    <p className="font-medium">{booking.guestPhone}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(booking.guestPhone, "Phone number")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>

              {booking.guestEmail && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium">{booking.guestEmail}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(booking.guestEmail, "Email")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}

              {booking.guestDOB && (
                <>
                  <Separator />
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Date of Birth</p>
                      <p className="font-medium">{format(new Date(booking.guestDOB), 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                </>
              )}

              {booking.guestProfession && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Profession</p>
                    <p className="font-medium">{booking.guestProfession}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Property & Room Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Property & Room Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Property</p>
                <p className="font-medium">{booking.propertyName}</p>
                <p className="text-sm text-gray-500">{booking.propertyAddress}</p>
              </div>

              <Separator />

              <div className="flex items-center gap-3">
                <Bed className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Room & Bed</p>
                  <p className="font-medium">
                    Room {booking.roomNumber} - Bed {booking.bedNumber}
                  </p>
                  <p className="text-sm text-gray-500 capitalize">{booking.roomType} occupancy</p>
                </div>
              </div>

              <Separator />

              <div>
                <p className="text-sm text-muted-foreground">Booking Status</p>
                <Badge 
                  variant={getStatusBadgeVariant(booking.status)}
                  className="flex items-center gap-1 w-fit mt-1"
                >
                  {getStatusIcon(booking.status)}
                  {booking.status.replace('_', ' ')}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Booking Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Booking Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Check-in Date</p>
                <p className="font-medium">{format(new Date(booking.checkInDate), 'dd MMM yyyy')}</p>
              </div>

              {booking.checkOutDate && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Check-out Date</p>
                    <p className="font-medium">{format(new Date(booking.checkOutDate), 'dd MMM yyyy')}</p>
                  </div>
                </>
              )}

              {booking.noticeDate && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Notice Given Date</p>
                    <p className="font-medium">{format(new Date(booking.noticeDate), 'dd MMM yyyy')}</p>
                  </div>
                </>
              )}

              <Separator />

              <div>
                <p className="text-sm text-muted-foreground">Created On</p>
                <p className="font-medium">{format(new Date(booking.createdAt), 'dd MMM yyyy HH:mm')}</p>
              </div>
            </CardContent>
          </Card>

          {/* Financial Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Financial Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Monthly Rent</p>
                  <p className="font-medium text-lg">₹{parseFloat(booking.monthlyRent).toLocaleString()}</p>
                </div>
              </div>

              {booking.dayRent && parseFloat(booking.dayRent) > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Day Rent</p>
                    <p className="font-medium">₹{parseFloat(booking.dayRent).toLocaleString()}</p>
                    {booking.isDayRentBooking && (
                      <Badge variant="secondary" className="mt-1">Day Rent Booking</Badge>
                    )}
                  </div>
                </>
              )}

              <Separator />

              <div>
                <p className="text-sm text-muted-foreground">Security Deposit</p>
                <p className="font-medium">₹{parseFloat(booking.securityDeposit).toLocaleString()}</p>
              </div>

              {booking.advanceAmount && parseFloat(booking.advanceAmount) > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground">Advance Amount</p>
                    <p className="font-medium">₹{parseFloat(booking.advanceAmount).toLocaleString()}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Contact Information (if available) */}
        {(booking.emergencyContactName || booking.alternateContactName) && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Phone className="h-5 w-5" />
                Emergency & Alternate Contacts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {booking.emergencyContactName && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Emergency Contact Name</p>
                    <p className="font-medium">{booking.emergencyContactName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Emergency Contact Phone</p>
                    <p className="font-medium">{booking.emergencyContactPhone}</p>
                  </div>
                </div>
              )}

              {booking.alternateContactName && (
                <>
                  {booking.emergencyContactName && <Separator />}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Alternate Contact Name</p>
                      <p className="font-medium">{booking.alternateContactName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Alternate Contact Phone</p>
                      <p className="font-medium">{booking.alternateContactPhone}</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Additional Information */}
        {(booking.guestAddress || booking.permanentAddress || booking.vehicleRegistration || booking.idProofNumber) && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Additional Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {booking.guestAddress && (
                <div>
                  <p className="text-sm text-muted-foreground">Current Address</p>
                  <p className="font-medium">{booking.guestAddress}</p>
                </div>
              )}

              {booking.permanentAddress && (
                <>
                  {booking.guestAddress && <Separator />}
                  <div>
                    <p className="text-sm text-muted-foreground">Permanent Address</p>
                    <p className="font-medium">{booking.permanentAddress}</p>
                  </div>
                </>
              )}

              {booking.vehicleRegistration && (
                <>
                  <Separator />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Vehicle Type</p>
                      <p className="font-medium capitalize">{booking.vehicleType || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Vehicle Registration</p>
                      <p className="font-medium">{booking.vehicleRegistration}</p>
                    </div>
                  </div>
                </>
              )}

              {booking.idProofNumber && (
                <>
                  <Separator />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">ID Proof Type</p>
                      <p className="font-medium">{booking.idProofType}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">ID Proof Number</p>
                      <p className="font-medium">{booking.idProofNumber}</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
}